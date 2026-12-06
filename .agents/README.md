# Project-local engineering skills

This repository includes all 26 skills from
[Addy Osmani's agent-skills](https://github.com/addyosmani/agent-skills).
The source revision and installation scope are recorded in
[INSTALLATION.json](INSTALLATION.json); the upstream [MIT license](LICENSE)
applies to the vendored pack.

Codex discovers these skills from this repository's `.agents/skills/` directory.
Use the relevant `skills/<name>/SKILL.md` only when it matches the task.
No global or workspace-level installation is required. Start with this
project's root `AGENTS.md` and preserve its Git workflow and design guidance.

Supporting `agents/`, `references/`, `scripts/`, `commands/`, `docs/`, and
`hooks/` files preserve the skills' relative references. Their presence does
not enable hooks, configure browser servers, or grant release permission.
The upstream repository's own AGENTS.md and CLAUDE.md are deliberately omitted;
they configure development of the skill pack, not this application.

Update the pinned pack explicitly after reviewing upstream changes. Preserve
local project requirements and review the license before adding dependencies.
