# Branch rulesets

The repository's branch protection, as code. Apply or re-apply with the GitHub
CLI signed in as a repository admin:

    gh api -X POST repos/AlwaysHelpfulandFree/groundcrew-studio/rulesets --input .github/rulesets/protect-main.json
    gh api -X POST repos/AlwaysHelpfulandFree/groundcrew-studio/rulesets --input .github/rulesets/protect-staging.json

To update an existing ruleset, find its id with
`gh api repos/AlwaysHelpfulandFree/groundcrew-studio/rulesets` and use
`-X PUT .../rulesets/<id>` instead.

- **Protect main**: the default branch takes pull requests only, from the
  `staging` branch (the `only-staging-into-main` check), with CI on every
  platform and the Fable eval suite green and the branch up to date. No force
  pushes, no deletion, no bypass for anyone.
- **Protect staging**: the same, minus the staging-only check, so feature
  branches merge into `staging` through a pull request with CI and evals green.

The integration id 15368 is GitHub Actions, which pins each check to the
Actions app so a status with the same name from elsewhere cannot satisfy it.
