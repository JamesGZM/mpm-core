import test from "node:test";
import assert from "node:assert/strict";
import { access, readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { extractCoreVersion } from "../tools/pack.mjs";
import { REPO_ROOT } from "./godot-helper.mjs";

const SKIP_DIRS = new Set([".git", "dist", "node_modules", ".godot"]);

async function collectFiles(dir, predicate, baseDir = dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  entries.sort((a, b) => a.name.localeCompare(b.name, "en"));
  const found = [];
  for (const entry of entries) {
    if (entry.isSymbolicLink()) continue;
    if (entry.isDirectory()) {
      if (SKIP_DIRS.has(entry.name)) continue;
      found.push(...(await collectFiles(path.join(dir, entry.name), predicate, baseDir)));
    } else if (entry.isFile() && predicate(entry.name)) {
      found.push(path.relative(baseDir, path.join(dir, entry.name)).split(path.sep).join("/"));
    }
  }
  return found;
}

function extractRelativeLinks(markdown) {
  const withoutFences = markdown.replace(/```[\s\S]*?```/g, "");
  const links = [];
  const re = /!?\[[^\]]*\]\(([^)]+)\)/g;
  let match;
  while ((match = re.exec(withoutFences)) !== null) {
    const raw = match[1].trim().replace(/^<|>$/g, "").split(/\s+/)[0];
    if (!raw || raw.startsWith("#") || /^[a-z][a-z0-9+.-]*:/i.test(raw)) {
      continue;
    }
    const clean = raw.split("#")[0].split("?")[0];
    if (clean) links.push(clean);
  }
  return links;
}

test("trilingual documentation has exact path parity across en, zh-CN, zh-TW, and homepage READMEs", async () => {
  const en = await collectFiles(path.join(REPO_ROOT, "docs/en"), n => n.endsWith(".md"));
  const zhCn = await collectFiles(path.join(REPO_ROOT, "docs/zh-CN"), n => n.endsWith(".md"));
  const zhTw = await collectFiles(path.join(REPO_ROOT, "docs/zh-TW"), n => n.endsWith(".md"));

  assert.ok(en.length >= 4, "expected at least 4 guides in docs/en/");
  assert.deepEqual(zhCn, en, "docs/zh-CN/ must mirror docs/en/ guide paths exactly");
  assert.deepEqual(zhTw, en, "docs/zh-TW/ must mirror docs/en/ guide paths exactly");

  for (const required of [
    "README.md",
    "AGENTS.md",
    "CHANGELOG.md",
    "CONTRIBUTING.md",
    "SECURITY.md",
    "docs/README.md",
    "docs/readme/README.zh-CN.md",
    "docs/readme/README.zh-TW.md"
  ]) {
    await access(path.join(REPO_ROOT, required));
  }
});

test("all relative Markdown links across the repository resolve to existing files", async () => {
  const mdFiles = await collectFiles(REPO_ROOT, n => n.endsWith(".md"));
  assert.ok(mdFiles.length >= 15, `expected >= 15 markdown files, found ${mdFiles.length}`);

  const broken = [];
  for (const rel of mdFiles) {
    const abs = path.join(REPO_ROOT, rel);
    const content = await readFile(abs, "utf8");
    const links = extractRelativeLinks(content);
    for (const target of links) {
      const resolved = path.resolve(path.dirname(abs), target);
      try {
        await access(resolved);
      } catch {
        broken.push(`${rel} -> ${target}`);
      }
    }
  }
  assert.deepEqual(broken, [], `Broken relative Markdown links:\n${broken.join("\n")}`);
});

test("3-way version parity: package.json == src/mod.json == src/main.gd CORE_VERSION and documented in CHANGELOG.md", async () => {
  const pkg = JSON.parse(await readFile(path.join(REPO_ROOT, "package.json"), "utf8"));
  const modManifest = JSON.parse(await readFile(path.join(REPO_ROOT, "src/mod.json"), "utf8"));
  const mainSrc = await readFile(path.join(REPO_ROOT, "src/main.gd"), "utf8");
  const changelog = await readFile(path.join(REPO_ROOT, "CHANGELOG.md"), "utf8");

  const coreVersion = extractCoreVersion(mainSrc);
  assert.equal(pkg.version, modManifest.version, "package.json version must match src/mod.json version");
  assert.equal(coreVersion, modManifest.version, "src/main.gd CORE_VERSION must match src/mod.json version");
  assert.ok(
    changelog.includes(`[${modManifest.version}]`),
    `CHANGELOG.md must document version [${modManifest.version}]`
  );
});
