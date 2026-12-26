import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { syncAgy, uninstallAgy } from './adapters/agy.mjs';
import { syncClaude, uninstallClaude } from './adapters/claude.mjs';
import { runDoctor } from './doctor.mjs';
import {
  checkRemoteAheadBehind,
  cloneKit,
  getChangedFilesBetween,
  getGitInfo,
  pullKitSafe,
} from './git-ops.mjs';
import {
  DEFAULT_LAB_DIR,
  getAgyDir,
  getClaudeDir,
  getManagedKitDir,
  getManagedPluginsDir,
  isMainModule,
  isPathInside,
  loadKits,
  loadState,
  resolveKitDir,
  saveKits,
} from './registry.mjs';
import { runInteractiveMenu } from './ui.mjs';

function isGitUrl(value) {
  return /^(https?:\/\/|git@|ssh:\/\/|git:\/\/)/i.test(value);
}

function inferKitName(source) {
  const cleaned = source.replace(/\/+$/, '');
  return path.basename(cleaned, '.git');
}

function getKitRows(labDir = DEFAULT_LAB_DIR, { checkRemote = false } = {}) {
  const manifest = loadKits(labDir);
  const state = loadState(labDir);

  return manifest.kits.map((kit) => {
    const { dir, source } = resolveKitDir(kit, labDir);
    let status = kit.enabled ? source : 'disabled';
    let branch = null;
    let commit = null;
    let behind = null;

    if (dir && source !== 'builtin') {
      const git = getGitInfo(dir);
      if (git.isGit) {
        branch = git.branch;
        commit = git.commit;
        if (git.dirty) {
          status = `${source} (dirty)`;
        }
        if (checkRemote && kit.enabled) {
          const remote = checkRemoteAheadBehind(dir);
          if (remote.ok) {
            behind = remote.behind;
            if (behind > 0) status = `behind ${behind}`;
          }
        }
      }
    }

    const targets = [];
    if (kit.enabled && (state.installed.agy?.[kit.name] || []).length > 0) targets.push('agy');
    if (kit.enabled && (state.installed.claude?.[kit.name] || []).length > 0) targets.push('claude');
    if (kit.enabled && dir) targets.push('pi');

    return {
      name: kit.name,
      enabled: Boolean(kit.enabled),
      source,
      dir,
      branch,
      commit,
      behind,
      status,
      targets,
    };
  });
}

function printList(labDir, { check = false } = {}) {
  const rows = getKitRows(labDir, { checkRemote: check });
  console.log(`${'NAME'.padEnd(22)} ${'STATE'.padEnd(10)} ${'SOURCE/STATUS'.padEnd(20)} ${'GIT'.padEnd(18)} TARGETS`);
  for (const row of rows) {
    const stateLabel = row.enabled ? 'enabled' : 'disabled';
    const gitLabel = row.branch ? `${row.branch}@${row.commit || '?'}` : '-';
    const targetsLabel = row.targets.length > 0 ? row.targets.join(',') : '-';
    console.log(
      `${row.name.padEnd(22)} ${stateLabel.padEnd(10)} ${row.status.padEnd(20)} ${gitLabel.padEnd(18)} ${targetsLabel}`
    );
  }
}

function printSyncResult(res) {
  console.log(
    `[${res.target}] dir=${res.dir} linked=${res.linked} unchanged=${res.unchanged} removed=${res.removed}`
  );
  for (const warning of res.warnings) {
    console.warn(`  WARN: ${warning}`);
  }
  for (const conflict of res.conflicts) {
    console.warn(`  CONFLICT (${conflict.kit}): ${conflict.path} (${conflict.reason})`);
  }
}

function detectTargets(labDir) {
  const state = loadState(labDir);
  const agyDir = getAgyDir();
  const claudeDir = getClaudeDir();
  const agy =
    Object.keys(state.installed.agy || {}).length > 0 || fs.existsSync(agyDir);
  const claude =
    Object.keys(state.installed.claude || {}).length > 0 || fs.existsSync(claudeDir);
  return { agy, claude, pi: true };
}

function runSync(labDir, { agy, claude, pi, kitFilter = null }) {
  if (agy) {
    printSyncResult(syncAgy({ labDir, kitFilter }));
  }
  if (claude) {
    printSyncResult(syncClaude({ labDir, kitFilter }));
  }
  if (pi) {
    console.log('[pi] dynamic resolver reads kits.json at pilab launch (no extra sync files needed)');
  }
}

const SELF_ALIASES = new Set(['self', '--self', 'my-hasness', 'my-harness']);

export function isSelfTarget(name) {
  return typeof name === 'string' && SELF_ALIASES.has(name.toLowerCase());
}

