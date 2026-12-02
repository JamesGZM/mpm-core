import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { lintDirectory, lintManifestObject, lintModSource, lintRepo } from "../tools/lint.mjs";
import { REPO_ROOT } from "./godot-helper.mjs";

test("lintRepo passes cleanly on src and starter templates", async () => {
  const res = await lintRepo(REPO_ROOT);
  assert.deepEqual(res.issues, []);
  assert.ok(res.fileCount >= 12);
});

test("lintModSource catches hot-path get_property_list, variant := inference, and non-override preload", () => {
  const bad = [
    "extends Node",
    'const BAD = preload("res://foo.gd")',
    "func _process(_delta):",
    "\tvar props = get_property_list()",
    "\tvar x := foo.call(\"bar\")",
    "\tvar ok: int = int(foo.call(\"baz\"))",
    "\tvar ok2 := foo.get_meta(&\"k\") as Dictionary"
  ].join("\n");

  const issues = lintModSource("demo/main.gd", bad);
  const rules = issues.map(i => i.rule).sort();
  assert.deepEqual(rules, [
    "no-hot-path-property-list",
    "no-mod-preload",
    "no-variant-infer-assign"
  ]);

  const overrideIssues = lintModSource("demo/override_game.gd", 'const OK = preload("res://foo.gd")\n');
  assert.deepEqual(overrideIssues, []);
});

test("lintManifestObject validates minLoaderApi, requires, and requireVersions constraints", () => {
  const ok = lintManifestObject("mod.json", {
    id: "good-mod",
    version: "0.2.0",
    entry: "main.gd",
    minLoaderApi: 2,
    requires: ["mpm-core"],
    requireVersions: { "mpm-core": { minVersion: "0.2.0", maxVersion: "0.9.9" } }
  });
  assert.deepEqual(ok, []);

  const bad = lintManifestObject("mod.json", {
    id: "Bad_ID",
    version: "v0.2.0",
    entry: "",
    minLoaderApi: 0,
    requires: ["mpm-core"],
    requireVersions: {
      "mpm-core": { minVersion: "0.5.0", maxVersion: "0.2.0" },
      "undeclared-mod": { minVersion: "0.1.0" }
    }
  });
  const rules = new Set(bad.map(i => i.rule));
  assert.ok(rules.has("valid-mod-manifest"));
  assert.ok(rules.has("valid-version-constraints"));
  assert.ok(bad.some(i => i.message.includes("exceeds maxVersion")));
  assert.ok(bad.some(i => i.message.includes("not listed in 'requires'")));
});

test("lintDirectory catches CORE_VERSION mismatch and missing mpm_local_player", async () => {
  const tmp = await mkdtemp(path.join(os.tmpdir(), "mpm-lint-test-"));
  try {
    await writeFile(path.join(tmp, "mod.json"), JSON.stringify({
      id: "mpm-core",
      version: "0.2.0",
      entry: "main.gd"
    }));
    await writeFile(path.join(tmp, "main.gd"), 'extends Node\nconst CORE_VERSION := "0.1.9"\n');

    const res = await lintDirectory(tmp, { baseDir: tmp });
    assert.ok(res.issues.some(i => i.rule === "core-version-parity"), JSON.stringify(res.issues));

    await writeFile(path.join(tmp, "mod.json"), JSON.stringify({
      id: "mini-no-meta",
      version: "0.1.0",
      entry: "main.gd",
      requires: ["mpm-core"]
    }));
    await writeFile(path.join(tmp, "main.gd"), 'extends Node\nfunc f(sdk):\n\tsdk.register_minigame({"mod_id": "mini-no-meta"})\n');

    const res2 = await lintDirectory(tmp, { baseDir: tmp });
    assert.ok(res2.issues.some(i => i.rule === "minigame-local-player-meta"), JSON.stringify(res2.issues));
  } finally {
    await rm(tmp, { recursive: true, force: true });
  }
});

test("lint.mjs supports --help and exits 0", () => {
  const res = spawnSync(process.execPath, [path.join(REPO_ROOT, "tools/lint.mjs"), "--help"], {
    encoding: "utf8",
    timeout: 5000
  });
  assert.equal(res.status, 0, res.stderr);
  assert.match(res.stdout, /Usage: node tools\/lint\.mjs/);
});
