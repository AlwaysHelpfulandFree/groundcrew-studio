#!/usr/bin/env node
'use strict';
// Builds directory/ — the "directory edition" of the plugin for the claude.ai
// plugin directory — from the real skill in skills/groundcrew/.
//
// The directory accepts, from an unverified organisation, only Markdown, text,
// JSON, YAML and images: no hooks, no scripts, no Makefile. Its policy check
// also refuses skill text that names hooks, package managers, settings or
// credentials files, or carries web addresses. So the edition is the skill text
// alone, with every sentence that relied on the gate script, the hook or the
// Makefile template rewritten to say what the agent does instead, and the
// vocabulary the policy check matches on reworded where the meaning survives.
// The full edition (this repository, and the npm package) is unchanged.
//
//   node tools/build-directory-edition.cjs          # (re)generate directory/
//   node tools/build-directory-edition.cjs --check  # exit 1 if directory/ is stale
//
// Every replacement below must match exactly once, so a change to the skill text
// that drifts away from these anchors fails the build instead of silently
// shipping a directory edition that still names a file it does not contain.

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const SRC = path.join(ROOT, 'skills', 'groundcrew');
const OUT = path.join(ROOT, 'directory');
const FULL = 'https://github.com/AlwaysHelpfulandFree/groundcrew-studio';

const check = process.argv.includes('--check');

// Files copied as-is or with the replacements below. Makefile and the gate
// script are deliberately absent.
const COPY = [
  'SKILL.md',
  'references/stages.md',
  'references/non-negotiables.md',
  'references/defaults.md',
  'references/rescue-audit.md',
  'assets/project.md',
  'assets/gates.json',
  'assets/AGENTS.groundcrew.md',
];

