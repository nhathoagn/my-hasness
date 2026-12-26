import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { syncAgy, uninstallAgy } from './adapters/agy.mjs';
import { syncClaude, uninstallClaude } from './adapters/claude.mjs';
import { resolveEnabledMcpSpecs, syncClaudeMcp } from './mcp-config.mjs';

function makeTempFixture() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'mykit-mcp-test-'));
  const labDir = path.join(root, 'lab');
  const agyDir = path.join(root, 'agy');
  const claudeDir = path.join(root, 'claude');
  const claudeJsonPath = path.join(root, 'claude.json');
  const kitScript = path.join(labDir, 'runtime', 'context-mcp', 'server.mjs');
  const redmineScript = path.join(labDir, 'plugins', 'redmine-mcp', 'mcp', 'server.mjs');
  const figmaScript = path.join(labDir, 'plugins', 'figma-assistant', 'mcp', 'server.mjs');

  fs.mkdirSync(path.dirname(kitScript), { recursive: true });
  fs.mkdirSync(path.dirname(redmineScript), { recursive: true });
  fs.mkdirSync(path.dirname(figmaScript), { recursive: true });
  fs.mkdirSync(agyDir, { recursive: true });
  fs.mkdirSync(claudeDir, { recursive: true });
  fs.writeFileSync(kitScript, '', 'utf8');
  fs.writeFileSync(redmineScript, '', 'utf8');
  fs.writeFileSync(figmaScript, '', 'utf8');

  const kits = {
    schemaVersion: 1,
    namespace: 'kit',
    kits: [
      {
        name: 'mykit-context',
        type: 'builtin',
        kind: 'mcp',
        enabled: true,
        path: './runtime/context-mcp',
        mcp: {
          serverName: 'mykit-context',
          command: '$NODE',
          args: ['$KIT_DIR/server.mjs'],
          env: { MYKIT_HOME: '$LAB_DIR' },
          targets: ['agy', 'claude', 'pi'],
          pi: { exposure: 'hidden', deferredTools: ['harness_snapshot', 'harness_handoff'] },
        },
      },
      {
        name: 'redmine-mcp',
        type: 'local',
        kind: 'mcp',
        enabled: true,
        path: path.join(labDir, 'plugins', 'redmine-mcp'),
        mcp: {
          serverName: 'redmine-mcp',
          command: '$NODE',
          args: ['$KIT_DIR/mcp/server.mjs'],
          targets: ['agy', 'pi'],
        },
      },
      {
        name: 'figma-assistant',
        type: 'local',
        kind: 'mcp',
        enabled: true,
        path: path.join(labDir, 'plugins', 'figma-assistant'),
        mcp: {
          serverName: 'figma-assistant',
          command: '$NODE',
          args: ['$KIT_DIR/mcp/server.mjs'],
          targets: ['agy', 'pi'],
        },
      },
    ],
  };
  fs.writeFileSync(path.join(labDir, 'kits.json'), JSON.stringify(kits, null, 2), 'utf8');

  return { root, labDir, agyDir, claudeDir, claudeJsonPath, kits };
}

function withEnv(overrides, fn) {
  const prev = {};
  for (const [k, v] of Object.entries(overrides)) {
    prev[k] = process.env[k];
    if (v === undefined) delete process.env[k];
    else process.env[k] = v;
  }
  try {
    return fn();
  } finally {
    for (const [k, v] of Object.entries(prev)) {
      if (v === undefined) delete process.env[k];
      else process.env[k] = v;
    }
  }
}

test('resolveEnabledMcpSpecs filters by target and expands $NODE / $KIT_DIR / $LAB_DIR', () => {
  const fx = makeTempFixture();
  try {
    withEnv({ MYKIT_KITS_FILE: path.join(fx.labDir, 'kits.json') }, () => {
      const agy = resolveEnabledMcpSpecs({ labDir: fx.labDir, target: 'agy' });
      const claude = resolveEnabledMcpSpecs({ labDir: fx.labDir, target: 'claude' });
      const pi = resolveEnabledMcpSpecs({ labDir: fx.labDir, target: 'pi' });

      assert.deepEqual(agy.map((s) => s.serverName), ['mykit-context', 'redmine-mcp', 'figma-assistant']);
      assert.deepEqual(claude.map((s) => s.serverName), ['mykit-context']);
      assert.deepEqual(pi.map((s) => s.serverName), ['mykit-context', 'redmine-mcp', 'figma-assistant']);

      const ctx = agy.find((s) => s.serverName === 'mykit-context');
      assert.equal(ctx.command, process.execPath);
      assert.equal(ctx.args[0], path.join(fx.labDir, 'runtime', 'context-mcp', 'server.mjs'));
      assert.equal(ctx.env.MYKIT_HOME, fx.labDir);
    });
  } finally {
    fs.rmSync(fx.root, { recursive: true, force: true });
  }
});