function runSelfCli(labDir, cliArgs) {
  const res = spawnSync(process.execPath, [path.join(labDir, 'manager', 'cli.mjs'), ...cliArgs], {
    cwd: labDir,
    stdio: 'inherit',
    windowsHide: true,
    env: { ...process.env, MYKIT_HOME: labDir },
  });
  if (res.error) {
    console.error(`[error] re-exec failed: ${res.error.message}`);
    process.exitCode = 1;
    return;
  }
  if (typeof res.status === 'number' && res.status !== 0) {
    process.exitCode = res.status;
  }
}

function maybeInstallRuntimeDeps(labDir, changedFiles) {
  const needsInstall = changedFiles.some(
    (f) => f === 'runtime/package.json' || f === 'runtime/package-lock.json'
  );
  if (!needsInstall) return;
  const runtimeDir = path.join(labDir, 'runtime');
  if (!fs.existsSync(path.join(runtimeDir, 'package.json'))) return;

  const npmCmd = process.platform === 'win32' ? 'npm.cmd' : 'npm';
  console.log('[deps] runtime dependencies changed; running npm ci --ignore-scripts');
  const res = spawnSync(npmCmd, ['ci', '--ignore-scripts'], {
    cwd: runtimeDir,
    stdio: 'inherit',
    windowsHide: true,
    shell: process.platform === 'win32',
  });
  if (res.error || res.status !== 0) {
    console.error(`[error] npm ci failed: ${res.error?.message || `exit ${res.status}`}`);
    process.exitCode = 1;
  }
}

function pullSelf(labDir, { skipDeps = false } = {}) {
  const res = pullKitSafe(labDir);
  if (res.status === 'skipped-dirty') {
    console.warn(`[skip-dirty] my-hasness (${labDir}) has local changes; not pulling.`);
  } else if (res.status === 'updated') {
    console.log(`[updated] my-hasness: ${res.before} -> ${res.after}`);
    if (!skipDeps) {
      const changedFiles = getChangedFilesBetween(labDir, res.before, res.after);
      maybeInstallRuntimeDeps(labDir, changedFiles);
    }
  } else if (res.status === 'up-to-date') {
    console.log(`[up-to-date] my-hasness (${res.commit || 'ok'})`);
  } else if (res.status === 'not-git') {
    console.log(`[skip] my-hasness (${labDir} is not a git repo)`);
  } else {
    console.error(`[error] my-hasness: ${res.error}`);
    process.exitCode = 1;
  }
  return res;
}

export function runSelfUpdate(
  labDir = DEFAULT_LAB_DIR,
  { skipDeps = false, withKits = false, skipSync = false } = {}
) {
  const res = pullSelf(labDir, { skipDeps });
  if (withKits) {
    if (res.status === 'updated') {
      runSelfCli(labDir, ['update', '--all', '--no-self', ...(skipDeps ? ['--skip-deps'] : [])]);
    } else {
      runUpdate(labDir, null, { includeSelf: false, skipDeps });
    }
    return res;
  }
  if (!skipSync) {
    if (res.status === 'updated') {
      runSelfCli(labDir, ['sync']);
    } else {
      const active = detectTargets(labDir);
      if (active.agy || active.claude) {
        runSync(labDir, active);
      }
    }
  }
  return res;
}

function runUpdate(labDir, kitName = null, { includeSelf = true, skipDeps = false } = {}) {
  if (isSelfTarget(kitName)) {
    return runSelfUpdate(labDir, { skipDeps });
  }
  if (!kitName && includeSelf) {
    const selfRes = pullSelf(labDir, { skipDeps });
    if (selfRes.status === 'updated') {
      runSelfCli(labDir, ['update', '--all', '--no-self', ...(skipDeps ? ['--skip-deps'] : [])]);
      return selfRes;
    }
  }

  const manifest = loadKits(labDir);
  const targets = kitName
    ? manifest.kits.filter((k) => k.name === kitName)
    : manifest.kits.filter((k) => k.enabled && k.type === 'git');

  if (kitName && targets.length === 0) {
    console.error(`Unknown kit: ${kitName}`);
    process.exitCode = 1;
    return;
  }

  for (const kit of targets) {
    if (kit.type === 'builtin') {
      console.log(`[skip] ${kit.name} (builtin)`);
      continue;
    }
    const { dir, source } = resolveKitDir(kit, labDir);
    if (!dir) {
      if (kit.type === 'git' && kit.repo) {
        const destDir = path.join(getManagedPluginsDir(labDir), kit.name);
        console.log(`[clone] ${kit.name} -> ${destDir}`);
        const res = cloneKit(kit.repo, destDir);
        if (!res.ok) {
          console.error(`  FAIL: ${res.error}`);
          process.exitCode = 1;
        }
      } else {
        console.warn(`[missing] ${kit.name}`);
      }
      continue;
    }

    const res = pullKitSafe(dir);
    if (res.status === 'skipped-dirty') {
      console.warn(`[skip-dirty] ${kit.name} (${source}: ${dir}) has local changes; not pulling.`);
    } else if (res.status === 'updated') {
      console.log(`[updated] ${kit.name}: ${res.before} -> ${res.after}`);
    } else if (res.status === 'up-to-date') {
      console.log(`[up-to-date] ${kit.name} (${res.commit || 'ok'})`);
    } else if (res.status === 'not-git') {
      console.log(`[skip] ${kit.name} (${dir} is not a git repo)`);
    } else {
      console.error(`[error] ${kit.name}: ${res.error}`);
      process.exitCode = 1;
    }
  }

  const active = detectTargets(labDir);
  if (active.agy || active.claude) {
    runSync(labDir, { ...active, kitFilter: kitName });
  }
}

