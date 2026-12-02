import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { lintDirectory } from "../tools/lint.mjs";
import { scaffoldMod } from "../tools/new-mod.mjs";
import { packDirectory } from "../tools/pack.mjs";
import { REPO_ROOT, resolveGodotBinary } from "./godot-helper.mjs";

const GODOT = resolveGodotBinary();

test("templates/minigame and templates/tool pass static lint and pack cleanly", async () => {
  for (const name of ["minigame", "tool"]) {
    const dir = path.join(REPO_ROOT, "templates", name);
    const lintRes = await lintDirectory(dir, { baseDir: REPO_ROOT });
    assert.deepEqual(lintRes.issues, [], `Lint issues in templates/${name}: ${JSON.stringify(lintRes.issues)}`);

    const packed = await packDirectory(dir, { writeOutput: false });
    assert.ok(packed.files.includes("mod.json"));
    assert.ok(packed.files.includes("main.gd"));
    assert.ok(!packed.files.includes("smoke_test.gd"), "smoke_test.gd must be excluded from packaged ZIP");
    assert.ok(!packed.files.includes("project.godot"));
    assert.ok(!packed.files.includes("README.md"));
  }
});

test("new-mod CLI scaffolds valid minigame and tool mods that pass lint and runnable smoke_test.gd", async () => {
  const tmp = await mkdtemp(path.join(os.tmpdir(), "mpm-new-mod-"));
  try {
    const mgOut = path.join(tmp, "laser-tag");
    const mg = await scaffoldMod({
      id: "laser-tag",
      template: "minigame",
      outDir: mgOut,
      author: 'Jane "Ace" Doe',
      rootDir: REPO_ROOT
    });
    assert.ok(mg.files.includes("laser_tag_game.gd"));
    assert.ok(mg.files.includes("smoke_test.gd"));
    const mgManifest = JSON.parse(await readFile(path.join(mgOut, "mod.json"), "utf8"));
    assert.equal(mgManifest.id, "laser-tag");
    assert.deepEqual(mgManifest.authors, ['Jane "Ace" Doe']);
    assert.equal(mgManifest.minLoaderApi, 2);
    assert.equal(mgManifest.requireVersions["mpm-core"].minVersion, "0.2.0");
    const mgMain = await readFile(path.join(mgOut, "main.gd"), "utf8");
    assert.ok(!mgMain.includes("示例小游戏") && !mgMain.includes("範例小遊戲"), "localized placeholder title should be replaced");
    const mgLint = await lintDirectory(mgOut, { baseDir: tmp });
    assert.deepEqual(mgLint.issues, []);

    const toolOut = path.join(tmp, "room-timer");
    const tool = await scaffoldMod({
      id: "room-timer",
      template: "tool",
      outDir: toolOut,
      author: "Bob",
      rootDir: REPO_ROOT
    });
    assert.ok(tool.files.includes("smoke_test.gd"));
    const toolManifest = JSON.parse(await readFile(path.join(toolOut, "mod.json"), "utf8"));
    assert.equal(toolManifest.id, "room-timer");
    assert.deepEqual(toolManifest.authors, ["Bob"]);
    const toolMain = await readFile(path.join(toolOut, "main.gd"), "utf8");
    assert.ok(!toolMain.includes("示例工具") && !toolMain.includes("範例工具"), "localized placeholder title should be replaced");
    const toolLint = await lintDirectory(toolOut, { baseDir: tmp });
    assert.deepEqual(toolLint.issues, []);

    if (GODOT) {
      for (const [id, dir] of [["laser-tag", mgOut], ["room-timer", toolOut]]) {
        const smoke = spawnSync(GODOT, [
          "--headless",
          "--path", path.join(REPO_ROOT, "src"),
          "--script", path.join(dir, "smoke_test.gd")
        ], { encoding: "utf8", timeout: 25000 });
        assert.equal(smoke.status, 0, `${id} smoke_test.gd failed:\n${smoke.stdout}${smoke.stderr}`);
        assert.match(smoke.stdout, new RegExp(`${id}: SMOKE_TEST_PASSED`));
        assert.doesNotMatch(smoke.stderr, /SCRIPT ERROR|Parse Error/);
      }
    }
  } finally {
    await rm(tmp, { recursive: true, force: true });
  }
});

test("new-mod CLI rejects missing flag values instead of silent fallback", () => {
  const cli = path.join(REPO_ROOT, "tools/new-mod.mjs");
  for (const args of [
    ["demo-mod", "--out"],
    ["demo-mod", "--author"],
    ["demo-mod", "--out", "--template", "tool"]
  ]) {
    const res = spawnSync(process.execPath, [cli, ...args], { encoding: "utf8", timeout: 5000 });
    assert.notEqual(res.status, 0, `Expected failure for args: ${args.join(" ")}`);
    assert.match(res.stderr, /requires a value/);
  }
});

test("starter templates load and execute against mpm-core v0.2.0 in headless Godot", {
  skip: !GODOT && !process.env.GODOT_BIN && "Godot unavailable"
}, () => {
  assert.ok(GODOT, "GODOT_BIN was set but Godot could not be executed");
  const res = spawnSync(GODOT, [
    "--headless",
    "--path", path.join(REPO_ROOT, "src"),
    "--script", path.join(REPO_ROOT, "tests/templates_smoke_test.gd")
  ], { encoding: "utf8", timeout: 25000 });
  assert.equal(res.status, 0, res.stdout + res.stderr);
  assert.match(res.stdout, /Template smoke checks passed/);
  assert.doesNotMatch(res.stderr, /SCRIPT ERROR|Parse Error/);
});
