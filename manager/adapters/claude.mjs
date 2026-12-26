import path from 'node:path';
import { linkOrCopy, listMarkdownFiles, listSkillDirs, removeOwnedPath } from '../fs-ops.mjs';
import { resolveEnabledMcpSpecs, syncClaudeMcp } from '../mcp-config.mjs';
import {
  DEFAULT_LAB_DIR,
  expandVars,
  getClaudeDir,
  getClaudeJsonPath,
  loadKits,
  loadState,
  resolveKitDir,
  saveState,
} from '../registry.mjs';

function ownedSet(state, kitName) {
  const entries = state.installed.claude[kitName] || [];
  return new Set(entries.filter((item) => item.kind !== 'mcp' && item.path).map((item) => path.resolve(item.path)));
}

function collectOwnedMcpNames(stateTarget, kitFilter = null) {
  const allOwned = new Set();
  const inScope = new Set();
  for (const [kitName, entries] of Object.entries(stateTarget || {})) {
    for (const item of entries || []) {
      if (item.kind === 'mcp' && item.serverName) {
        allOwned.add(item.serverName);
        if (!kitFilter || kitName === kitFilter) inScope.add(item.serverName);
      }
    }
  }
  return { allOwned, inScope };
}

function removeFileEntries(entries) {
  let removed = 0;
  for (const item of entries || []) {
    if (item.kind !== 'mcp' && item.path && removeOwnedPath(item.path)) {
      removed += 1;
    }
  }
  return removed;
}

export function syncClaude({
  labDir = DEFAULT_LAB_DIR,
  kitFilter = null,
  claudeDir = getClaudeDir(),
  claudeJsonPath = getClaudeJsonPath(),
  cliRunner = null,
} = {}) {
  const manifest = loadKits(labDir);
  const state = loadState(labDir);
  const ns = manifest.namespace || 'kit';
  const results = { target: 'claude', dir: claudeDir, linked: 0, unchanged: 0, removed: 0, warnings: [], conflicts: [] };

  const activeKitNames = new Set(manifest.kits.filter((k) => k.enabled).map((k) => k.name));
  const { allOwned: ownedMcpNames, inScope: staleMcpNames } = collectOwnedMcpNames(
    state.installed.claude,
    kitFilter
  );

  for (const existingKit of Object.keys(state.installed.claude)) {
    if (kitFilter && existingKit !== kitFilter) continue;
    if (!activeKitNames.has(existingKit)) {
      results.removed += removeFileEntries(state.installed.claude[existingKit]);
      delete state.installed.claude[existingKit];
    }
  }

  for (const kit of manifest.kits) {
    if (!kit.enabled) continue;
    if (kitFilter && kit.name !== kitFilter) continue;

    const prevEntries = state.installed.claude[kit.name] || [];
    const prevPaths = ownedSet(state, kit.name);
    const nextEntries = [];
    const nextPaths = new Set();

    const { dir: kitDir } = resolveKitDir(kit, labDir);
    if (!kitDir) {
      results.removed += removeFileEntries(prevEntries);
      delete state.installed.claude[kit.name];
      if (!kit.mcp) results.warnings.push(`missing kit dir: ${kit.name}`);
      continue;
    }

    const claudeCfg = kit.claude || {};

    if (Array.isArray(claudeCfg.skills)) {
      for (const rel of claudeCfg.skills) {
        const skillsRoot = path.resolve(kitDir, expandVars(rel, labDir));
        for (const skill of listSkillDirs(skillsRoot, kit.includeSkills)) {
          const dest = path.join(claudeDir, 'skills', `${ns}-${skill.name}`);
          const outcome = linkOrCopy(skill.dir, dest, {
            isDir: true,
            owned: prevPaths.has(path.resolve(dest)),
          });
          if (outcome.status === 'conflict') {
            results.conflicts.push({ kit: kit.name, path: dest, reason: outcome.reason });
          } else {
            nextEntries.push({ path: outcome.path, mode: outcome.mode, kind: 'skill', target: skill.dir });
            nextPaths.add(path.resolve(outcome.path));
            if (outcome.status === 'unchanged') results.unchanged += 1;
            else results.linked += 1;
          }
        }
      }
    }

    if (Array.isArray(claudeCfg.commands)) {
      for (const rel of claudeCfg.commands) {
        const cmdRoot = path.resolve(kitDir, expandVars(rel, labDir));
        for (const file of listMarkdownFiles(cmdRoot)) {
          const dest = path.join(claudeDir, 'commands', `${ns}-${file.name}`);
          const outcome = linkOrCopy(file.path, dest, {
            isDir: false,
            owned: prevPaths.has(path.resolve(dest)),
          });
          if (outcome.status === 'conflict') {
            results.conflicts.push({ kit: kit.name, path: dest, reason: outcome.reason });
          } else {
            nextEntries.push({ path: outcome.path, mode: outcome.mode, kind: 'command', target: file.path });
            nextPaths.add(path.resolve(outcome.path));
            if (outcome.status === 'unchanged') results.unchanged += 1;
            else results.linked += 1;
          }
        }
      }
    }

    for (const oldItem of prevEntries) {
      if (oldItem.kind === 'mcp') continue;
      if (!nextPaths.has(path.resolve(oldItem.path))) {
        if (removeOwnedPath(oldItem.path)) results.removed += 1;
      }
    }

    if (nextEntries.length > 0) {
      state.installed.claude[kit.name] = nextEntries;
    } else {
      delete state.installed.claude[kit.name];
    }
  }

  const desiredMcpSpecs = resolveEnabledMcpSpecs({ labDir, target: 'claude', kitFilter });
  const mcpResult = syncClaudeMcp({
    desiredSpecs: desiredMcpSpecs,
    ownedServerNames: ownedMcpNames,
    staleServerNames: staleMcpNames,
    claudeJsonPath,
    cliRunner,
  });
  results.linked += mcpResult.linked;
  results.unchanged += mcpResult.unchanged;
  results.removed += mcpResult.removed;
  results.warnings.push(...mcpResult.warnings);
  results.conflicts.push(...mcpResult.conflicts);

  for (const synced of mcpResult.syncedEntries) {
    const existing = state.installed.claude[synced.kitName] || [];
    state.installed.claude[synced.kitName] = [
      ...existing,
      { kind: 'mcp', serverName: synced.serverName, configPath: synced.configPath },
    ];
  }

  saveState(state, labDir);
  return results;
}

export function uninstallClaude(
  kitName = null,
  { labDir = DEFAULT_LAB_DIR, claudeJsonPath = getClaudeJsonPath(), cliRunner = null } = {}
) {
  const state = loadState(labDir);
  let removed = 0;
  const targets = kitName ? [kitName] : Object.keys(state.installed.claude);
  const { allOwned: ownedMcpNames, inScope: staleMcpNames } = collectOwnedMcpNames(
    state.installed.claude,
    kitName
  );
  if (staleMcpNames.size > 0) {
    const mcpResult = syncClaudeMcp({
      desiredSpecs: [],
      ownedServerNames: ownedMcpNames,
      staleServerNames: staleMcpNames,
      claudeJsonPath,
      cliRunner,
    });
    removed += mcpResult.removed;
  }
  for (const name of targets) {
    removed += removeFileEntries(state.installed.claude[name]);
    delete state.installed.claude[name];
  }
  saveState(state, labDir);
  return { target: 'claude', removed };
}
