#!/usr/bin/env node
'use strict';
// Builds directory/ — the "directory edition" of the plugin for the claude.ai
// plugin directory — from the real skill in skills/groundcrew/.
//
// The directory accepts, from an unverified organisation, only Markdown, text,
// JSON, YAML and images: no hooks, no scripts, no Makefile. So the edition is the
// skill text alone, with every sentence that relies on the gate script, the hook
// or the Makefile template rewritten to say what the agent does instead. The
// full edition (this repository, and the npm package) is unchanged.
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
        '  no gate script; the full edition on GitHub adds one, plus a Claude Code hook,\n' +
        '  that applies the same rules mechanically.)',
    ],
    [
      'project-specific deploy script to `deploy_patterns` (regex strings) so the hook\n' +
        '  recognises it.',
      'project-specific deploy script to `deploy_patterns` (regex strings) so that you,\n' +
        '  and the full edition\'s hook, recognise it as a deploy.',
    ],
    [
      '- In Claude Code, the Groundcrew plugin\'s hook enforces this automatically. In\n' +
        '  other agents, the `AGENTS.md` block and `make deploy` (which runs the gate\n' +
        '  first) are the enforcement — so treat them as binding.',
      '- This edition ships no hook, so the `AGENTS.md` block and your own check of\n' +
        '  `gates.json` before every deploy command are the enforcement — treat them as\n' +
        '  binding. The full edition on GitHub adds a Claude Code hook that blocks deploy\n' +
        '  commands mechanically; tell the owner it exists.',
    ],
    [
      '  installed (Cloudflare\'s `security-audit` skill,\n' +
        '  https://github.com/cloudflare/security-audit-skill, is a good one) and the agent\n',
      '  installed (Cloudflare publishes a well-known one) and the agent\n',
    ],
    [
      '- `scripts/gatecheck.cjs` — the deploy gate (CLI and Claude Code hook).\n',
      '',
    ],
    [
      '- `assets/` — templates copied into the owner\'s project.',
      '- `assets/` — templates copied into the owner\'s project.\n\n' +
        'This is the directory edition: the skill text only. The full edition at\n' +
        FULL + ' adds the gate script, the Claude Code hook that\n' +
        'blocks deploy commands until the gates pass, the Makefile template, the tests\n' +
        'and the eval suite. The stages, rules and gates are identical.',
    ],
  ],
  'references/stages.md': [
    [
      '- Root repo: services as git submodules, `docker-compose.yml`, `Makefile` (start\n' +
        '  from `assets/Makefile`), `.env.example` (names only, no values), `.gitignore`,',
      '- Root repo: services as git submodules, `docker-compose.yml`, a `Makefile` with\n' +
        '  `setup`, `up`, `test`, `gate` and `deploy` targets (`deploy` runs `gate` first,\n' +
        '  and `gate` fails unless every gate in `.groundcrew/gates.json` has passed on the\n' +
        '  current commit), `.env.example` (names only, no values), `.gitignore`,',
    ],
    [
      '- Copy `gatecheck.cjs` into `.groundcrew/` if not done at Intake.\n',
      '',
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
      '├── .groundcrew/           ← project file, gates, gatecheck, reports',
      '├── .groundcrew/           ← project file, gates, reports',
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
  for (const [find, replace] of REPLACEMENTS[rel] || []) {
    const n = text.split(find).length - 1;
    if (n !== 1) {
      throw new Error(`${rel}: expected exactly one match for replacement starting ${JSON.stringify(find.slice(0, 60))}, found ${n}`);
    }
    text = text.replace(find, replace);
  }
  // Nothing that reaches the directory may still name the files it lacks.
  for (const banned of ['gatecheck', 'assets/Makefile', 'npx ', 'curl ']) {
    if (text.includes(banned)) throw new Error(`${rel}: directory edition still contains "${banned}"`);
  }
  // The directory refuses skills that point Claude at instructions on someone
  // else's domain, so the only URL the edition may carry is this repository.
  for (const url of text.match(/https?:\/\/[^\s)`>]+/g) || []) {
    if (!url.startsWith(FULL)) throw new Error(`${rel}: external URL in directory edition: ${url}`);
  }
  return text;
}

function build() {
  const files = new Map(); // served path -> Buffer
  for (const rel of COPY) {
    const src = fs.readFileSync(path.join(SRC, rel));
    const out = rel.endsWith('.md') ? Buffer.from(transform(rel, src.toString('utf8'))) : src;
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
        `directory accepts no scripts or hooks from an unverified organisation, so the\n` +
        `deploy-gate script and the Claude Code hook that blocks deploy commands are\n` +
        `not in it. The full edition, with those, is the root of this repository and\n` +
        `the \`groundcrew-studio\` npm package: ${FULL}\n\n` +
        `In Claude Code, the full edition installs with:\n\n` +
        `    /plugin install groundcrew-studio --marketplace AlwaysHelpfulandFree/groundcrew-studio\n`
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
      else files.set(path.relative(dir, p).split(path.sep).join('/'), fs.readFileSync(p));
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
