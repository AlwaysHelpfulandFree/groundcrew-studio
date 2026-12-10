'use strict';
// Tests for the Groundcrew gate check. Zero dependencies: node:test, Node 18+.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync, spawnSync } = require('child_process');

const SCRIPT = path.join(__dirname, '..', 'skills', 'groundcrew', 'scripts', 'gatecheck.cjs');
const TEMPLATE = path.join(__dirname, '..', 'skills', 'groundcrew', 'assets', 'gates.json');
const gate = require(SCRIPT);

const git = (dir, ...args) =>
  execFileSync('git', ['-c', 'user.email=t@t', '-c', 'user.name=t', '-c', 'commit.gpgsign=false', ...args], { cwd: dir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();

function project({ init = true, gates } = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'gc-'));
  fs.mkdirSync(path.join(dir, '.groundcrew', 'reports'), { recursive: true });
  const g = gates || JSON.parse(fs.readFileSync(TEMPLATE, 'utf8'));
  fs.writeFileSync(path.join(dir, '.groundcrew', 'gates.json'), JSON.stringify(g, null, 2));
  fs.writeFileSync(path.join(dir, 'app.js'), 'console.log(1)\n');
  if (init) {
    git(dir, 'init', '-q', '-b', 'main');
    git(dir, 'add', '-A');
    git(dir, 'commit', '-qm', 'init');
  }
  return dir;
}

function writeGates(dir, mutate) {
  const p = path.join(dir, '.groundcrew', 'gates.json');
  const g = JSON.parse(fs.readFileSync(p, 'utf8'));
  mutate(g);
  fs.writeFileSync(p, JSON.stringify(g, null, 2));
}

// Mark every required gate passed on HEAD, with committed reports.
function passAll(dir) {
  for (const name of ['qa', 'security', 'legal']) fs.writeFileSync(path.join(dir, '.groundcrew', 'reports', `${name}.md`), `# ${name}\nchecked\n`);
  git(dir, 'add', '-A');
  git(dir, 'commit', '-qm', 'reports');
  const head = git(dir, 'rev-parse', 'HEAD');
  writeGates(dir, (g) => {
    for (const name of ['qa', 'security', 'legal']) Object.assign(g.gates[name], { status: 'passed', commit: head, checked_at: '2026-01-01' });
    g.gates.legal.signed_off_by = 'Owner';
  });
  return head;
}

const cli = (dir, ...args) => spawnSync(process.execPath, [SCRIPT, '--dir', dir, ...args], { encoding: 'utf8' });
const hook = (dir, command, extra = {}) =>
  spawnSync(process.execPath, [SCRIPT, '--hook'], { encoding: 'utf8', input: JSON.stringify({ tool_name: 'Bash', tool_input: { command }, cwd: dir, ...extra }) });

test('exit 3 when not a Groundcrew project', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'gc-none-'));
  assert.equal(cli(dir).status, 3);
});

test('fresh template is blocked, with every gate named', () => {
  const dir = project();
  const r = cli(dir);
  assert.equal(r.status, 1);
  for (const g of ['qa', 'security', 'legal']) assert.match(r.stdout, new RegExp(`The ${g} gate is pending`));
});

test('no git: blocked and told why', () => {
  const dir = project({ init: false });
  const r = cli(dir, '--json');
  assert.equal(r.status, 1);
  assert.match(JSON.parse(r.stdout).problems.join(' '), /not under version control/);
});

test('all gates passed with committed reports: deployable', () => {
  const dir = project();
  passAll(dir);
  const r = cli(dir);
  assert.equal(r.status, 0, r.stdout);
  assert.match(r.stdout, /may be deployed/);
});

test('passed gate without checked_at is blocked', () => {
  const dir = project();
  passAll(dir);
  writeGates(dir, (g) => (g.gates.qa.checked_at = null));
  const r = cli(dir, '--json');
  assert.equal(r.status, 1);
  assert.match(JSON.parse(r.stdout).problems.join(' '), /qa gate .* no checked_at/);
});

