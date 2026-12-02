import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const DEFAULT_ROOT = fileURLToPath(new URL("../", import.meta.url));

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[i] = c >>> 0;
  }
  return table;
})();

export const EXCLUDED_PATTERNS = [
  "Hidden files and directories (.*)",
  "Symbolic links",
  "project.godot",
  "*_scene.tscn",
  "*_test.gd",
  "self_test.gd",
  "tests/",
  "*.uid",
  "*.sh",
  "*.md"
];

export function isSkippedEntry(name) {
  return (
    name.startsWith(".") ||
    name === "project.godot" ||
    name === "self_test.gd" ||
    name === "tests" ||
    name.endsWith("_test.gd") ||
    name.endsWith(".uid") ||
    name.endsWith(".sh") ||
    name.endsWith(".md") ||
    name.endsWith("_scene.tscn")
  );
}

function crc32(bytes) {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

export function toLf(bytes) {
  if (bytes.includes(0)) return bytes;
  let count = 0;
  for (let i = 0; i < bytes.length - 1; i++) {
    if (bytes[i] === 13 && bytes[i + 1] === 10) count++;
  }
  if (count === 0) return bytes;
  const out = Buffer.allocUnsafe(bytes.length - count);
  let j = 0;
  for (let i = 0; i < bytes.length; i++) {
    if (bytes[i] === 13 && bytes[i + 1] === 10) continue;
    out[j++] = bytes[i];
  }
  return out;
}

export async function collectRuntimeFiles(baseDir, currentDir = baseDir) {
  const entries = await readdir(currentDir, { withFileTypes: true });
  entries.sort((a, b) => a.name.localeCompare(b.name, "en"));
  const found = [];
  for (const entry of entries) {
    if (entry.isSymbolicLink() || isSkippedEntry(entry.name)) continue;
    const abs = path.join(currentDir, entry.name);
    if (entry.isDirectory()) {
      found.push(...(await collectRuntimeFiles(baseDir, abs)));
    } else if (entry.isFile()) {
      const rel = path.relative(baseDir, abs).split(path.sep).join("/");
      found.push({ rel, abs });
    }
  }
  return found.sort((a, b) => a.rel.localeCompare(b.rel, "en"));
}

export function buildDeterministicZip(entries) {
  const localParts = [];
  const centralParts = [];
  let offset = 0;

  for (const { rel, data } of entries) {
    const nameBytes = Buffer.from(rel, "utf8");
    const flags = /[^\x00-\x7f]/.test(rel) ? 0x0800 : 0x0000;
    const crc = crc32(data);
    const size = data.length;

    const lfh = Buffer.alloc(30 + nameBytes.length);
    lfh.writeUInt32LE(0x04034b50, 0);
    lfh.writeUInt16LE(20, 4);
    lfh.writeUInt16LE(flags, 6);
    lfh.writeUInt16LE(0, 8);
    lfh.writeUInt16LE(0, 10);
    lfh.writeUInt16LE(0x0021, 12);
    lfh.writeUInt32LE(crc, 14);
    lfh.writeUInt32LE(size, 18);
    lfh.writeUInt32LE(size, 22);
    lfh.writeUInt16LE(nameBytes.length, 26);
    lfh.writeUInt16LE(0, 28);
    nameBytes.copy(lfh, 30);

    const cdfh = Buffer.alloc(46 + nameBytes.length);
    cdfh.writeUInt32LE(0x02014b50, 0);
    cdfh.writeUInt16LE(0x0314, 4);
    cdfh.writeUInt16LE(20, 6);
    cdfh.writeUInt16LE(flags, 8);
    cdfh.writeUInt16LE(0, 10);
    cdfh.writeUInt16LE(0, 12);
    cdfh.writeUInt16LE(0x0021, 14);
    cdfh.writeUInt32LE(crc, 16);
    cdfh.writeUInt32LE(size, 20);
    cdfh.writeUInt32LE(size, 24);
    cdfh.writeUInt16LE(nameBytes.length, 28);
    cdfh.writeUInt16LE(0, 30);
    cdfh.writeUInt16LE(0, 32);
    cdfh.writeUInt16LE(0, 34);
    cdfh.writeUInt16LE(0, 36);
    cdfh.writeUInt32LE(0x81a40000, 38);
    cdfh.writeUInt32LE(offset, 42);
    nameBytes.copy(cdfh, 46);

    localParts.push(lfh, data);
    centralParts.push(cdfh);
    offset += lfh.length + size;
  }

  const centralDir = Buffer.concat(centralParts);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(0, 4);
  eocd.writeUInt16LE(0, 6);
  eocd.writeUInt16LE(entries.length, 8);
  eocd.writeUInt16LE(entries.length, 10);
  eocd.writeUInt32LE(centralDir.length, 12);
  eocd.writeUInt32LE(offset, 16);
  eocd.writeUInt16LE(0, 20);

  return Buffer.concat([...localParts, centralDir, eocd]);
}

export function extractCoreVersion(mainSource) {
  const m = mainSource.match(/^\s*const\s+CORE_VERSION\s*(?::\s*String\s*)?:?=\s*["']([^"']+)["']/m);
  return m ? m[1] : null;
}

export async function checkCoreVersionParity(modDir, manifest) {
  const entryRel = manifest.entry || "main.gd";
  const entryPath = path.join(modDir, entryRel);
  const entrySource = await readFile(entryPath, "utf8");
  const coreVersion = extractCoreVersion(entrySource);
  if (manifest.id === "mpm-core") {
    assert.ok(coreVersion, `${entryRel} must declare const CORE_VERSION := "<version>"`);
  }
  if (coreVersion !== null) {
    assert.equal(
      coreVersion,
      manifest.version,
      `CORE_VERSION (${coreVersion}) in ${entryRel} does not match mod.json version (${manifest.version})`
    );
  }
}

export async function packDirectory(modDir, { outDir = null, writeOutput = true } = {}) {
  const resolvedDir = path.resolve(modDir);
  const manifest = JSON.parse(await readFile(path.join(resolvedDir, "mod.json"), "utf8"));
  assert.equal(typeof manifest.id, "string", "mod.json must define string 'id'");
  assert.match(manifest.id, /^[a-z0-9-]+$/, `Invalid mod id '${manifest.id}'`);
  assert.equal(typeof manifest.version, "string", "mod.json must define string 'version'");
  assert.ok(manifest.version.trim().length > 0, "mod.json 'version' must not be empty");

  await checkCoreVersionParity(resolvedDir, manifest);

  const collected = await collectRuntimeFiles(resolvedDir);
  assert.ok(collected.length > 0, `No runtime files found in ${resolvedDir}`);

  const entries = await Promise.all(
    collected.map(async ({ rel, abs }) => ({
      rel,
      data: toLf(await readFile(abs))
    }))
  );
  const bytes = buildDeterministicZip(entries);
  const sha256 = createHash("sha256").update(bytes).digest("hex");
  const filename = `${manifest.id}-${manifest.version}.zip`;

  let outputPath = null;
  if (writeOutput && outDir) {
    const resolvedOut = path.resolve(outDir);
    await mkdir(resolvedOut, { recursive: true });
    outputPath = path.join(resolvedOut, filename);
    await writeFile(outputPath, bytes);
    const written = await readFile(outputPath);
    assert.equal(written.length, bytes.length, "Written ZIP size mismatch");
    assert.equal(createHash("sha256").update(written).digest("hex"), sha256, "Written ZIP SHA-256 mismatch");
  }

  return {
    id: manifest.id,
    version: manifest.version,
    filename,
    size: bytes.length,
    sha256,
    files: entries.map(entry => entry.rel),
    outputPath,
    bytes
  };
}

export async function packCore(rootDir = DEFAULT_ROOT, { outDir = path.join(rootDir, "dist"), writeOutput = true } = {}) {
  return packDirectory(path.join(rootDir, "src"), { outDir, writeOutput });
}

function usage() {
  return [
    "Usage: node tools/pack.mjs [--dir <mod-dir>] [--out <out-dir>] [--dry-run]",
    "",
    "Builds a deterministic LF-normalized ZIP archive and prints JSON metadata.",
    "Defaults to packing ./src into ./dist/mpm-core-<version>.zip."
  ].join("\n");
}

async function main() {
  const args = process.argv.slice(2);
  if (args.includes("--help") || args.includes("-h")) {
    console.log(usage());
    return;
  }

  let srcDir = path.join(DEFAULT_ROOT, "src");
  let outDir = path.join(DEFAULT_ROOT, "dist");
  let dryRun = false;

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === "--dir" || arg === "--src") {
      srcDir = args[++i] || "";
      assert.ok(srcDir && !srcDir.startsWith("-"), `${arg} requires a directory path`);
    } else if (arg === "--out") {
      outDir = args[++i] || "";
      assert.ok(outDir && !outDir.startsWith("-"), "--out requires a directory path");
    } else if (arg === "--dry-run") {
      dryRun = true;
    } else if (!arg.startsWith("-")) {
      srcDir = arg;
    } else {
      throw new Error(`Unknown argument: ${arg}\n\n${usage()}`);
    }
  }

  const packed = await packDirectory(srcDir, { outDir, writeOutput: !dryRun });
  const { bytes: _, outputPath: __, ...meta } = packed;
  process.stdout.write(JSON.stringify(meta, null, 2) + "\n");
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch(err => {
    console.error(err instanceof Error ? err.message : String(err));
    process.exit(1);
  });
}
