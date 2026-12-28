# Contributing to Groundcrew

Thanks for helping make AI-built apps safer. Small, focused pull requests are easiest to review.

## The directory edition

`directory/` is the plugin as listed in the claude.ai plugin directory, which
accepts no scripts or hooks from an unverified organisation. It is generated
from `skills/groundcrew/` by `tools/build-directory-edition.cjs`; never edit it
by hand. After changing the skill text, run `npm run build:directory` and commit
the result; CI fails if it is stale. If a change breaks one of the generator's
anchors, update the matching replacement in the generator.

## What we most want

- **Deploy commands the gate should recognise.** Add a regex to `DEPLOY_PATTERNS`
  in `skills/groundcrew/scripts/gatecheck.cjs`, add the command to the `CAUGHT`
  list in `test/gatecheck.test.cjs`, and add a near-miss that must stay allowed
  to `ALLOWED` (for example a `dev` or `logs` subcommand of the same tool).
- **Tells of generated design.** Extend the list in the UI section of
  `skills/groundcrew/references/stages.md`. Describe the tell, not a brand.
- **Security baseline items.** Add to Part A of the Security stage in `stages.md`
  with a one-line reason, in the same style as the existing items.
- **Legal requirements by jurisdiction.** Add to step 2 of the Legal stage in
  `stages.md`. Cite the law by name; keep it to what an app owner must do.
- **Eval cases.** Add a folder under `evals/` with `case.yaml`, `prompt.md` and
  `graders/`. Fixture code goes under `files/` and is placed by `place-files.sh`.

## Branches and pull requests

Two long-lived branches:

- `staging` — where every change lands first. Open your pull request into
  `staging`, from a feature branch in this repository.
- `main` — what people install and what releases are cut from. The only pull
  requests `main` accepts come from `staging`; the `Branch policy` check fails any
  other source, and branch protection requires that check.

The pipeline on a pull request into `staging`:

1. `CI` — the gate unit tests, a syntax check of the CLI and the directory-edition
   freshness check, on Linux, macOS and Windows across Node 18, 20 and 22.
2. `Evals (Claude Fable 5.1)` — the eval suite in `evals/`, run with Claude Fable
   5.1 as both the agent under test and the judge, one run per case, no baseline
   arm. It runs only when the pull request changes `skills/` or `evals/`;
   otherwise the check passes without running anything, because each run costs
   real money. It needs the `ANTHROPIC_API_KEY` repository secret, so it cannot
   run for pull requests from forks; a maintainer re-runs those from a branch
   here.

Once both are green and the pull request is merged into `staging`, raise
`staging` into `main`. That pull request runs the same pipeline with three runs
per case. Merge it, then release from `main` as described below.

Start feature branches from `main` when `staging` has nothing unreleased. Each
merge into `main` adds a merge commit that `staging` does not have, and `main`
only accepts a branch that is up to date with it; the next feature branch is
what carries that commit back into `staging`.

The with-versus-without comparison (`--ablation with-without`) is not part of
the pipeline because it doubles the cost; run it locally when the skill text
changes materially and quote the delta in the pull request.

## Running things

```bash
npm test                         # gate unit tests (Node 18+, no dependencies)
node skills/groundcrew/scripts/gatecheck.cjs --dir path/to/a/project
claude plugin validate .         # manifest checks
claude plugin eval . --scaffold --allow-tools Bash Write Edit   # behaviour evals (uses your Claude account)
```

## Style

- Plain English, short sentences, British spelling in prose. Explain the reason
  behind a rule so the agent can apply it to cases the rule doesn't list.
- Zero runtime dependencies in `gatecheck.cjs` and `cli/groundcrew-studio.cjs`: they run inside
  other people's projects.
- Never put a real secret, key or personal data in fixtures or examples.

## Releasing (maintainers)

`main` and `staging` are protected by rulesets (see `.github/rulesets/`): no
direct pushes, no force pushes, every change through a pull request with the
checks green. A release therefore travels the same road as any other change.

1. On a branch from `staging` (for example `release/vX.Y.Z`; merge `main` into it
   if `main` has commits `staging` lacks): update
   `CHANGELOG.md` and bump `version` in `package.json`,
   `.claude-plugin/plugin.json` and the `metadata` block of
   `skills/groundcrew/SKILL.md`, then run `npm run build:directory`. Open a pull
   request into `staging` and merge it once green.
2. Open the pull request from `staging` into `main` and merge it once green.
3. Tag the merge commit on `main` as `vX.Y.Z` and publish a GitHub release from
   that tag; the publish workflow publishes to npm through trusted publishing,
   with provenance, and skips a version that is already there.
