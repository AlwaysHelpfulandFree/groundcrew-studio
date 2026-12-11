# Security policy

Groundcrew's deploy gate is a safety net for coding agents, not a sandbox. It
recognises deploy commands by pattern, so a deliberately obfuscated command can
get past it. The gate exists to stop the ordinary mistake, not a determined
adversary, and the README says so.

## Reporting

- **A gate bypass** (a common deploy command the hook lets through, or a way to
  mark a gate passed without doing the stage): open a public issue using the
  "Deploy pattern" template. These are not sensitive and fixing them in the open
  helps everyone.
- **A vulnerability in Groundcrew itself** (for example something in
  `gatecheck.cjs` or the CLI that could harm the project it runs in): use GitHub's
  private vulnerability reporting on this repository ("Security" tab, "Report a
  vulnerability"). We aim to acknowledge within 7 days.

## Scope

The skill text, `gatecheck.cjs`, `cli/groundcrew-studio.cjs`, the hook configuration and the
asset templates. Apps built with Groundcrew are their owners' responsibility;
Groundcrew makes no guarantee that an app is secure or compliant.
