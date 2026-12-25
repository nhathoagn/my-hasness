import path from 'node:path';
import { linkOrCopy, listMarkdownFiles, listSkillDirs, removeOwnedPath } from '../fs-ops.mjs';
import {
  DEFAULT_LAB_DIR,
  expandVars,
  getClaudeDir,
  loadKits,
  loadState,
  resolveKitDir,
  saveState,
} from '../registry.mjs';

function ownedSet(state, kitName) {
  const entries = state.installed.claude[kitName] || [];
  return new Set(entries.map((item) => path.resolve(item.path)));
}

// Manages only ~/.claude/skills and ~/.claude/commands; never touches installed_plugins.json or cache/.
export function syncClaude({ labDir = DEFAULT_LAB_DIR, kitFilter = null, claudeDir = getClaudeDir() } = {}) {
  const manifest = loadKits(labDir);
  const state = loadState(labDir);
  const ns = manifest.namespace || 'kit';
  const results = { target: 'claude', dir: claudeDir, linked: 0, unchanged: 0, removed: 0, warnings: [], conflicts: [] };

  const activeKitNames = new Set(manifest.kits.filter((k) => k.enabled).map((k) => k.name));

  for (const existingKit of Object.keys(state.installed.claude)) {
    if (kitFilter && existingKit !== kitFilter) continue;
    if (!activeKitNames.has(existingKit)) {
      for (const item of state.installed.claude[existingKit] || []) {
        if (removeOwnedPath(item.path)) results.removed += 1;
      }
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
      for (const item of prevEntries) {
        if (removeOwnedPath(item.path)) results.removed += 1;
      }
      delete state.installed.claude[kit.name];
      results.warnings.push(`missing kit dir: ${kit.name}`);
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

  saveState(state, labDir);
  return results;
}

export function uninstallClaude(kitName = null, { labDir = DEFAULT_LAB_DIR } = {}) {
  const state = loadState(labDir);
  let removed = 0;
  const targets = kitName ? [kitName] : Object.keys(state.installed.claude);
  for (const name of targets) {
    const entries = state.installed.claude[name] || [];
    for (const item of entries) {
      if (removeOwnedPath(item.path)) removed += 1;
    }
    delete state.installed.claude[name];
  }
  saveState(state, labDir);
  return { target: 'claude', removed };
}
