import { spawnSync } from 'node:child_process';
import {
  DEFAULT_LAB_DIR,
  expandVars,
  getClaudeJsonPath,
  isFileSafe,
  loadKits,
  readJson,
  resolveKitDir,
  writeJsonAtomic,
} from './registry.mjs';

function isPlainObject(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function usesKitDir(mcpCfg) {
  const values = [
    mcpCfg.command,
    ...(Array.isArray(mcpCfg.args) ? mcpCfg.args : []),
    ...Object.values(isPlainObject(mcpCfg.env) ? mcpCfg.env : {}),
  ];
  return values.some((val) => typeof val === 'string' && val.includes('$KIT_DIR'));
}

export function resolveKitMcpSpec(kit, kitDir, labDir = DEFAULT_LAB_DIR) {
  const mcpCfg = kit?.mcp;
  if (!isPlainObject(mcpCfg) || typeof mcpCfg.command !== 'string' || !mcpCfg.command.trim()) {
    return null;
  }
  const extra = kitDir ? { $KIT_DIR: kitDir } : {};
  const command = expandVars(mcpCfg.command, labDir, extra);
  const args = Array.isArray(mcpCfg.args)
    ? mcpCfg.args.map((arg) => expandVars(String(arg), labDir, extra))
    : [];
  const env = {};
  if (isPlainObject(mcpCfg.env)) {
    for (const [key, val] of Object.entries(mcpCfg.env)) {
      env[key] = expandVars(String(val), labDir, extra);
    }
  }
  const targets = Array.isArray(mcpCfg.targets) ? mcpCfg.targets.filter(Boolean) : ['pi'];
  return {
    kitName: kit.name,
    serverName: typeof mcpCfg.serverName === 'string' && mcpCfg.serverName.trim()
      ? mcpCfg.serverName.trim()
      : kit.name,
    command,
    args,
    env,
    description: typeof mcpCfg.description === 'string' ? mcpCfg.description : '',
    targets,
    pi: isPlainObject(mcpCfg.pi) ? mcpCfg.pi : {},
  };
}

export function resolveEnabledMcpSpecs({ labDir = DEFAULT_LAB_DIR, target = null, kitFilter = null } = {}) {
  const manifest = loadKits(labDir);
  const specs = [];
  for (const kit of manifest.kits) {
    if (!kit.enabled) continue;
    if (kitFilter && kit.name !== kitFilter) continue;
    if (!isPlainObject(kit.mcp)) continue;
    const targets = Array.isArray(kit.mcp.targets) ? kit.mcp.targets : ['pi'];
    if (target && !targets.includes(target)) continue;

    let { dir: kitDir } = resolveKitDir(kit, labDir);
    if (!kitDir && !usesKitDir(kit.mcp)) {
      const expandedCmd = expandVars(kit.mcp.command, labDir);
      if (isFileSafe(expandedCmd)) {
        kitDir = labDir;
      }
    }
    if (!kitDir) continue;

    const spec = resolveKitMcpSpec(kit, kitDir, labDir);
    if (spec) specs.push(spec);
  }
  return specs;
}

function formatAgyEntry(spec) {
  const entry = {
    command: spec.command,
    args: spec.args,
  };
  if (Object.keys(spec.env).length > 0) {
    entry.env = spec.env;
  }
  return entry;
}

function formatClaudeEntry(spec) {
  const entry = {
    type: 'stdio',
    command: spec.command,
    args: spec.args,
  };
  if (Object.keys(spec.env).length > 0) {
    entry.env = spec.env;
  }
  return entry;
}

function entriesEqual(a, b) {
  return JSON.stringify(a) === JSON.stringify(b);
}

function syncJsonMcpFile({ configPath, desiredSpecs, ownedServerNames, staleServerNames, formatEntry }) {
  const data = readJson(configPath, {});
  const servers = isPlainObject(data.mcpServers) ? { ...data.mcpServers } : {};
  const desiredNames = new Set(desiredSpecs.map((spec) => spec.serverName));
  const result = {
    linked: 0,
    unchanged: 0,
    removed: 0,
    syncedEntries: [],
    warnings: [],
    conflicts: [],
  };
  let changed = false;

  const toRemove = staleServerNames ?? ownedServerNames;
  for (const name of toRemove) {
    if (!desiredNames.has(name) && Object.prototype.hasOwnProperty.call(servers, name)) {
      delete servers[name];
      result.removed += 1;
      changed = true;
    }
  }

  for (const spec of desiredSpecs) {
    const exists = Object.prototype.hasOwnProperty.call(servers, spec.serverName);
    if (exists && !ownedServerNames.has(spec.serverName)) {
      const reason = `existing non-owned mcpServers.${spec.serverName} preserved`;
      result.warnings.push(`skipped ${spec.kitName} MCP '${spec.serverName}': ${reason}`);
      result.conflicts.push({ kit: spec.kitName, path: `${configPath}#mcpServers.${spec.serverName}`, reason });
      continue;
    }

    const nextEntry = formatEntry(spec);
    if (exists && entriesEqual(servers[spec.serverName], nextEntry)) {
      result.unchanged += 1;
    } else {
      servers[spec.serverName] = nextEntry;
      result.linked += 1;
      changed = true;
    }
    result.syncedEntries.push({
      kitName: spec.kitName,
      serverName: spec.serverName,
      configPath,
    });
  }

  if (changed) {
    writeJsonAtomic(configPath, { ...data, mcpServers: servers });
  }
  return result;
}

export function syncAgyMcpFile({ configPath, desiredSpecs, ownedServerNames, staleServerNames }) {
  return syncJsonMcpFile({
    configPath,
    desiredSpecs,
    ownedServerNames,
    staleServerNames,
    formatEntry: formatAgyEntry,
  });
}

function defaultCliRunner(args) {
  return spawnSync('claude', args, { encoding: 'utf8', timeout: 15_000 });
}

function hasClaudeCli(cliRunner) {
  if (cliRunner) return true;
  if (process.env.MYKIT_CLAUDE_JSON) return false;
  const check = spawnSync('claude', ['--version'], { encoding: 'utf8', timeout: 5_000 });
  return check.status === 0 && !check.error;
}

export function syncClaudeMcp({
  desiredSpecs,
  ownedServerNames,
  staleServerNames,
  claudeJsonPath = getClaudeJsonPath(),
  cliRunner = null,
}) {
  if (!hasClaudeCli(cliRunner)) {
    return syncJsonMcpFile({
      configPath: claudeJsonPath,
      desiredSpecs,
      ownedServerNames,
      staleServerNames,
      formatEntry: formatClaudeEntry,
    });
  }

  const run = cliRunner || defaultCliRunner;
  const data = readJson(claudeJsonPath, {});
  const existingServers = isPlainObject(data.mcpServers) ? data.mcpServers : {};
  const desiredNames = new Set(desiredSpecs.map((spec) => spec.serverName));
  const result = {
    linked: 0,
    unchanged: 0,
    removed: 0,
    syncedEntries: [],
    warnings: [],
    conflicts: [],
  };

  const toRemove = staleServerNames ?? ownedServerNames;
  for (const name of toRemove) {
    if (!desiredNames.has(name) && Object.prototype.hasOwnProperty.call(existingServers, name)) {
      const res = run(['mcp', 'remove', '-s', 'user', name]);
      if (res?.status === 0) {
        result.removed += 1;
      } else {
        const msg = (res?.stderr || res?.error?.message || `exit ${res?.status ?? 'unknown'}`).trim();
        result.warnings.push(`failed to remove Claude MCP '${name}': ${msg}`);
      }
    }
  }

  for (const spec of desiredSpecs) {
    const exists = Object.prototype.hasOwnProperty.call(existingServers, spec.serverName);
    if (exists && !ownedServerNames.has(spec.serverName)) {
      const reason = `existing non-owned mcpServers.${spec.serverName} preserved`;
      result.warnings.push(`skipped ${spec.kitName} MCP '${spec.serverName}': ${reason}`);
      result.conflicts.push({
        kit: spec.kitName,
        path: `${claudeJsonPath}#mcpServers.${spec.serverName}`,
        reason,
      });
      continue;
    }

    const nextEntry = formatClaudeEntry(spec);
    if (exists && entriesEqual(existingServers[spec.serverName], nextEntry)) {
      result.unchanged += 1;
      result.syncedEntries.push({
        kitName: spec.kitName,
        serverName: spec.serverName,
        configPath: claudeJsonPath,
      });
      continue;
    }

    if (exists) {
      run(['mcp', 'remove', '-s', 'user', spec.serverName]);
    }
    const res = run(['mcp', 'add-json', '-s', 'user', spec.serverName, JSON.stringify(nextEntry)]);
    if (res?.status === 0) {
      result.linked += 1;
      result.syncedEntries.push({
        kitName: spec.kitName,
        serverName: spec.serverName,
        configPath: claudeJsonPath,
      });
    } else {
      const msg = (res?.stderr || res?.error?.message || `exit ${res?.status ?? 'unknown'}`).trim();
      result.warnings.push(`failed to sync Claude MCP '${spec.serverName}': ${msg}`);
    }
  }

  return result;
}
