import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { buildDeterministicZip, packCore, packDirectory } from "../tools/pack.mjs";
import { REPO_ROOT } from "./godot-helper.mjs";

const EXPECTED_CORE_FILES = [
  "event_bus.gd",
  "fx_pool.gd",
  "hook_chain.gd",
  "lobby_ui_coordinator.gd",
  "locale_utils.gd",
  "main.gd",
  "minigame_sdk.gd",
  "mod.json",
  "override_game.gd",
  "override_local_game.gd",
  "override_picker.gd",
  "override_playlist.gd",
  "team_support.gd"
];

test("packCore produces identical deterministic ZIP and exact requiredFiles across two runs", async () => {
  const out1 = await mkdtemp(path.join(os.tmpdir(), "mpm-pack-1-"));
  const out2 = await mkdtemp(path.join(os.tmpdir(), "mpm-pack-2-"));
  try {
    const first = await packCore(REPO_ROOT, { outDir: out1 });
    const second = await packCore(REPO_ROOT, { outDir: out2 });

    assert.equal(first.id, "mpm-core");
    assert.equal(first.version, "0.2.0");
    assert.equal(first.filename, "mpm-core-0.2.0.zip");
    assert.equal(first.sha256, second.sha256);
    assert.equal(first.size, second.size);
    assert.ok(first.bytes.equals(second.bytes), "ZIP bytes must be bit-for-bit deterministic");
    assert.deepEqual(first.files, EXPECTED_CORE_FILES);
    assert.ok(!first.files.includes("project.godot"), "project.godot must be excluded from ZIP");
  } finally {
    await rm(out1, { recursive: true, force: true });
    await rm(out2, { recursive: true, force: true });
  }
});

test("packDirectory rejects mismatched CORE_VERSION vs mod.json version", async () => {
  const tmp = await mkdtemp(path.join(os.tmpdir(), "mpm-pack-mismatch-"));
  try {
    await writeFile(path.join(tmp, "mod.json"), JSON.stringify({
      id: "mpm-core",
      version: "0.2.0",
      entry: "main.gd"
    }));
    await writeFile(path.join(tmp, "main.gd"), 'extends Node\nconst CORE_VERSION := "0.1.2"\n');

    await assert.rejects(
      () => packDirectory(tmp, { writeOutput: false }),
      /CORE_VERSION \(0\.1\.2\).*0\.2\.0/
    );
  } finally {
    await rm(tmp, { recursive: true, force: true });
  }
});

test("packDirectory excludes test scripts, tests/, *.uid, project.godot, *_scene.tscn, *.sh, *.md, and dotfiles", async () => {
  const tmp = await mkdtemp(path.join(os.tmpdir(), "mpm-pack-exclude-"));
  try {
    await writeFile(path.join(tmp, "mod.json"), JSON.stringify({
      id: "exclude-demo",
      version: "0.1.0",
      entry: "main.gd"
    }));
    await writeFile(path.join(tmp, "main.gd"), "extends Node\n");
    await writeFile(path.join(tmp, "main.gd.uid"), "uid://abc123\n");
    await writeFile(path.join(tmp, "smoke_test.gd"), "extends SceneTree\n");
    await writeFile(path.join(tmp, "self_test.gd"), "extends RefCounted\n");
    await mkdir(path.join(tmp, "tests"), { recursive: true });
    await writeFile(path.join(tmp, "tests", "unit.gd"), "extends SceneTree\n");
    await writeFile(path.join(tmp, "project.godot"), "config_version=5\n");
    await writeFile(path.join(tmp, "preview_scene.tscn"), "[gd_scene format=3]\n");
    await writeFile(path.join(tmp, "run.sh"), "#!/bin/sh\n");
    await writeFile(path.join(tmp, "README.md"), "# Demo\n");
    await writeFile(path.join(tmp, ".hidden"), "secret\n");

    const packed = await packDirectory(tmp, { writeOutput: false });
    assert.deepEqual(packed.files, ["main.gd", "mod.json"]);
  } finally {
    await rm(tmp, { recursive: true, force: true });
  }
});

test("pack.mjs supports --help and sets UTF-8 flag bit 11 only for non-ASCII entry names", () => {
  const help = spawnSync(process.execPath, [path.join(REPO_ROOT, "tools/pack.mjs"), "--help"], {
    encoding: "utf8",
    timeout: 5000
  });
  assert.equal(help.status, 0, help.stderr);
  assert.match(help.stdout, /Usage: node tools\/pack\.mjs/);

  const asciiZip = buildDeterministicZip([{ rel: "mod.json", data: Buffer.from("{}\n") }]);
  assert.equal(asciiZip.readUInt16LE(6), 0x0000);

  const utf8Zip = buildDeterministicZip([{ rel: "資源.txt", data: Buffer.from("ok\n") }]);
  assert.equal(utf8Zip.readUInt16LE(6), 0x0800);

  const missingFlag = spawnSync(process.execPath, [path.join(REPO_ROOT, "tools/pack.mjs"), "--dir"], {
    encoding: "utf8",
    timeout: 5000
  });
  assert.equal(missingFlag.status, 1);
  assert.match(missingFlag.stderr, /--dir requires a directory path/);
  assert.doesNotMatch(missingFlag.stderr, /AssertionError|^\s+at /m);
});
