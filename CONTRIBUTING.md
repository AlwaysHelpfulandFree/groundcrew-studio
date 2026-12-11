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

1. Update `CHANGELOG.md` and bump `version` in `package.json` and `.claude-plugin/plugin.json`.
2. Tag `vX.Y.Z` and publish a GitHub release; the publish workflow pushes to npm.
