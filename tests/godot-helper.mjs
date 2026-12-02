import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const REPO_ROOT = path.resolve(fileURLToPath(new URL("../", import.meta.url)));

export function resolveGodotBinary() {
  const candidates = [process.env.GODOT_BIN, "godot"].filter(Boolean);

  for (const candidate of candidates) {
    if (candidate !== "godot" && !existsSync(candidate)) continue;
    const probe = spawnSync(candidate, ["--version"], { encoding: "utf8", timeout: 5000 });
    if (!probe.error && probe.status === 0) {
      return candidate;
    }
  }
  return null;
}