function setKitEnabled(labDir, kitName, enabled) {
  const manifest = loadKits(labDir);
  const kit = manifest.kits.find((k) => k.name === kitName);
  if (!kit) {
    console.error(`Unknown kit: ${kitName}`);
    process.exitCode = 1;
    return;
  }
  kit.enabled = enabled;
  saveKits(manifest, labDir);
  console.log(`${enabled ? 'Enabled' : 'Disabled'} ${kitName}`);
  const active = detectTargets(labDir);
  runSync(labDir, { ...active, kitFilter: kitName });
}

function runAdd(labDir, source, customName = null) {
  const manifest = loadKits(labDir);
  const name = customName || inferKitName(source);
  if (!name) {
    console.error('Could not infer kit name; pass --name <name>.');
    process.exitCode = 1;
    return;
  }
  if (manifest.kits.some((k) => k.name === name)) {
    console.error(`Kit already exists: ${name}`);
    process.exitCode = 1;
    return;
  }

  let entry;
  if (isGitUrl(source)) {
    const destDir = path.join(getManagedPluginsDir(labDir), name);
    if (!fs.existsSync(destDir)) {
      console.log(`[clone] ${source} -> ${destDir}`);
      const res = cloneKit(source, destDir);
      if (!res.ok) {
        console.error(`Clone failed: ${res.error}`);
        process.exitCode = 1;
        return;
      }
    }
    entry = {
      name,
      type: 'git',
      enabled: true,
      repo: source,
      pi: { autoSkills: ['skills'] },
      agy: { pluginDir: '.', skills: ['skills'] },
      claude: { skills: ['skills'] },
    };
  } else {
    const absPath = path.resolve(source);
    if (!fs.existsSync(absPath)) {
      console.error(`Local path does not exist: ${absPath}`);
      process.exitCode = 1;
      return;
    }
    entry = {
      name,
      type: 'local',
      enabled: true,
      path: absPath,
      pi: { autoSkills: ['skills'] },
      agy: { pluginDir: '.', skills: ['skills'] },
      claude: { skills: ['skills'] },
    };
  }

  manifest.kits.push(entry);
  saveKits(manifest, labDir);
  console.log(`Added kit: ${name}`);
  const active = detectTargets(labDir);
  runSync(labDir, { ...active, kitFilter: name });
}

function runUninstall(labDir, kitName, purge = false) {
  const manifest = loadKits(labDir);
  const idx = manifest.kits.findIndex((k) => k.name === kitName);
  const kit = idx >= 0 ? manifest.kits[idx] : null;

  const agyRes = uninstallAgy(kitName, { labDir });
  const claudeRes = uninstallClaude(kitName, { labDir });
  console.log(`Removed links for ${kitName}: agy=${agyRes.removed}, claude=${claudeRes.removed}`);

  if (idx >= 0) {
    manifest.kits.splice(idx, 1);
    saveKits(manifest, labDir);
    console.log(`Removed ${kitName} from kits.json`);
  } else {
    console.warn(`Kit ${kitName} was not in kits.json (cleaned state entries only).`);
  }

  if (purge && kit && kit.type === 'git') {
    const managedRoot = getManagedPluginsDir(labDir);
    const managedDir = getManagedKitDir(kit, labDir);
    if (isPathInside(managedDir, managedRoot) && fs.existsSync(managedDir)) {
      fs.rmSync(managedDir, { recursive: true, force: true });
      console.log(`Purged managed directory: ${managedDir}`);
    } else if (fs.existsSync(managedDir)) {
      console.warn(`Refused to purge path outside ${managedRoot}: ${managedDir}`);
    }
  }
}

