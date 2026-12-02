import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import path from "node:path";
import { REPO_ROOT, resolveGodotBinary } from "./godot-helper.mjs";

const GODOT = resolveGodotBinary();

test("mpm-core v0.2.0 runtime (Hub v3, SDK, FxPool, HookChain, TeamSupport, MockLoader v7)", {
  skip: !GODOT && !process.env.GODOT_BIN && "Godot unavailable"
}, () => {
  assert.ok(GODOT, "GODOT_BIN was set but Godot could not be executed");
  const res = spawnSync(GODOT, [
    "--headless",
    "--path", path.join(REPO_ROOT, "src"),
    "--script", path.join(REPO_ROOT, "tests/mpm_core_test.gd")
  ], { encoding: "utf8", timeout: 25000 });
  assert.equal(res.status, 0, res.stdout + res.stderr);
  assert.match(res.stdout, /MPM Core checks passed/);
  assert.doesNotMatch(res.stderr, /SCRIPT ERROR|Parse Error/);
});