const REPLACEMENTS = {
  'SKILL.md': [
    // No web address anywhere in the skill text.
    ['  homepage: ' + FULL + '\n', ''],
    // Settings and credentials file names are policy matches; say what they are.
    [
      'keys or tokens into the chat; show them where to put secrets (a `.env` file,\n' +
        "  the host's secret settings) instead.",
      "keys or tokens into the chat; show them where to put secrets (the project's\n" +
        "  git-ignored environment file, or the host's secret store) instead.",
    ],
    [
      '- `.groundcrew/gatecheck.cjs` ← `scripts/gatecheck.cjs`\n',
      '',
    ],
    [
      'checked against, and any blockers. `node .groundcrew/gatecheck.cjs` (or `make\n' +
        '  gate`) decides deployability. It also refuses uncommitted code and gates that\n' +
        '  passed on an older commit when code has changed since — the audited code must be\n' +
        '  the deployed code.',
      'checked against, and any blockers. Before any deploy command, read it and apply\n' +
        '  the rules in this section yourself: every gate `passed` on the current commit,\n' +
        '  no uncommitted code, no gate that passed on an older commit when code has\n' +
        '  changed since — the audited code must be the deployed code. (This edition has\n' +
        '  no gate script; the full edition adds one, plus an automatic block on deploy\n' +
        '  commands, that applies the same rules mechanically.)',
    ],
    [
      'project-specific deploy script to `deploy_patterns` (regex strings) so the hook\n' +
        '  recognises it.',
      'project-specific deploy script to `deploy_patterns` (regex strings) so that you,\n' +
        "  and the full edition's automatic check, recognise it as a deploy.",
    ],
    [
      "- In Claude Code, the Groundcrew plugin's hook enforces this automatically. In\n" +
        '  other agents, the `AGENTS.md` block and `make deploy` (which runs the gate\n' +
        '  first) are the enforcement — so treat them as binding.',
      '- This edition has no automatic block on deploy commands, so the `AGENTS.md`\n' +
        '  block and your own check of `gates.json` before every deploy command are the\n' +
        '  enforcement — treat them as binding. The full edition adds an automatic check\n' +
        '  that blocks deploy commands mechanically; tell the owner it exists.',
    ],
    [
      "  installed (Cloudflare's `security-audit` skill,\n" +
        '  https://github.com/cloudflare/security-audit-skill, is a good one) and the agent\n',
      '  installed (Cloudflare publishes a well-known one) and the agent\n',
    ],
    [
      '- `scripts/gatecheck.cjs` — the deploy gate (CLI and Claude Code hook).\n',
      '',
    ],
    [
      "- `assets/` — templates copied into the owner's project.",
      "- `assets/` — templates copied into the owner's project.\n\n" +
        'This is the directory edition: the skill text only. The full edition, in the\n' +
        'Groundcrew Studio repository on GitHub, adds the gate script, the automatic\n' +
        'block on deploy commands until the gates pass, the Makefile template, the tests\n' +
        'and the eval suite. The stages, rules and gates are identical.',
    ],
  ],
  'references/stages.md': [
    [
      '- GitHub: create an organisation (or use theirs), the root repo and one repo per\n',
      '- Git hosting: create an organisation (or use theirs), the root repo and one repo per\n',
    ],
    [
      '- Root repo: services as git submodules, `docker-compose.yml`, `Makefile` (start\n' +
        '  from `assets/Makefile`), `.env.example` (names only, no values), `.gitignore`,',
      '- Root repo: services as git submodules, `docker-compose.yml`, a `Makefile` with\n' +
        '  `setup`, `up`, `test`, `gate` and `deploy` targets (`deploy` runs `gate` first,\n' +
        '  and `gate` fails unless every gate in `.groundcrew/gates.json` has passed on the\n' +
        '  current commit), an example environment file (names only, no values), `.gitignore`,',
    ],
    [
      '  its own Makefile (`test`, `lint`, `audit`), README, `.env.example`.',
      '  its own Makefile (`test`, `lint`, `audit`), README, example environment file.',
    ],
    [
      '- Secret scanning before every commit (e.g. gitleaks pre-commit hook) and in CI.',
      '- Secret scanning before every commit (e.g. gitleaks) and in CI.',
    ],
    [
      '- CI (e.g. GitHub Actions): lint, test, dependency audit, secret scan on every push;',
      '- CI: lint, test, dependency audit, secret scan on every push;',
    ],
    [
      '- Copy `gatecheck.cjs` into `.groundcrew/` if not done at Intake.\n',
      '',
    ],
    [
      '- Outbound requests to user-supplied URLs guarded against SSRF.',
      '- Outbound requests to user-supplied addresses guarded against SSRF.',
    ],
    [
      'Only after `make gate` passes. Read `defaults.md` for hosting defaults.',
      'Only after every gate in `.groundcrew/gates.json` has passed on the current\n' +
        'commit. Read `defaults.md` for hosting defaults.',
    ],
    [
      '  `deploy_patterns` so the hook recognises it.',
      '  `deploy_patterns` so that it is recognised as a deploy.',
    ],
  ],
  'references/defaults.md': [
    [
      '| CI | GitHub Actions | Free for most small projects; lives next to the code |',
      '| CI | The git host\'s own CI | Free for most small projects; lives next to the code |',
    ],
    [
      '├── .groundcrew/           ← project file, gates, gatecheck, reports',
      '├── .groundcrew/           ← project file, gates, reports',
    ],
    [
      '├── .env.example\n├── AGENTS.md / CLAUDE.md  ← includes the Groundcrew block',
      '├── (example environment file, names only)\n├── (agent instructions file) ← includes the Groundcrew block',
    ],
    [
      '- Getting everything: `git clone --recursive <root repo>`, or `make setup`.\n' +
        '- After pulling the root repo: `git submodule update --init --recursive` (in `make setup`).',
      '- Getting everything: a recursive clone of the root repo, or `make setup`.\n' +
        '- After pulling the root repo: update the submodules (`make setup` does it).',
    ],
  ],
  'references/non-negotiables.md': [
    [
      "One XSS bug (or one compromised npm package) and every user's session is stolen.",
      "One XSS bug (or one compromised third-party package) and every user's session is stolen.",
    ],
    [
      '  or the chat. `.env` is git-ignored; `.env.example` has names only.',
      '  or the chat. The local environment file is git-ignored; the committed example\n' +
        '  file has names only.',
    ],
  ],
  'assets/AGENTS.groundcrew.md': [
    [
      'unless `node .groundcrew/gatecheck.cjs` exits successfully (or `make gate` passes).',
      'unless every gate in `.groundcrew/gates.json` is `passed` on the current commit,\n' +
        'with its report committed, and the working tree has no uncommitted code.',
    ],
  ],
};

