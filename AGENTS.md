# Working in this repository

Fadlos admin and operations dashboard, built with React, TypeScript, and
Vite. Application code is in `src/`.

## Git workflow

### Mandatory pre-change gate

- Before editing any tracked project file or adding a file for a fix, update,
  or new feature, inspect `git status --short`, the current branch, and the
  relevant local and remote branches. Fetch `origin` when available.
- Treat branch creation as a mandatory gate. Never implement changes directly
  on `main` or `develop`.
- Keep exactly two permanent branches: `main` and `develop`.
  - `main` is the stable production and release branch.
  - `develop` is the integration branch for completed, verified work.
- Update local `develop` from `origin/develop` with a fast-forward when safe.
  If `develop` does not exist yet, initialize it from the current production
  `main` once and publish it to `origin/develop`.
- Create every temporary branch from current `develop`:
  - `fix/<name>` for bug fixes.
  - `feature/<name>` for updates and new features.
- If changes were accidentally started on `main` or `develop`, immediately
  create and switch to the appropriate temporary branch before making further
  changes. Preserve the worktree. If its base differs from current `develop`,
  safely transplant only the task's work onto a branch based on `develop`.
- Do not force a checkout, reset, clean, overwrite, or stash somebody else's
  work to satisfy this workflow. Use an isolated worktree when unrelated
  changes or concurrent implementation prevent a safe branch switch.

### Integration and cleanup

- Keep commits small, scoped, and verifiable. Stage only the current task's
  files; preserve unrelated changes and unique local evidence.
- Verify the work and commit it on its temporary branch.
- Merge verified feature and fix branches into `develop`, never directly into
  `main`. Prefer a fast-forward when possible; resolve conflicts on the
  temporary branch and repeat the affected checks before integration.
- Push completed integrations to `origin/develop` and set its upstream to
  `origin/develop`, not `origin/main`.
- After the merge and push succeed, delete the temporary branch locally and
  on `origin` if it was published. Confirm the remote branch has no unmerged
  work before deleting it; never delete another task's branch as cleanup.
- Preserve unique local evidence before deleting branches or worktrees.
  Temporary branches belonging to active tasks may remain until their work
  is integrated; do not treat them as permanent branches.

### Production releases

- Stable `develop` is a release candidate, not permission to deploy.
- After verification, describe the concrete release and always ask the user
  to approve releasing `develop` to `main` for production. Wait for explicit
  approval for that release; earlier release approvals do not authorize a new
  release. Do not merge into or push `main` before approval arrives.
- Once approved, review the exact release diff and merge `develop` into `main`.
  Treat pushing `main` as a production release action; follow this
  repository's deployment process.
- After deployment, verify the relevant behavior in the released application
  or service. A successful build or push alone does not prove a successful
  release.
- Avoid force-pushing shared branches or rewriting published history.

## Implementation and verification

- Surface material assumptions before implementation.
- Keep changes small, scoped, and verifiable. Use an isolated branch or
  worktree for risky or concurrent implementation.
- Review specification compliance before general code quality.
- Do not close a phase until applicable tests, builds, and relevant runtime
  checks pass. For documentation-only changes, review accuracy, scope, and
  Markdown formatting; a new test suite is not needed.
- Run `npm run lint` and `npm run build` for dashboard changes. Run relevant
  Node tests with `node --test` followed by the affected `.test.mjs` paths.
  Inspect affected flows in a browser; include mobile and Arabic/RTL checks
  when layout, imagery, or localization is affected.
- Prefer official documentation for framework and library decisions.
- Record significant architectural decisions with the rationale and tradeoffs
  in repository documentation.
- Never commit credentials, environment secrets, or unrelated task output.

## Design guidance

Read [Design.md](Design.md) before changing UI, brand assets, typography,
layout, motion, or localization. Follow its approved direction and keep the
shared design rules current when an approved design decision changes.

## Photorealistic human image generation

For photorealistic human models, portraits, character sheets, and real-world
scenes featuring people, load and follow `$real-human-model` from
`/Users/royal/.codex/skills/real-human-model/SKILL.md`. Apply its required
realism check before every relevant image-tool call, including variants
and retries.

## Project-local engineering skills

This repository vendors the full Addy Osmani skill pack in
[.agents/skills](.agents/skills), pinned in
[.agents/INSTALLATION.json](.agents/INSTALLATION.json). Use these local copies
for this project; no global installation or workspace-level skill directory
is required. Load only the skills relevant to the task.

- Read `CONSTRAINTS.md` when present before changing code. Use
  [.agents/skills/constraint-driven-development/SKILL.md](.agents/skills/constraint-driven-development/SKILL.md)
  when defining or changing quality standards. Preserve agreed limits and
  existing checks; never weaken them to make a change pass.
- Use
  [.agents/skills/accessibility-engineering/SKILL.md](.agents/skills/accessibility-engineering/SKILL.md)
  to audit and fix existing interfaces. Combine automated checks with keyboard,
  contrast, zoom, reduced-motion, and assistive-technology testing, and report
  unperformed checks. Use Flutter semantics and native accessibility tooling
  for mobile apps. Backend-only work needs no interface accessibility audit.
- Preserve this repository's architecture, design guidance, verification
  commands, and Git workflow. Skill installation does not authorize
  production releases or unrelated refactors.
