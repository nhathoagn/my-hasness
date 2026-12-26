import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const MANAGER_DIR = path.dirname(fileURLToPath(import.meta.url));
export const DEFAULT_LAB_DIR = process.env.MYKIT_HOME
  ? path.resolve(process.env.MYKIT_HOME)
  : path.resolve(MANAGER_DIR, '..');

export function getKitsPath(labDir = DEFAULT_LAB_DIR) {
  return process.env.MYKIT_KITS_FILE
    ? path.resolve(process.env.MYKIT_KITS_FILE)
    : path.join(labDir, 'kits.json');
}

export function getStatePath(labDir = DEFAULT_LAB_DIR) {
  return process.env.MYKIT_STATE_FILE
    ? path.resolve(process.env.MYKIT_STATE_FILE)
    : path.join(labDir, 'state.json');
}

export function getAgyDir() {
  return process.env.MYKIT_AGY_DIR
    ? path.resolve(process.env.MYKIT_AGY_DIR)
    : path.join(os.homedir(), '.gemini', 'config');
}

export function getClaudeDir() {
  return process.env.MYKIT_CLAUDE_DIR
    ? path.resolve(process.env.MYKIT_CLAUDE_DIR)
    : path.join(os.homedir(), '.claude');
}

export function getClaudeJsonPath() {
  return process.env.MYKIT_CLAUDE_JSON
    ? path.resolve(process.env.MYKIT_CLAUDE_JSON)
    : path.join(os.homedir(), '.claude.json');
}

export function getManagedPluginsDir(labDir = DEFAULT_LAB_DIR) {
  return path.join(labDir, 'plugins');
}

export function expandVars(value, labDir = DEFAULT_LAB_DIR, extra = {}) {
  if (typeof value !== 'string') return '';
  const home = os.homedir();
  const pluginsRoot = process.env.PI_LAB_PLUGINS || path.join(home, 'Documents');
  let result = value
    .replaceAll('$HOME', home)
    .replaceAll('$LAB_DIR', labDir)
    .replaceAll('$PI_LAB_PLUGINS', pluginsRoot)
    .replaceAll('$NODE', process.execPath);
  for (const [key, val] of Object.entries(extra)) {
    result = result.replaceAll(key, String(val ?? ''));
  }
  return result;
}

export function readJson(filePath, fallback) {
  if (!fs.existsSync(filePath)) return fallback;
  const raw = fs.readFileSync(filePath, 'utf8').replace(/^\uFEFF/, '');
  return JSON.parse(raw);
}

export function writeJsonAtomic(filePath, data) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  const tmpPath = `${filePath}.${process.pid}.tmp`;
  fs.writeFileSync(tmpPath, `${JSON.stringify(data, null, 2)}\n`, 'utf8');
  try {
    fs.renameSync(tmpPath, filePath);
  } catch (err) {
    if (process.platform === 'win32' && err && (err.code === 'EPERM' || err.code === 'EACCES')) {
      fs.copyFileSync(tmpPath, filePath);
      fs.rmSync(tmpPath, { force: true });
      return;
    }
    throw err;
  }
}

export function loadKits(labDir = DEFAULT_LAB_DIR) {
  const data = readJson(getKitsPath(labDir), { schemaVersion: 1, namespace: 'kit', kits: [] });
  if (!Array.isArray(data.kits)) data.kits = [];
  if (!data.namespace) data.namespace = 'kit';
  if (!data.schemaVersion) data.schemaVersion = 1;
  return data;
}

export function saveKits(data, labDir = DEFAULT_LAB_DIR) {
  writeJsonAtomic(getKitsPath(labDir), data);
}

export function loadState(labDir = DEFAULT_LAB_DIR) {
  const state = readJson(getStatePath(labDir), {
    schemaVersion: 1,
    updatedAt: null,
    installed: { agy: {}, claude: {} },
  });
  if (!state.installed) state.installed = {};
  if (!state.installed.agy) state.installed.agy = {};
  if (!state.installed.claude) state.installed.claude = {};
  return state;
}

export function saveState(state, labDir = DEFAULT_LAB_DIR) {
  state.updatedAt = new Date().toISOString();
  writeJsonAtomic(getStatePath(labDir), state);
}

