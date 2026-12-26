import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import readline from 'node:readline';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const SERVER_PATH = path.resolve(path.dirname(fileURLToPath(import.meta.url)), 'server.mjs');

function startClient() {
  const child = spawn(process.execPath, [SERVER_PATH], { stdio: ['pipe', 'pipe', 'pipe'] });
  const rl = readline.createInterface({ input: child.stdout });
  const pending = new Map();
  let nextId = 1;

  rl.on('line', (line) => {
    const msg = JSON.parse(line);
    const resolve = pending.get(msg.id);
    if (resolve) {
      pending.delete(msg.id);
      resolve(msg);
    }
  });

  function send(method, params) {
    const id = nextId++;
    return new Promise((resolve, reject) => {
      pending.set(id, resolve);
      child.stdin.write(`${JSON.stringify({ jsonrpc: '2.0', id, method, params })}\n`, (err) => {
        if (err) reject(err);
      });
    });
  }

  function close() {
    rl.close();
    child.stdin.end();
    child.kill();
  }

  return { send, close };
}

function makeTempGitRepo() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mykit-context-test-'));
  const git = (args) => {
    const res = spawnSync('git', args, { cwd: dir, encoding: 'utf8' });
    assert.equal(res.status, 0, res.stderr);
  };
  git(['init', '-b', 'main']);
  git(['config', 'user.email', 'test@example.com']);
  git(['config', 'user.name', 'Test User']);
  fs.writeFileSync(path.join(dir, 'app.ts'), 'export const a = 1;\n');
  fs.writeFileSync(path.join(dir, 'package.json'), JSON.stringify({ dependencies: { react: '^19.0.0' } }));
  fs.mkdirSync(path.join(dir, '.fe-kit'), { recursive: true });
  fs.writeFileSync(path.join(dir, '.fe-kit', 'config.yaml'), 'presets:\n  - legacy-rewrite\nbug_file_budget: 2\n');
  git(['add', '.']);
  git(['commit', '-m', 'init']);

  // 1 non-test modified, 1 test untracked -> within default fixbug budget of 2
  fs.writeFileSync(path.join(dir, 'app.ts'), 'export const a = 2;\n');
  fs.writeFileSync(path.join(dir, 'app.test.ts'), 'import "./app";\n');

  // Mock evidence-guard receipt in .git/evidence-guard.json
  fs.writeFileSync(
    path.join(dir, '.git', 'evidence-guard.json'),
    JSON.stringify({
      version: 1,
      checks: {
        typecheck: { status: 'pass', exitCode: 0, command: 'tsc --noEmit', timestamp: '2026-12-26T00:00:00Z' },
      },
    })
  );

  return dir;
}

test('mykit-context MCP exposes exactly 2 tools and round-trips snapshot + handoff', async () => {
  const repo = makeTempGitRepo();
  const client = startClient();

  try {
    const init = await client.send('initialize', { protocolVersion: '2024-11-05', capabilities: {}, clientInfo: { name: 'test', version: '1.0' } });
    assert.equal(init.result.serverInfo.name, 'mykit-context');

    const list = await client.send('tools/list', {});
    assert.deepEqual(list.result.tools.map((t) => t.name), ['harness_snapshot', 'harness_handoff']);

    const snap1Res = await client.send('tools/call', { name: 'harness_snapshot', arguments: { cwd: repo } });
    assert.equal(snap1Res.result.isError, false);
    const snap1 = JSON.parse(snap1Res.result.content[0].text);
    assert.equal(snap1.git.branch, 'main');
    assert.equal(snap1.git.clean, false);
    assert.deepEqual(snap1.git.nonTestFiles, ['app.ts']);
    assert.deepEqual(snap1.git.testFiles, ['app.test.ts']);
    assert.equal(snap1.git.fixbugBudget.limit, 2);
    assert.equal(snap1.git.fixbugBudget.count, 1);
    assert.equal(snap1.git.fixbugBudget.withinBudget, true);
    assert.equal(snap1.profiles.isFrontend, true);
    assert.equal(snap1.handoff.exists, false);
    assert.equal(snap1.evidence.exists, true);
    assert.equal(snap1.evidence.checks.typecheck.exitCode, 0);

    const handoffRes = await client.send('tools/call', {
      name: 'harness_handoff',
      arguments: {
        cwd: repo,
        fromAgent: 'agy',
        summary: 'Updated app.ts and verified typecheck.',
        decisions: ['Keep budget at 2'],
        openRisks: ['E2E not run yet'],
        nextStep: 'Run review in pilab',
      },
    });
    assert.equal(handoffRes.result.isError, false);
    const written = JSON.parse(handoffRes.result.content[0].text);
    assert.equal(path.basename(written.path), 'HANDOFF.md');

    const snap2Res = await client.send('tools/call', { name: 'harness_snapshot', arguments: { cwd: repo } });
    const snap2 = JSON.parse(snap2Res.result.content[0].text);
    assert.equal(snap2.handoff.exists, true);
    assert.match(snap2.handoff.content, /Updated app\.ts and verified typecheck\./);
    assert.match(snap2.handoff.content, /Run review in pilab/);
  } finally {
    client.close();
    fs.rmSync(repo, { recursive: true, force: true });
  }
});