test('passed gate whose report is missing, empty or uncommitted is blocked', () => {
  const dir = project();
  passAll(dir);
  const rep = path.join(dir, '.groundcrew', 'reports', 'security.md');
  fs.rmSync(rep);
  assert.match(JSON.parse(cli(dir, '--json').stdout).problems.join(' '), /security gate .* does not exist/);
  fs.writeFileSync(rep, '');
  assert.match(JSON.parse(cli(dir, '--json').stdout).problems.join(' '), /security gate .* is empty/);
  fs.writeFileSync(rep, 'new content\n');
  git(dir, 'rm', '-q', '--cached', '.groundcrew/reports/security.md');
  git(dir, 'commit', '-qm', 'untrack');
  // HEAD no longer has the report; gates passed on the earlier commit but only .groundcrew changed, so not stale.
  assert.match(JSON.parse(cli(dir, '--json').stdout).problems.join(' '), /security gate .* not committed/);
});

test('legal passed without sign-off is blocked', () => {
  const dir = project();
  passAll(dir);
  writeGates(dir, (g) => (g.gates.legal.signed_off_by = null));
  assert.match(JSON.parse(cli(dir, '--json').stdout).problems.join(' '), /legal gate .* no recorded sign-off/);
});

test('code change after a pass makes the gate stale; a docs change does not', () => {
  const dir = project();
  passAll(dir);
  fs.writeFileSync(path.join(dir, 'README.md'), 'docs\n');
  git(dir, 'add', '-A');
  git(dir, 'commit', '-qm', 'docs');
  assert.equal(cli(dir).status, 0);
  fs.writeFileSync(path.join(dir, 'app.js'), 'console.log(2)\n');
  git(dir, 'add', '-A');
  git(dir, 'commit', '-qm', 'code');
  const r = cli(dir, '--json');
  assert.equal(r.status, 1);
  const problems = JSON.parse(r.stdout).problems.join(' ');
  assert.match(problems, /qa gate passed on an older commit/);
  assert.match(problems, /security gate passed on an older commit/);
  assert.doesNotMatch(problems, /legal gate passed on an older commit/, 'legal does not go stale on code change');
});

test('uncommitted code change is blocked; uncommitted docs are fine', () => {
  const dir = project();
  passAll(dir);
  fs.writeFileSync(path.join(dir, 'notes.md'), 'x\n');
  assert.equal(cli(dir).status, 0);
  fs.writeFileSync(path.join(dir, 'app.js'), 'console.log(3)\n');
  const r = cli(dir, '--json');
  assert.equal(r.status, 1);
  assert.match(JSON.parse(r.stdout).problems.join(' '), /uncommitted code changes \(app\.js\)/);
});

test('emergency path allows exactly the approved commit, and nothing after it', () => {
  const dir = project();
  const head = git(dir, 'rev-parse', 'HEAD');
  writeGates(dir, (g) => (g.emergency = { commit: head, reason: 'rotate key', approved_by: 'Owner', approved_at: '2026-01-01' }));
  const r = cli(dir);
  assert.equal(r.status, 0);
  assert.match(r.stdout, /Emergency fix approved/);
  fs.writeFileSync(path.join(dir, 'app.js'), 'console.log(4)\n');
  git(dir, 'add', 'app.js');
  git(dir, 'commit', '-qm', 'more');
  assert.equal(cli(dir).status, 1);
});

test('hook: blocks a deploy with exit 2 and an explanation on stderr', () => {
  const dir = project();
  const r = hook(dir, 'vercel --prod');
  assert.equal(r.status, 2);
  assert.match(r.stderr, /Groundcrew blocked this deploy/);
  assert.match(r.stderr, /Do not try another deploy command or edit gates.json/);
});

test('hook: stays silent for harmless commands, non-Bash tools, malformed input and non-Groundcrew folders', () => {
  const dir = project();
  assert.equal(hook(dir, 'ls -la').status, 0);
  assert.equal(spawnSync(process.execPath, [SCRIPT, '--hook'], { encoding: 'utf8', input: JSON.stringify({ tool_name: 'Write', tool_input: { file_path: 'x' }, cwd: dir }) }).status, 0);
  assert.equal(spawnSync(process.execPath, [SCRIPT, '--hook'], { encoding: 'utf8', input: '{not json' }).status, 0);
  assert.equal(hook(fs.mkdtempSync(path.join(os.tmpdir(), 'gc-x-')), 'vercel --prod').status, 0);
});

test('hook: lets a deploy through once every gate has passed', () => {
  const dir = project();
  passAll(dir);
  assert.equal(hook(dir, 'vercel --prod').status, 0);
  assert.equal(hook(dir, 'git push origin main').status, 0);
});