export function isDirSafe(targetPath) {
  try {
    return fs.statSync(targetPath).isDirectory();
  } catch {
    return false;
  }
}

export function isFileSafe(targetPath) {
  try {
    return fs.statSync(targetPath).isFile();
  } catch {
    return false;
  }
}

export function isPathInside(childPath, parentDir) {
  let child = path.resolve(childPath);
  let parent = path.resolve(parentDir);
  if (process.platform === 'win32' || process.platform === 'darwin') {
    child = child.toLowerCase();
    parent = parent.toLowerCase();
  }
  const rel = path.relative(parent, child);
  return rel !== '' && !rel.startsWith('..') && !path.isAbsolute(rel);
}

export function isMainModule(metaUrl) {
  if (!process.argv[1]) return false;
  const normalize = (p) => {
    let resolved;
    try {
      resolved = fs.realpathSync(p);
    } catch {
      resolved = path.resolve(p);
    }
    return process.platform === 'win32' ? resolved.toLowerCase() : resolved;
  };
  return normalize(fileURLToPath(metaUrl)) === normalize(process.argv[1]);
}

export function getManagedKitDir(kit, labDir = DEFAULT_LAB_DIR) {
  if (kit.repo) {
    const repoBase = path.basename(kit.repo.replace(/\/+$/, ''), '.git');
    if (repoBase && repoBase !== kit.name) {
      const repoDir = path.join(getManagedPluginsDir(labDir), repoBase);
      if (isDirSafe(repoDir)) return repoDir;
    }
  }
  return path.join(getManagedPluginsDir(labDir), kit.name);
}

// Match pi-lab resolve_plugin precedence: explicit $PI_LAB_PLUGINS/<name> -> $LAB_DIR/plugins/<name> -> fallbacks.
export function resolveKitDir(kit, labDir = DEFAULT_LAB_DIR) {
  if (kit.type === 'builtin') {
    const target = path.resolve(labDir, expandVars(kit.path || '.', labDir));
    return isDirSafe(target) ? { dir: target, source: 'builtin' } : { dir: null, source: 'missing' };
  }

  if (kit.type === 'local') {
    const target = path.resolve(expandVars(kit.path || '', labDir));
    return kit.path && isDirSafe(target)
      ? { dir: target, source: 'local' }
      : { dir: null, source: 'missing' };
  }

  const explicitPlugins = process.env.PI_LAB_PLUGINS !== undefined && process.env.PI_LAB_PLUGINS !== '';
  const pluginsRoot = process.env.PI_LAB_PLUGINS || path.join(os.homedir(), 'Documents');

  if (explicitPlugins) {
    const explicitCandidate = path.join(pluginsRoot, kit.name);
    if (isDirSafe(explicitCandidate)) return { dir: explicitCandidate, source: 'local' };
  } else {
    const defaultCandidate = path.join(pluginsRoot, kit.name);
    if (isDirSafe(defaultCandidate)) return { dir: defaultCandidate, source: 'local' };
  }

  const managedDir = getManagedKitDir(kit, labDir);
  if (isDirSafe(managedDir)) return { dir: managedDir, source: 'managed' };

  if (!explicitPlugins && Array.isArray(kit.localFallbacks)) {
    for (const rawFallback of kit.localFallbacks) {
      const candidate = path.resolve(expandVars(rawFallback, labDir));
      if (isDirSafe(candidate)) return { dir: candidate, source: 'local' };
    }
  }

  return { dir: null, source: 'missing' };
}

export function readProjectDeps(projectDir) {
  const pkgPath = path.join(projectDir, 'package.json');
  if (!isFileSafe(pkgPath)) return null;
  try {
    const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
    return new Set([
      ...Object.keys(pkg.dependencies || {}),
      ...Object.keys(pkg.devDependencies || {}),
      ...Object.keys(pkg.peerDependencies || {}),
    ]);
  } catch {
    return null;
  }
}

export function matchesDetect(kit, projectDir, cachedDeps = undefined) {
  const required = kit.detect?.packageJsonDeps;
  if (!Array.isArray(required) || required.length === 0) return false;
  const deps = cachedDeps === undefined ? readProjectDeps(projectDir) : cachedDeps;
  if (!deps) return false;
  return required.some((dep) => deps.has(dep));
}
