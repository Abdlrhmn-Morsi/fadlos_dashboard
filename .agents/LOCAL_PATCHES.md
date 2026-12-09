# Local vendor overlay

This file documents the small, reviewed local overlay applied on top of the
pinned agent-skills snapshot recorded in `INSTALLATION.json`.

- Upstream source: `https://github.com/addyosmani/agent-skills`
- Upstream commit: `57d90c8b288b6d87787e6451f24af6e095ef4488`
- The original `sha256` map in `INSTALLATION.json` is preserved. It records
  the upstream snapshot and is not rewritten to bless local changes.
- The `local_patches.records` entries in `INSTALLATION.json` record the exact
  local bytes and the reason for each intentional change or addition.
- For an unchanged pinned file, verification compares its current bytes with
  the original `sha256` map entry. For a modified vendor file, verification
  checks both the preserved upstream hash and the recorded local hash.

## Reviewed records

Paths below are repository-relative. Vendor `upstream_manifest_key` values
are relative to the `.agents/` directory, matching the original map.

| Path | Operation | Upstream/base SHA-256 | Local SHA-256 | Reason |
| --- | --- | --- | --- | --- |
| `eslint.config.js` | modified | `aa67a5bfe64042b37be7dc6b4045fc1bd1de5772e831d7b6a2834b4a6301f734` | `0704b1aa397c3bfa4ae2f96d74543dc7f2adc237252fc2c35f0164f79780ca39` | Apply the existing rules to `.agents/scripts/**/*.js` as actual Node/CommonJS tooling while keeping application files browser/ESM. |
| `.agents/package.json` | added | — | `a51bff776fdd53226e2e67d8f654d17dadfe3decc8bf8bf869cba3aff9813826` | Establish the local CommonJS package boundary required by the vendored `require`-based scripts and tests under the root package's `type: module`. |
| `.agents/scripts/lib/behavioral-record.js` | modified | `a9a1572008bad6e020e1553b18506245a9b0d276e88a5509ceee805e26603a4d` | `19a283be40e33f8ffcb9d565645278872dca33e83865c835965debc387412c40` | Alias intentionally omitted destructured fields to underscore-prefixed names accepted by the existing `varsIgnorePattern`; runtime behavior is unchanged. |
| `.agents/scripts/validate-commands-test.js` | modified | `4d999e9906f6d1ad0373fb7f76c4bb9d2a5bfb5baeb63daeaac011b16e2fdc0f` | `9d61a3c6a98dcdf9899f862c302a68a704166d37587ffe5ca594288e7d5ac379` | Express the required two literal spaces in the assertion regex as `{2}`; the tested output and behavior are unchanged. |

`INSTALLATION.json` and this document are audit metadata for the overlay, not
upstream payload files; they are intentionally not self-hashed. No upstream
commit, provenance field, or untouched pinned hash was changed.
