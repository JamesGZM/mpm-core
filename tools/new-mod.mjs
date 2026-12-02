import assert from "node:assert/strict";
import { access, mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const DEFAULT_ROOT = fileURLToPath(new URL("../", import.meta.url));
const VALID_TEMPLATES = new Set(["minigame", "tool"]);

function toTitleCase(id) {
  return id
    .split("-")
    .filter(Boolean)
    .map(part => part[0].toUpperCase() + part.slice(1))
    .join(" ");
}

function toPascalCase(id) {
  return id
    .split("-")
    .filter(Boolean)
    .map(part => part[0].toUpperCase() + part.slice(1))
    .join("");
}

function toSnakeCase(id) {
  return id.replace(/-/g, "_");
}

function replaceTemplateTokens(content, template, id, author) {
  const title = toTitleCase(id);
  const pascal = toPascalCase(id);
  const snake = toSnakeCase(id);
  const upper = title.toUpperCase();

  let out = content;
  if (template === "minigame") {
    out = out
      .replaceAll("sample-minigame", id)
      .replaceAll("sample_minigame", snake)
      .replaceAll("SampleMinigame", pascal)
      .replaceAll("SAMPLE MINIGAME", upper)
      .replaceAll("Sample Minigame", title)
      .replaceAll("示例小游戏", title)
      .replaceAll("範例小遊戲", title);
  } else {
    out = out
      .replaceAll("sample-tool", id)
      .replaceAll("sample_tool", snake)
      .replaceAll("SampleTool", pascal)
      .replaceAll("SAMPLE TOOL", upper)
      .replaceAll("Sample Tool", title)
      .replaceAll("示例工具", title)
      .replaceAll("範例工具", title);
  }
  if (author) {
    out = out.replaceAll("Your Name", author);
  }
  return out;
}

export async function scaffoldMod({
  id,
  template = "minigame",
  outDir = null,
  author = null,
  rootDir = DEFAULT_ROOT
}) {
  assert.equal(typeof id, "string", "Mod id is required");
  assert.match(id, /^[a-z0-9-]+$/, `Invalid mod id '${id}': use lowercase letters, digits, and hyphens.`);
  assert.ok(VALID_TEMPLATES.has(template), `Unknown template '${template}'. Expected: minigame | tool.`);

  const targetDir = path.resolve(outDir ? outDir : path.join(process.cwd(), id));
  try {
    await access(targetDir);
    throw new Error(`Target directory already exists: ${targetDir}`);
  } catch (err) {
    if (err.code !== "ENOENT") throw err;
  }

  const templateDir = path.join(rootDir, "templates", template);
  const entries = await readdir(templateDir, { withFileTypes: true });
  entries.sort((a, b) => a.name.localeCompare(b.name, "en"));

  await mkdir(targetDir, { recursive: true });
  const snake = toSnakeCase(id);
  const createdFiles = [];

  for (const entry of entries) {
    if (entry.name.startsWith(".") || entry.isSymbolicLink() || !entry.isFile()) continue;
    const srcPath = path.join(templateDir, entry.name);
    const destName =
      template === "minigame"
        ? entry.name.replaceAll("sample_minigame", snake)
        : entry.name.replaceAll("sample_tool", snake);
    const destPath = path.join(targetDir, destName);
    const raw = await readFile(srcPath, "utf8");
    let rendered;
    if (destName === "mod.json") {
      const manifest = JSON.parse(raw);
      manifest.id = id;
      manifest.name = toTitleCase(id);
      if (author) {
        manifest.authors = [author];
      }
      rendered = JSON.stringify(manifest, null, 2) + "\n";
    } else {
      rendered = replaceTemplateTokens(raw, template, id, author);
    }
    await writeFile(destPath, rendered, "utf8");
    createdFiles.push(destName);
  }

  return { id, template, outDir: targetDir, files: createdFiles };
}

function usage() {
  return [
    "Usage: npm run new-mod -- <mod-id> [--template minigame|tool] [--out <dir>] [--author <name>]",
    "",
    "Examples:",
    "  npm run new-mod -- laser-tag --template minigame --out ./my-mods/laser-tag",
    "  npm run new-mod -- room-timer --template tool --author \"Jane Doe\""
  ].join("\n");
}

function readFlagValue(args, index, flag) {
  const value = args[index + 1];
  if (value === undefined || value.trim().length === 0 || value.startsWith("-")) {
    throw new Error(`${flag} requires a value.\n\n${usage()}`);
  }
  return value;
}

async function main() {
  const args = process.argv.slice(2);
  if (args.length === 0 || args.includes("--help") || args.includes("-h")) {
    console.log(usage());
    return;
  }

  let id = "";
  let template = "minigame";
  let outDir = null;
  let author = null;

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === "--template" || arg === "-t") {
      template = readFlagValue(args, i, arg);
      i++;
    } else if (arg === "--out" || arg === "-o") {
      outDir = readFlagValue(args, i, arg);
      i++;
    } else if (arg === "--author" || arg === "-a") {
      author = readFlagValue(args, i, arg);
      i++;
    } else if (!arg.startsWith("-") && !id) {
      id = arg;
    } else {
      throw new Error(`Unknown argument: ${arg}\n\n${usage()}`);
    }
  }

  const res = await scaffoldMod({ id, template, outDir, author, rootDir: DEFAULT_ROOT });
  process.stdout.write(JSON.stringify(res, null, 2) + "\n");
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch(err => {
    console.error(err.message || err);
    process.exitCode = 1;
  });
}