test('syncAgy adds owned MCP entries, preserves manual non-owned entry, and uninstallAgy removes only owned', () => {
  const fx = makeTempFixture();
  const mcpPath = path.join(fx.agyDir, 'mcp_config.json');
  const manualFigma = { command: '/manual/node', args: ['/manual/figma.mjs'] };
  fs.writeFileSync(mcpPath, JSON.stringify({ mcpServers: { 'figma-assistant': manualFigma } }, null, 2));

  try {
    withEnv(
      {
        MYKIT_KITS_FILE: path.join(fx.labDir, 'kits.json'),
        MYKIT_STATE_FILE: path.join(fx.labDir, 'state.json'),
      },
      () => {
        const res = syncAgy({ labDir: fx.labDir, agyDir: fx.agyDir });
        assert.equal(res.linked, 2);
        assert.equal(res.conflicts.length, 1);
        assert.match(res.warnings[0], /figma-assistant/);

        const afterSync = JSON.parse(fs.readFileSync(mcpPath, 'utf8'));
        assert.deepEqual(afterSync.mcpServers['figma-assistant'], manualFigma);
        assert.ok(afterSync.mcpServers['mykit-context']);
        assert.ok(afterSync.mcpServers['redmine-mcp']);

        const res2 = syncAgy({ labDir: fx.labDir, agyDir: fx.agyDir });
        assert.equal(res2.linked, 0);
        assert.equal(res2.unchanged, 2);

        const singleDisable = syncAgy({ labDir: fx.labDir, agyDir: fx.agyDir, kitFilter: 'redmine-mcp' });
        assert.equal(singleDisable.removed, 0);

        fx.kits.kits.find((k) => k.name === 'redmine-mcp').enabled = false;
        fs.writeFileSync(path.join(fx.labDir, 'kits.json'), JSON.stringify(fx.kits, null, 2));
        syncAgy({ labDir: fx.labDir, agyDir: fx.agyDir, kitFilter: 'redmine-mcp' });
        const afterDisable = JSON.parse(fs.readFileSync(mcpPath, 'utf8'));
        assert.equal(afterDisable.mcpServers['redmine-mcp'], undefined);
        assert.ok(afterDisable.mcpServers['mykit-context']);
        assert.deepEqual(afterDisable.mcpServers['figma-assistant'], manualFigma);

        uninstallAgy(null, { labDir: fx.labDir, agyDir: fx.agyDir });
        const afterUninstall = JSON.parse(fs.readFileSync(mcpPath, 'utf8'));
        assert.deepEqual(afterUninstall.mcpServers, { 'figma-assistant': manualFigma });
      }
    );
  } finally {
    fs.rmSync(fx.root, { recursive: true, force: true });
  }
});

test('syncClaude preserves sibling keys in claude.json and cleans up owned entries on uninstall', () => {
  const fx = makeTempFixture();
  fs.writeFileSync(
    fx.claudeJsonPath,
    JSON.stringify({
      numStartups: 42,
      projects: { '/tmp/demo': { allowedTools: [] } },
      mcpServers: { 'user-custom': { type: 'stdio', command: 'echo', args: ['hi'] } },
    }, null, 2)
  );

  try {
    withEnv(
      {
        MYKIT_KITS_FILE: path.join(fx.labDir, 'kits.json'),
        MYKIT_STATE_FILE: path.join(fx.labDir, 'state.json'),
        MYKIT_CLAUDE_JSON: fx.claudeJsonPath,
      },
      () => {
        const res = syncClaude({
          labDir: fx.labDir,
          claudeDir: fx.claudeDir,
          claudeJsonPath: fx.claudeJsonPath,
        });
        assert.equal(res.linked, 1);

        const after = JSON.parse(fs.readFileSync(fx.claudeJsonPath, 'utf8'));
        assert.equal(after.numStartups, 42);
        assert.deepEqual(after.projects, { '/tmp/demo': { allowedTools: [] } });
        assert.deepEqual(after.mcpServers['user-custom'], { type: 'stdio', command: 'echo', args: ['hi'] });
        assert.equal(after.mcpServers['mykit-context'].type, 'stdio');
        assert.equal(after.mcpServers['redmine-mcp'], undefined);

        uninstallClaude(null, { labDir: fx.labDir, claudeJsonPath: fx.claudeJsonPath });
        const cleaned = JSON.parse(fs.readFileSync(fx.claudeJsonPath, 'utf8'));
        assert.equal(cleaned.mcpServers['mykit-context'], undefined);
        assert.ok(cleaned.mcpServers['user-custom']);
        assert.equal(cleaned.numStartups, 42);
      }
    );
  } finally {
    fs.rmSync(fx.root, { recursive: true, force: true });
  }
});

test('syncClaudeMcp invokes claude CLI add-json and remove when cliRunner is provided', () => {
  const fx = makeTempFixture();
  fs.writeFileSync(fx.claudeJsonPath, JSON.stringify({ mcpServers: { existing: { type: 'stdio', command: 'x' } } }));
  const calls = [];
  const cliRunner = (args) => {
    calls.push(args);
    return { status: 0, stdout: '', stderr: '' };
  };

  try {
    const res = syncClaudeMcp({
      desiredSpecs: [
        { kitName: 'mykit-context', serverName: 'mykit-context', command: '/bin/node', args: ['/s.mjs'], env: {} },
        { kitName: 'existing', serverName: 'existing', command: '/bin/node', args: ['/e.mjs'], env: {} },
      ],
      ownedServerNames: new Set(['old-owned']),
      staleServerNames: new Set(['old-owned']),
      claudeJsonPath: fx.claudeJsonPath,
      cliRunner,
    });
    assert.equal(res.linked, 1);
    assert.equal(res.conflicts.length, 1);
    assert.deepEqual(calls[0].slice(0, 4), ['mcp', 'add-json', '-s', 'user']);
    assert.equal(calls[0][4], 'mykit-context');
  } finally {
    fs.rmSync(fx.root, { recursive: true, force: true });
  }
});