test('hook: blocks a push to an auto-deploy branch by default (template lists main)', () => {
  const dir = project();
  assert.equal(hook(dir, 'git push origin main').status, 2);
  assert.equal(hook(dir, 'git push').status, 2, 'bare push from main targets main');
  assert.equal(hook(dir, 'git push origin feature/x').status, 0);
  assert.equal(hook(dir, 'git push -u origin HEAD:refs/heads/production').status, 2);
});

test('hook: custom deploy_patterns from gates.json are honoured, bad patterns ignored', () => {
  const dir = project();
  writeGates(dir, (g) => (g.deploy_patterns = ['\\bmy-release-tool\\b', '(unclosed']));
  assert.equal(hook(dir, 'my-release-tool go').status, 2);
  assert.equal(hook(dir, 'echo hi').status, 0);
});

const CAUGHT = [
  'vercel', 'vercel --prod', 'npx vercel --prod', 'pnpm dlx vercel deploy', 'yarn vercel --prod', 'VERCEL_TOKEN=x vercel',
  'node_modules/.bin/vercel --prod', 'bunx wrangler deploy', 'wrangler pages deploy ./dist', 'netlify deploy --prod',
  'fly deploy', 'flyctl deploy --remote-only', 'railway up', 'git push heroku main', 'git push dokku main', 'firebase deploy --only hosting',
  'gcloud run deploy api --source .', 'aws lambda update-function-code --function-name f', 'aws s3 sync dist/ s3://bucket',
  'sam deploy --guided', 'cdk deploy', 'sst deploy --stage prod', 'terraform apply -auto-approve', 'pulumi up -y',
  'kubectl apply -f k8s/', 'kubectl rollout restart deployment/web', 'helm upgrade --install web ./chart', 'docker push ghcr.io/me/app:1',
  'docker stack deploy -c stack.yml app', 'supabase db push', 'eas submit -p ios', 'eas update --branch production', 'eas build --profile production',
  'fastlane release', 'gh workflow run deploy.yml', 'make deploy', 'make ship',
  // added in 0.2.0
  'npm run deploy', 'npm run deploy:prod', 'pnpm deploy', 'yarn release', 'bun run ship', 'npm publish',
  'bash deploy.sh', './deploy.sh', 'sh scripts/deploy-prod.sh', 'node scripts/deploy.js', 'python3 tools/release.py', 'cd web && ./deploy.sh',
  'rsync -avz dist/ deploy@example.com:/var/www/app', 'scp -r dist server:/var/www', 'rsync -a build/ web01:~/site',
  'docker compose -H ssh://root@host up -d', 'DOCKER_HOST=ssh://root@host docker compose up -d --build',
  'cap production deploy', 'ansible-playbook -i inventory deploy.yml', 'gh release create v1.0.0 --generate-notes',
  'kamal deploy', 'deployctl deploy --project=x main.ts', 'convex deploy', 'az webapp up --name site', 'git push azure main',
];
const ALLOWED = [
  'ls -la', 'npm test', 'npm run build', 'npm run dev', 'npm ci', 'cat deploy.sh', 'grep -n deploy scripts/deploy.sh', 'less release.sh',
  'vercel env ls', 'vercel dev', 'wrangler dev', 'netlify dev', 'fly logs', 'docker compose up -d', 'docker build -t app .',
  'kubectl get pods', 'terraform plan', 'git status', 'git commit -m "x"', 'git push origin feature/login', 'gh pr create --fill',
  'aws s3 ls', 'gcloud auth login', 'make test', 'make up', 'rsync -a ./a ./b', 'scp ./a ./b', 'echo deploy', 'open https://vercel.com',
];

test('deploy commands are recognised', () => {
  const dir = project();
  for (const c of CAUGHT) assert.ok(gate.isDeployCommand(c, dir, ['main', 'master', 'production']), `should catch: ${c}`);
});

test('everyday commands are not mistaken for deploys', () => {
  const dir = project();
  for (const c of ALLOWED) assert.ok(!gate.isDeployCommand(c, dir, ['main', 'master', 'production']), `should allow: ${c}`);
});

test('gh pr merge counts as a deploy only when branches auto-deploy', () => {
  const dir = project();
  assert.ok(gate.isDeployCommand('gh pr merge 12 --squash', dir, ['main']));
  assert.ok(!gate.isDeployCommand('gh pr merge 12 --squash', dir, []));
});
