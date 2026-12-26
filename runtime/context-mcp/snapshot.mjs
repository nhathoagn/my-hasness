import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const TEST_FILE_RE = /\.(test|spec)\.[cm]?[jt]sx?$|(?:^|\/)__tests__\//i;
const FRONTEND_DEPS = ['react', 'next', 'vue', 'nuxt', 'svelte', '@angular/core', 'vite'];
const MAX_HANDOFF_CHARS = 8_000;
const DEFAULT_MYKIT_HOME = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

function runGit(args, cwd) {
  const res = spawnSync('git', args, { cwd, encoding: 'utf8', timeout: 5_000 });
  if (res.status !== 0 || res.error) return null;
  return (res.stdout ?? '').trimEnd();
}

function parsePorcelainPaths(output) {
  const files = [];
  for (const line of output.split(/\r?\n/)) {
    if (line.length < 4) continue;
    const raw = line.slice(3).trim();
    const file = raw.includes(' -> ') ? raw.split(' -> ').pop().trim() : raw;
    if (!file) continue;
    const unquoted = file.startsWith('"') && file.endsWith('"') ? file.slice(1, -1) : file;
    if (unquoted) files.push(unquoted.replaceAll('\\', '/'));
  }
  return [...new Set(files)];
}

export function readGitContext(cwd) {
  const startDir = path.resolve(cwd);
  const top = runGit(['rev-parse', '--show-toplevel'], startDir);
  if (!top) {
    return {
      isGit: false,
      projectRoot: startDir,
      gitDir: null,
      branch: null,
      head: null,
      clean: true,
      nonTestFiles: [],
      testFiles: [],
    };
  }

  const rawGitDir = runGit(['rev-parse', '--git-dir'], top);
  const gitDir = rawGitDir ? path.resolve(top, rawGitDir) : null;
  const branch = runGit(['rev-parse', '--abbrev-ref', 'HEAD'], top);
  const head = runGit(['rev-parse', '--short', 'HEAD'], top);
  const porcelain = runGit(['status', '--porcelain'], top) ?? '';
  const changed = parsePorcelainPaths(porcelain);
  const testFiles = [];
  const nonTestFiles = [];
  for (const file of changed) {
    if (TEST_FILE_RE.test(file)) testFiles.push(file);
    else nonTestFiles.push(file);
  }

  return {
    isGit: true,
    projectRoot: top,
    gitDir,
    branch,
    head,
    clean: changed.length === 0,
    nonTestFiles,
    testFiles,
  };
}

function readFeKitConfigText(projectRoot) {
  const configPath = path.join(projectRoot, '.fe-kit', 'config.yaml');
  if (!fs.existsSync(configPath)) return '';
  try {
    return fs.readFileSync(configPath, 'utf8');
  } catch {
    return '';
  }
}

