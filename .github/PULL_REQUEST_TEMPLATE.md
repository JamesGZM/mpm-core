## Summary

- What changed and why?

## Checklist

- [ ] Read [`AGENTS.md`](https://github.com/JamesGZM/mpm-core/blob/main/AGENTS.md) and followed Godot `4.5.2` red lines
- [ ] Ran `GODOT_BIN=/path/to/Godot npm run verify` (lint, deterministic pack, and all tests pass)
- [ ] If `src/` changed: bumped version consistently in `src/mod.json`, `src/main.gd` (`CORE_VERSION`), `package.json`, and `CHANGELOG.md`
- [ ] If `src/` did NOT change: confirmed `dist/mpm-core-<ver>.zip` size and SHA-256 are unchanged
- [ ] Updated documentation across all three languages (`docs/en/`, `docs/zh-CN/`, `docs/zh-TW/`) where applicable
- [ ] Added or updated tests covering the change
