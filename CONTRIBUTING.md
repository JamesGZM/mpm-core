# Contributing to MPM Core

Thank you for contributing to **MPM Core**! Please read [`AGENTS.md`](AGENTS.md) and our [Versioning Policy](docs/en/versioning.md) before opening a pull request.

## Development setup

1. Install **Node.js `>= 22`** (no `npm install` needed — this repo has zero npm dependencies).
2. Install **Godot `4.5.2`** matching Steam `Machine Party v2.1.2`, and export `GODOT_BIN=/path/to/Godot` if `godot` is not on your `PATH`.
3. Run the full verification suite:
   ```bash
   GODOT_BIN=/path/to/Godot npm run verify
   ```

## Guidelines

- **Runtime stability (`src/`)**: Follow all Godot `4.5.2` static linter red lines (no untyped `:=` on Variant calls, no `preload("res://...gd")` in non-override scripts, no `get_property_list()` in hot paths, clean `_exit_tree()` teardown).
- **Never mutate released `src/` hashes**: If your PR modifies runtime files in `src/`, bump the version consistently across `src/mod.json`, `src/main.gd` (`CORE_VERSION`), `package.json`, and `CHANGELOG.md`.
- **Trilingual documentation**: Keep `docs/en/`, `docs/zh-CN/`, and `docs/zh-TW/` (and homepage READMEs when relevant) in sync with equal technical detail.
- **Add tests for every change**:
  - Runtime or harness changes -> `tests/mpm_core_test.gd`
  - Template or scaffold CLI changes -> `tests/templates.test.mjs` & `tests/templates_smoke_test.gd`
  - Linter or packager changes -> `tests/lint.test.mjs` & `tests/pack.test.mjs`
  - Documentation changes -> `tests/docs.test.mjs`

## Where to file other issues

- **Desktop Mod Manager bugs or catalog PRs**: Open an issue or PR on [`JamesGZM/machine-party-mod-manager`](https://github.com/JamesGZM/machine-party-mod-manager).
- **Security vulnerabilities**: See [`SECURITY.md`](SECURITY.md).

## License

By contributing, you agree that your contributions will be licensed under the [MIT License](LICENSE).
