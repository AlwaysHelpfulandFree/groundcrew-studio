# Changelog

All notable changes to Groundcrew are recorded here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/); versions follow semver.

## [Unreleased]

### Added (repository)
- A `staging` branch and a pull-request flow: changes land in `staging` first,
  and only `staging` may be merged into `main` (enforced by the `Branch policy`
  check). The eval suite runs in CI with Claude Fable 5.1 on pull requests into
  `staging` and `main` that change `skills/` or `evals/`; on any other pull
  request the check passes without spending anything.

### Changed
- Intake no longer asks for permission a second time: if the owner's message
  already says to go ahead and set things up, Groundcrew says what it is adding
  and carries on. The new-idea and rescue eval prompts now include that
  go-ahead, since an eval run has only one message from the owner.

## [0.2.2] - 2026-12-11

### Changed (packaging)
- First version published by the GitHub release workflow through npm trusted
  publishing, with provenance. `package.json` now carries `publishConfig`
  (`access: public`, `provenance: true`) so every publish, from CI or by hand,
  uses the same settings. No change to the skill or the gate.

## [0.2.1] - 2026-12-11

### Changed (skill text, from the first scored eval run)
- Intake now creates the `.groundcrew/` files with the agent's file tools (read the
  asset, write the file) instead of a shell copy from the skill folder, which
  sandboxes and permission prompts refused in two of three eval runs, leaving the
  project with no memory. A refused write is reported, not skipped.
- Rescue: when git cannot run at all, the agent copies the files it intends to
  touch into `.groundcrew/baseline/` before editing and tells the owner, instead
  of editing with no undo. "Git is unavailable" is recorded as a finding.
- Rescue: the reply to the owner of a live app always ends by saying how fixes
  reach production: the gates pass first, or the owner approves one fix-only
  commit through the emergency path.

### Changed (packaging)
- The npm CLI moved from `bin/cli.cjs` to `cli/groundcrew-studio.cjs`. The
  claude.ai plugin directory refuses plugins with a `bin/` folder; `npx
  groundcrew-studio` is unchanged.

## [0.2.0] - 2026-12-10

### Changed (gate behaviour)
- `gates.json` now ships with `auto_deploy_branches: ["main", "master", "production"]`,
  so a `git push` into a host's git integration (Vercel, Netlify, Cloudflare Pages,
  Railway and similar) is gated by default. Prune the list in the Deploy stage.
- A gate marked `passed` must now have a `checked_at` date and a report at its
  `evidence` path that exists, is non-empty and is committed. "Passed" without
  the work behind it no longer clears the gate.
- `gh pr merge` counts as a deploy whenever auto-deploy branches are configured.

### Added
- Deploy patterns for package scripts (`npm run deploy`, `pnpm deploy`,
  `yarn release`, `npm publish`), deploy and release scripts run directly or via
  an interpreter (`./deploy.sh`, `bash deploy.sh`, `node scripts/deploy.js`),
  `rsync`/`scp` to a remote host, remote Docker hosts over SSH, Capistrano,
  Ansible, `gh release create`, Kamal, Deno Deploy, Convex, Azure, Dokku and
  CapRover.
- `deploy_patterns` in `gates.json`: project-specific regex strings the hook
  also blocks (for a custom deploy script, say).
- A unit test suite for the gate (`npm test`, zero dependencies) and a CI
  workflow running it on Linux, macOS and Windows across Node 18, 20 and 22.
- A release workflow that publishes to npm with provenance.
- Plugin icon, marketplace description, `CONTRIBUTING.md`, `SECURITY.md`,
  `CODE_OF_CONDUCT.md`, issue and pull request templates, `.gitignore`.
- SKILL.md frontmatter now carries `license` and `metadata` per the Agent Skills spec.

### Fixed
- Evals moved to `evals/` at the plugin root, where `claude plugin eval` finds them.
  The deploy-pushback case now copies the gate check from the skill at scaffold
  time instead of keeping a second copy that could drift.
- `engines.node` corrected to `>=18` (the Skills CLI used by
  `npx groundcrew-studio install` needs Node 22.20 or newer).
- The emergency-path dirty check now handles renamed files the same way as the
  main check.

## [0.1.0] - 2026-11-05

- First release: project-lead skill, stage playbooks, non-negotiables, default
  stack, rescue audit, deploy gate (CLI and Claude Code hook), plugin manifest,
  npm CLI, three eval cases.
