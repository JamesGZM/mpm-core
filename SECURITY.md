# Security Policy

## Supported Versions

| Version | Supported |
| --- | --- |
| `0.2.x` | Yes |
| `< 0.2.0` | No |

## Reporting a Vulnerability

If you discover a security issue in `mpm-core` (for example, unsafe file handling in playlist sidecar persistence, ZIP packaging issues in `tools/pack.mjs`, or supply-chain/release integrity problems):

1. **Do not** open a public GitHub issue with exploit details.
2. Use GitHub's private **Security Advisories** feature on [`JamesGZM/mpm-core/security/advisories`](https://github.com/JamesGZM/mpm-core/security/advisories) to report the issue confidentially.
3. Include affected version(s), reproduction steps, and potential impact.

For desktop installer, catalog signature, or Cloudflare Worker security issues, report them on [`JamesGZM/machine-party-mod-manager`](https://github.com/JamesGZM/machine-party-mod-manager/security).

## Release Integrity

Every official `mpm-core` GitHub Release is built deterministically by GitHub Actions (`.github/workflows/release.yml`) and publishes a `SHA256SUMS.txt` checksum file. Verify downloaded ZIP archives against `SHA256SUMS.txt` before installing manually.
