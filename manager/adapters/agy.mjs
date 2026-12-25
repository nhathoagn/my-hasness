import path from 'node:path';
import {
  linkOrCopy,
  listMarkdownFiles,
  listSkillDirs,
  pathExistsLstat,
  removeOwnedPath,
  writeOwnedFile,
} from '../fs-ops.mjs';
import {
  DEFAULT_LAB_DIR,
  expandVars,
  getAgyDir,
  isFileSafe,
  loadKits,
  loadState,
  resolveKitDir,
  saveState,
} from '../registry.mjs';

function buildWorkflowSkillMarkdown(files, kitName) {
  const slashList = files.map((file) => `/${path.basename(file.name, '.md')}`).join(', ');
  const lines = [
    '---',
    `name: ${kitName}`,
    `description: Index of shared cross-platform workflow prompts (${slashList}). Read the linked markdown file when executing a matching workflow.`,
    '---',
    '',
    '# Shared Workflows',
    '',
    'When the user asks to run one of these workflows, read the corresponding file before proceeding:',
    '',
  ];
  for (const file of files) {
    const stem = path.basename(file.name, '.md');
    lines.push(`- \`/${stem}\`: \`${file.path.replaceAll('\\', '/')}\``);
  }
  lines.push('');
  return lines.join('\n');
}

function ownedSet(state, kitName) {
  const entries = state.installed.agy[kitName] || [];
  return new Set(entries.map((item) => path.resolve(item.path)));
}

export function syncAgy({ labDir = DEFAULT_LAB_DIR, kitFilter = null, agyDir = getAgyDir() } = {}) {
  const manifest = loadKits(labDir);
  const state = loadState(labDir);
  const ns = manifest.namespace || 'kit';
  const results = { target: 'agy', dir: agyDir, linked: 0, unchanged: 0, removed: 0, warnings: [], conflicts: [] };

  const activeKitNames = new Set(manifest.kits.filter((k) => k.enabled).map((k) => k.name));

  // Remove stale entries for kits that were disabled or removed.
  for (const existingKit of Object.keys(state.installed.agy)) {
    if (kitFilter && existingKit !== kitFilter) continue;
    if (!activeKitNames.has(existingKit)) {
      for (const item of state.installed.agy[existingKit] || []) {
        if (removeOwnedPath(item.path)) results.removed += 1;
      }
      delete state.installed.agy[existingKit];
    }
  }

  for (const kit of manifest.kits) {
    if (!kit.enabled) continue;
    if (kitFilter && kit.name !== kitFilter) continue;

    const prevEntries = state.installed.agy[kit.name] || [];
    const prevPaths = ownedSet(state, kit.name);
    const nextEntries = [];
    const nextPaths = new Set();

    const { dir: kitDir } = resolveKitDir(kit, labDir);
    if (!kitDir) {
      for (const item of prevEntries) {
        if (removeOwnedPath(item.path)) results.removed += 1;
      }
      delete state.installed.agy[kit.name];
      results.warnings.push(`missing kit dir: ${kit.name}`);
      continue;
    }

    const agyCfg = kit.agy || {};
    let usedPluginDir = false;

    if (agyCfg.pluginDir) {
      const pluginRoot = path.resolve(kitDir, expandVars(agyCfg.pluginDir, labDir));
      const pluginManifest = path.join(pluginRoot, 'plugin.json');
      if (isFileSafe(pluginManifest)) {
        const nonOwnedPluginPath = path.join(agyDir, 'plugins', kit.name);
        const dest = path.join(agyDir, 'plugins', `${ns}-${kit.name}`);
        if (!prevPaths.has(path.resolve(nonOwnedPluginPath)) && pathExistsLstat(nonOwnedPluginPath)) {
          results.warnings.push(
            `skipped ${kit.name} plugin symlink: existing non-owned ${nonOwnedPluginPath} found`
          );
          usedPluginDir = true;
        } else {
          const outcome = linkOrCopy(pluginRoot, dest, {
            isDir: true,
            owned: prevPaths.has(path.resolve(dest)),
          });
          if (outcome.status === 'conflict') {
            results.conflicts.push({ kit: kit.name, path: dest, reason: outcome.reason });
          } else {
            nextEntries.push({ path: outcome.path, mode: outcome.mode, kind: 'plugin', target: pluginRoot });
            nextPaths.add(path.resolve(outcome.path));
            if (outcome.status === 'unchanged') results.unchanged += 1;
            else results.linked += 1;
          }
          usedPluginDir = true;
        }
      }
    }

    if (!usedPluginDir && Array.isArray(agyCfg.skills)) {
      for (const rel of agyCfg.skills) {
        const skillsRoot = path.resolve(kitDir, expandVars(rel, labDir));
        for (const skill of listSkillDirs(skillsRoot, kit.includeSkills)) {
          const dest = path.join(agyDir, 'skills', `${ns}-${skill.name}`);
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

    if (Array.isArray(agyCfg.workflows)) {
      const files = [];
      for (const rel of agyCfg.workflows) {
        const wfRoot = path.resolve(kitDir, expandVars(rel, labDir));
        files.push(...listMarkdownFiles(wfRoot));
      }
      if (files.length > 0) {
        const skillName = `${ns}-workflows`;
        const dest = path.join(agyDir, 'skills', skillName, 'SKILL.md');
        const content = buildWorkflowSkillMarkdown(files, skillName);
        const outcome = writeOwnedFile(dest, content, {
          owned: prevPaths.has(path.resolve(dest)),
        });
        if (outcome.status === 'conflict') {
          results.conflicts.push({ kit: kit.name, path: dest, reason: outcome.reason });
        } else {
          nextEntries.push({ path: outcome.path, mode: outcome.mode, kind: 'generated-skill' });
          nextPaths.add(path.resolve(outcome.path));
          if (outcome.status === 'unchanged') results.unchanged += 1;
          else results.linked += 1;
        }
      }
    }

    for (const oldItem of prevEntries) {
      if (!nextPaths.has(path.resolve(oldItem.path))) {
        if (removeOwnedPath(oldItem.path)) results.removed += 1;
      }
    }

    if (nextEntries.length > 0) {
      state.installed.agy[kit.name] = nextEntries;
    } else {
      delete state.installed.agy[kit.name];
    }
  }

  saveState(state, labDir);
  return results;
}

export function uninstallAgy(kitName = null, { labDir = DEFAULT_LAB_DIR } = {}) {
  const state = loadState(labDir);
  let removed = 0;
  const targets = kitName ? [kitName] : Object.keys(state.installed.agy);
  for (const name of targets) {
    const entries = state.installed.agy[name] || [];
    for (const item of entries) {
      if (removeOwnedPath(item.path)) removed += 1;
    }
    delete state.installed.agy[name];
  }
  saveState(state, labDir);
  return { target: 'agy', removed };
}