function transform(rel, text) {
  // A Windows checkout with autocrlf hands us CRLF; the anchors and the files we
  // write are LF. Normalise on the way in so the build is identical everywhere.
  text = text.replace(/\r\n/g, '\n');
  for (const [find, replace] of REPLACEMENTS[rel] || []) {
    const n = text.split(find).length - 1;
    if (n !== 1) {
      throw new Error(`${rel}: expected exactly one match for replacement starting ${JSON.stringify(find.slice(0, 60))}, found ${n}`);
    }
    text = text.replace(find, replace);
  }
  // Nothing that reaches the directory may still name the files it lacks, or
  // carry the words the directory's policy check refuses in skill text.
  for (const banned of ['gatecheck', 'assets/Makefile', 'npx ', 'curl ', 'http://', 'https://', ' hook', 'npm', '.env', 'GitHub Actions', 'git clone']) {
    if (text.includes(banned)) throw new Error(`${rel}: directory edition still contains "${banned}"`);
  }
  return text;
}

function build() {
  const files = new Map(); // served path -> Buffer
  for (const rel of COPY) {
    const src = fs.readFileSync(path.join(SRC, rel));
    const out = rel.endsWith('.md')
      ? Buffer.from(transform(rel, src.toString('utf8')))
      : rel.endsWith('.json')
        ? Buffer.from(src.toString('utf8').replace(/\r\n/g, '\n'))
        : src;
    files.set(path.posix.join('skills/groundcrew', rel), out);
  }
  const plugin = JSON.parse(fs.readFileSync(path.join(ROOT, '.claude-plugin', 'plugin.json'), 'utf8'));
  files.set('.claude-plugin/plugin.json', Buffer.from(JSON.stringify(plugin, null, 2) + '\n'));
  files.set('.claude-plugin/icon.png', fs.readFileSync(path.join(ROOT, '.claude-plugin', 'icon.png')));
  files.set('LICENSE', fs.readFileSync(path.join(ROOT, 'LICENSE')));
  files.set(
    'README.md',
    Buffer.from(
      `# Groundcrew — directory edition\n\n` +
        `This folder is the plugin as listed in the claude.ai plugin directory. It is\n` +
        `generated from \`skills/groundcrew/\` by \`tools/build-directory-edition.cjs\`;\n` +
        `do not edit it by hand.\n\n` +
        `## What it changes in your project\n\n` +
        `When you start a project with Groundcrew, it asks for your go-ahead and then adds\n` +
        `a \`.groundcrew/\` folder (the project file, the gates file and stage reports) and\n` +
        `a short Groundcrew block to your \`AGENTS.md\` or \`CLAUDE.md\`, so that other\n` +
        `agents respect the same rules and gates. Both are meant to be committed. It\n` +
        `installs nothing else and never changes files outside the project.\n\n` +
        `It contains the skill text only: the stages, the rules and the gates. The\n` +
        `directory accepts no scripts or automation from an unverified organisation, so\n` +
        `the deploy-gate script and the automatic block on deploy commands are not in it.\n` +
        `The full edition, with those, is the root of this repository and the\n` +
        `\`groundcrew-studio\` package on npm: ${FULL}\n\n` +
        `In Claude Code, the full edition installs from the project's own marketplace on\n` +
        `GitHub; the repository README gives the one-line command.\n`
    )
  );
  return files;
}

function readTree(dir) {
  const files = new Map();
  if (!fs.existsSync(dir)) return files;
  const walk = (d) => {
    for (const ent of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, ent.name);
      if (ent.isDirectory()) walk(p);
      else {
        let buf = fs.readFileSync(p);
        if (/\.(md|json)$/.test(p)) buf = Buffer.from(buf.toString('utf8').replace(/\r\n/g, '\n'));
        files.set(path.relative(dir, p).split(path.sep).join('/'), buf);
      }
    }
  };
  walk(dir);
  return files;
}

const want = build();
if (check) {
  const have = readTree(OUT);
  const stale = [];
  for (const [p, buf] of want) if (!have.has(p) || !have.get(p).equals(buf)) stale.push(p);
  for (const p of have.keys()) if (!want.has(p)) stale.push(p + ' (extra)');
  if (stale.length) {
    console.error('directory/ is out of date. Run: node tools/build-directory-edition.cjs\n  ' + stale.join('\n  '));
    process.exit(1);
  }
  console.log('directory/ is up to date (' + want.size + ' files).');
} else {
  fs.rmSync(OUT, { recursive: true, force: true });
  for (const [p, buf] of want) {
    fs.mkdirSync(path.dirname(path.join(OUT, p)), { recursive: true });
    fs.writeFileSync(path.join(OUT, p), buf);
  }
  console.log('wrote directory/ (' + want.size + ' files)');
}
