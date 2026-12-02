# Versioning & Compatibility Policy

**English** · [简体中文](../zh-CN/versioning.md) · [繁體中文](../zh-TW/versioning.md)

This document defines the Semantic Versioning contract for `mpm-core` and how mods declare compatibility constraints across both the **runtime loader** and the **desktop mod manager catalog**.

## 1. SemVer Stability Policy

- **Pre-`1.0` (`0.x.y`)**:
  - Patch releases (`0.2.0 -> 0.2.1`) contain bug fixes and internal hardening only; existing public APIs remain compatible.
  - Minor releases (`0.2.0 -> 0.3.0`) may add new helpers (such as `team_support` in `0.2.0`) or evolve experimental interfaces. Breaking changes are called out explicitly in release notes and bump `minVersion` requirements in dependent mods.
- **`1.0.0+`**:
  - Backward compatibility is guaranteed within the same major version (`1.x.y`). Breaking changes require a new major version (`2.0.0`) and an explicit `maxVersion` ceiling on older dependents.
- **3-way version parity**:
  - `src/mod.json` `version`, `src/main.gd` `const CORE_VERSION`, and `package.json` `version` are enforced to match identically by `tools/lint.mjs`, `tools/pack.mjs`, and `tests/docs.test.mjs`.

## 2. Two-Layer Compatibility Constraints

Machine Party mods operate across two layers:

### Layer 1 — Runtime `mod.json` (enforced by `mpm_bootstrap.gd` v7)

Declare runtime constraints directly in `mod.json` so manual installs and mismatched local copies fail safely per-mod (logged to `user://modloader.log`) instead of crashing in-game:

```json
{
  "id": "my-minigame",
  "name": "My Minigame",
  "version": "0.1.0",
  "entry": "main.gd",
  "priority": 0,
  "minLoaderApi": 2,
  "gameVersions": ["v2.1.2"],
  "requires": ["mpm-core"],
  "requireVersions": {
    "mpm-core": {
      "minVersion": "0.2.0"
    }
  }
}
```

- **`version`**: **Strictly numeric** dot-separated version string **without** a leading `v` and **without** pre-release suffixes (e.g. `"0.2.0"`).
- **`minLoaderApi`**: Positive integer declaring the minimum MPML Loader API required (currently `2`; `0`, negative numbers, and fractional floats like `2.5` are rejected). If the running loader's `API_VERSION` is lower, the mod is skipped cleanly without blocking healthy sibling mods.
- **`requires` + `requireVersions`**:
  - Keep `"requires"` as an array of plain mod ID strings (`["mpm-core"]`) so external `MachinePartyModLoader.exe` parses it cleanly.
  - Declare optional version bounds in the sibling `"requireVersions"` map (`minVersion` and/or `maxVersion`, strictly numeric dot-separated segments with optional leading `v`/`V`).
  - Built-in `mpm_bootstrap.gd` v7 enforces both `"requireVersions"` and object-form entries inside `"requires"` (`{ "id": "mpm-core", "minVersion": "0.2.0", "maxVersion": "0.9.9" }`).
- **`gameVersions`**: Informational array of verified Machine Party game versions (e.g. `["v2.1.2"]`, bound 1:1 to Godot `4.5.2`).

### Layer 2 — Desktop Manager Catalog (`catalog/mods.json`)

When publishing a mod to [`JamesGZM/machine-party-mod-manager`](https://github.com/JamesGZM/machine-party-mod-manager), the catalog entry can additionally declare:

- **`minAppVersion`** (optional, e.g. `"0.2.9"` or `"0.2.9-rc1"`): Minimum desktop manager version required before the manager allows downloading/installing the mod. Older managers keep the card visible and display an upgrade prompt instead of performing a broken install.
- **`minLoaderApi`** (optional positive integer, e.g. `2`): Checked against the manager's built-in loader API version before touching disk.
- **`requires`** (array of `{ "id", "minVersion"?, "maxVersion"? }`): Enforced transitively during dependency resolution; if any dependency in the install chain fails `minAppVersion`, `minLoaderApi`, or `[minVersion, maxVersion]`, the install is blocked cleanly before download.

## 3. Version Format & Comparison Rules

Across `mpm_bootstrap.gd` (GDScript), Rust (`catalog.rs` / `deps.rs`), and the desktop UI (`versions.js` / `catalog.js`), numeric versions compare identically:

- Optional leading `v` or `V` is stripped before comparison (`"v0.2.0"` equals `"0.2.0"`).
- Dot-separated non-negative ASCII integer segments are compared left to right with trailing-zero normalization (`"1.2"` equals `"1.2.0"`).
- **Important distinction on pre-release suffixes**:
  - **`mod.json` (`version`, `requireVersions.*.minVersion`, `requireVersions.*.maxVersion`, object-form `requires[].minVersion`/`maxVersion`)**: **Strictly numeric-only** dot-separated segments. Pre-release suffixes (such as `"0.2.0-rc1"` or `"1.0.0-beta"`) are **rejected** by both `mpm_bootstrap.gd` v7 and `tools/lint.mjs`.
  - **`catalog/mods.json` `minAppVersion` & running desktop `appVersion`**: Pre-release / build suffixes (e.g. `"0.2.9-rc1"`, `"0.2.9-1+build"`) **are allowed** and normalized to their numeric core (`"0.2.9"`) before numeric comparison so preview manager builds work deterministically.