function printDoctor(labDir, { strictMissing = false } = {}) {
  const report = runDoctor({ labDir, strictMissing });
  for (const line of report.info) console.log(`  INFO: ${line}`);
  for (const line of report.warnings) console.warn(`  WARN: ${line}`);
  for (const line of report.errors) console.error(`  ERROR: ${line}`);
  if (report.ok) {
    console.log('PASS: mykit doctor');
  } else {
    console.error('FAIL: mykit doctor');
    process.exitCode = 1;
  }
}

function printHelp() {
  console.log(`Usage: mykit [command] [options]

Commands:
  (no args)                      Open interactive menu
  list [--check]                 List kits, status, and active targets (--check fetches remote)
  self-update [--with-kits] [--skip-deps] Safely pull my-hasness repo and re-sync targets
  update [name | --all] [--no-self] Safely pull my-hasness + git kits (skips dirty repos) and re-sync
  enable <name>                  Enable kit and sync targets
  disable <name>                 Disable kit and remove links from AGY/Claude
  add <git-url|path> [--name n]  Add a new kit to kits.json and sync
  uninstall <name> [--purge]     Unlink from AGY/Claude, remove from kits.json (--purge deletes managed clone only)
  sync [--all|--agy|--claude|--pi] Sync enabled kits to targets
  doctor [--strict]              Validate registry, state symlinks, duplicate skills, and Pi resolver`);
}

async function main() {
  const args = process.argv.slice(2);
  const labDir = DEFAULT_LAB_DIR;
  const cmd = args[0];

  if (!cmd) {
    await runInteractiveMenu({
      getList: () => getKitRows(labDir),
      list: (opts) => printList(labDir, opts),
      selfUpdate: () => runSelfUpdate(labDir),
      update: (name) => runUpdate(labDir, name),
      setEnabled: (name, enabled) => setKitEnabled(labDir, name, enabled),
      add: (src, name) => runAdd(labDir, src, name),
      uninstall: (name, purge) => runUninstall(labDir, name, purge),
      sync: (opts) => runSync(labDir, opts),
      doctor: (opts) => printDoctor(labDir, opts),
    });
    return;
  }

  switch (cmd) {
    case '-h':
    case '--help':
    case 'help':
      printHelp();
      break;
    case 'list':
      printList(labDir, { check: args.includes('--check') });
      break;
    case 'self-update':
      runSelfUpdate(labDir, {
        skipDeps: args.includes('--skip-deps'),
        withKits: args.includes('--with-kits'),
        skipSync: args.includes('--no-sync'),
      });
      break;
    case 'update': {
      const rest = args.slice(1);
      const flags = new Set(rest.filter((a) => a.startsWith('--')));
      const positional = rest.find((a) => !a.startsWith('--')) || null;
      const target = flags.has('--self') ? 'self' : positional;
      runUpdate(labDir, target, {
        includeSelf: !flags.has('--no-self'),
        skipDeps: flags.has('--skip-deps'),
      });
      break;
    }
    case 'enable':
      if (!args[1]) {
        console.error('Usage: mykit enable <name>');
        process.exit(2);
      }
      setKitEnabled(labDir, args[1], true);
      break;
    case 'disable':
      if (!args[1]) {
        console.error('Usage: mykit disable <name>');
        process.exit(2);
      }
      setKitEnabled(labDir, args[1], false);
      break;
    case 'add': {
      const src = args[1];
      if (!src) {
        console.error('Usage: mykit add <git-url|local-path> [--name <name>]');
        process.exit(2);
      }
      const nameIdx = args.indexOf('--name');
      const customName = nameIdx >= 0 ? args[nameIdx + 1] : null;
      runAdd(labDir, src, customName);
      break;
    }
    case 'uninstall': {
      const name = args[1];
      if (!name) {
        console.error('Usage: mykit uninstall <name> [--purge]');
        process.exit(2);
      }
      runUninstall(labDir, name, args.includes('--purge'));
      break;
    }
    case 'sync': {
      const flags = new Set(args.slice(1));
      const explicit = flags.has('--all') || flags.has('--agy') || flags.has('--claude') || flags.has('--pi');
      const targets = explicit
        ? {
            agy: flags.has('--all') || flags.has('--agy'),
            claude: flags.has('--all') || flags.has('--claude'),
            pi: flags.has('--all') || flags.has('--pi'),
          }
        : detectTargets(labDir);
      runSync(labDir, targets);
      break;
    }
    case 'doctor':
      printDoctor(labDir, {
        strictMissing: args.includes('--strict'),
      });
      break;
    default:
      console.error(`Unknown command: ${cmd}`);
      printHelp();
      process.exit(2);
  }
}

if (isMainModule(import.meta.url)) {
  main().catch((err) => {
    console.error(err?.stack || err?.message || String(err));
    process.exit(1);
  });
}