function readBugFileBudget(feKitYaml) {
  if (!feKitYaml) return 2;
  const match = feKitYaml.match(/^\s*bug_file_budget\s*:\s*["']?([^\s"'#]+)["']?/m);
  if (!match) return 2;
  const raw = match[1].toLowerCase();
  if (raw === 'off' || raw === 'false' || raw === 'none') return null;
  const parsed = Number.parseInt(raw, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 2;
}

function listMarkdownFiles(dir) {
  if (!fs.existsSync(dir)) return [];
  try {
    return fs.readdirSync(dir)
      .filter((name) => name.endsWith('.md'))
      .sort()
      .map((name) => path.join(dir, name));
  } catch {
    return [];
  }
}

function detectProfiles(projectRoot, mykitHome, feKitYaml) {
  const indexPath = path.join(mykitHome, 'runtime', 'workflow-profiles', 'INDEX.md');
  const localProfiles = listMarkdownFiles(path.join(projectRoot, '.mykit', 'profiles'));
  const suggestedProfiles = [];

  const isLegacy =
    /^\s*legacy\s*:/m.test(feKitYaml) ||
    /\blegacy-rewrite\b/.test(feKitYaml) ||
    /^\s*source\s*:/m.test(feKitYaml);
  if (isLegacy) {
    const localMigration = localProfiles.find((file) => path.basename(file) === 'migration.md');
    const globalMigration = path.join(mykitHome, 'runtime', 'workflow-profiles', 'migration.md');
    if (localMigration) suggestedProfiles.push(localMigration);
    else if (fs.existsSync(globalMigration)) suggestedProfiles.push(globalMigration);
  }

  let isFrontend = false;
  const pkgPath = path.join(projectRoot, 'package.json');
  if (fs.existsSync(pkgPath)) {
    try {
      const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
      const deps = new Set([
        ...Object.keys(pkg.dependencies || {}),
        ...Object.keys(pkg.devDependencies || {}),
        ...Object.keys(pkg.peerDependencies || {}),
      ]);
      isFrontend = FRONTEND_DEPS.some((dep) => deps.has(dep));
    } catch {
      isFrontend = false;
    }
  }

  return {
    indexPath: fs.existsSync(indexPath) ? indexPath : null,
    localProfiles,
    suggestedProfiles,
    isFrontend,
  };
}

function readHandoff(projectRoot) {
  const handoffPath = path.join(projectRoot, 'HANDOFF.md');
  if (!fs.existsSync(handoffPath)) {
    return { exists: false, path: handoffPath, content: '', truncated: false };
  }
  try {
    const raw = fs.readFileSync(handoffPath, 'utf8');
    const truncated = raw.length > MAX_HANDOFF_CHARS;
    return {
      exists: true,
      path: handoffPath,
      content: truncated ? `${raw.slice(0, MAX_HANDOFF_CHARS)}\n...(truncated)` : raw,
      truncated,
    };
  } catch {
    return { exists: false, path: handoffPath, content: '', truncated: false };
  }
}

function readEvidenceReceipts(gitDir) {
  if (!gitDir) return { exists: false, path: null, checks: {} };
  const receiptFile = path.join(gitDir, 'evidence-guard.json');
  if (!fs.existsSync(receiptFile)) {
    return { exists: false, path: receiptFile, checks: {} };
  }
  try {
    const parsed = JSON.parse(fs.readFileSync(receiptFile, 'utf8'));
    const rawChecks = parsed && typeof parsed.checks === 'object' && parsed.checks ? parsed.checks : {};
    const checks = {};
    for (const [name, entry] of Object.entries(rawChecks)) {
      if (!entry || typeof entry !== 'object') continue;
      checks[name] = {
        status: entry.status ?? (entry.exitCode === 0 ? 'pass' : 'fail'),
        exitCode: typeof entry.exitCode === 'number' ? entry.exitCode : null,
        timestamp: entry.timestamp ?? entry.updatedAt ?? entry.ranAt ?? null,
        command: typeof entry.command === 'string' ? entry.command : null,
      };
    }
    return { exists: true, path: receiptFile, checks };
  } catch {
    return { exists: false, path: receiptFile, checks: {} };
  }
}

export function buildHarnessSnapshot({ cwd, mykitHome = process.env.MYKIT_HOME || DEFAULT_MYKIT_HOME }) {
  const git = readGitContext(cwd);
  const feKitYaml = readFeKitConfigText(git.projectRoot);
  const limit = readBugFileBudget(feKitYaml);
  const count = git.nonTestFiles.length;

  return {
    projectRoot: git.projectRoot,
    git: {
      isGit: git.isGit,
      branch: git.branch,
      head: git.head,
      clean: git.clean,
      nonTestFiles: git.nonTestFiles,
      testFiles: git.testFiles,
      fixbugBudget: {
        limit,
        count,
        withinBudget: limit === null ? true : count <= limit,
      },
    },
    profiles: detectProfiles(git.projectRoot, path.resolve(mykitHome), feKitYaml),
    handoff: readHandoff(git.projectRoot),
    evidence: readEvidenceReceipts(git.gitDir),
  };
}
