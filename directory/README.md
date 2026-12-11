# Groundcrew — directory edition

This folder is the plugin as listed in the claude.ai plugin directory. It is
generated from `skills/groundcrew/` by `tools/build-directory-edition.cjs`;
do not edit it by hand.

It contains the skill text only: the stages, the rules and the gates. The
directory accepts no scripts or hooks from an unverified organisation, so the
deploy-gate script and the Claude Code hook that blocks deploy commands are
not in it. The full edition, with those, is the root of this repository and
the `groundcrew-studio` npm package: https://github.com/AlwaysHelpfulandFree/groundcrew-studio

In Claude Code, the full edition installs with:

    /plugin install groundcrew-studio --marketplace AlwaysHelpfulandFree/groundcrew-studio
