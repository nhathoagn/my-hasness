import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { syncAgy } from './manager/adapters/agy.mjs';
import { syncClaude } from './manager/adapters/claude.mjs';
import { runDoctor } from './manager/doctor.mjs';
import { cloneKit, pullKitSafe } from './manager/git-ops.mjs';
import {
  DEFAULT_LAB_DIR,
  getAgyDir,
  getClaudeDir,
  getManagedKitDir,
  getManagedPluginsDir,
  loadKits,
  resolveKitDir,
} from './manager/registry.mjs';

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const LAB_DIR = process.env.MYKIT_HOME ? path.resolve(process.env.MYKIT_HOME) : SCRIPT_DIR;
const BIN_DIR = path.join(os.homedir(), '.local', 'bin');

function hasCommand(cmd) {
  if (process.platform === 'win32') {
    const res = spawnSync('where.exe', [cmd], { stdio: 'ignore', windowsHide: true });
    return !res.error && res.status === 0;
  }
  const res = spawnSync(cmd, ['--version'], { stdio: 'ignore', windowsHide: true });
  return !res.error && res.status === 0;
}

function runCmd(cmd, args, cwd) {
  const needsShell = process.platform === 'win32' && /\.(cmd|bat)$/i.test(cmd);
  const res = spawnSync(cmd, args, {
    cwd,
    stdio: 'inherit',
    windowsHide: true,
    shell: needsShell,
  });
  if (res.error) throw res.error;
  if (res.status !== 0) {
    throw new Error(`Command failed (${res.status}): ${cmd} ${args.join(' ')}`);
  }
}

function parseFlags(argv) {
  const flags = new Set(argv);
  if (flags.has('-h') || flags.has('--help')) {
    console.log(`Usage: node install.mjs [--all | --agy | --claude | --pi] [--skip-sync] [--skip-deps]`);
    process.exit(0);
  }
  const explicit = flags.has('--all') || flags.has('--agy') || flags.has('--claude') || flags.has('--pi');
  const agyDetected = fs.existsSync(getAgyDir()) || hasCommand('agy');
  const claudeDetected = fs.existsSync(getClaudeDir()) || hasCommand('claude');

  return {
    agy: explicit ? flags.has('--all') || flags.has('--agy') : agyDetected,
    claude: explicit ? flags.has('--all') || flags.has('--claude') : claudeDetected,
    pi: explicit ? flags.has('--all') || flags.has('--pi') : true,
    skipSync: flags.has('--skip-sync'),
    skipDeps: flags.has('--skip-deps'),
  };
}

function installRuntimeDeps() {
  const npmCmd = process.platform === 'win32' ? 'npm.cmd' : 'npm';
  console.log('Installing runtime dependencies...');
  runCmd(npmCmd, ['ci', '--ignore-scripts'], path.join(LAB_DIR, 'runtime'));

  const memoryDir = path.join(LAB_DIR, 'memory-engine');
  if (!fs.existsSync(path.join(memoryDir, 'package.json'))) return;

  if (process.platform === 'darwin' && process.arch === 'arm64') {
    console.log('Installing memory-engine dependencies...');
    runCmd(npmCmd, ['ci', '--ignore-scripts'], memoryDir);
  } else if (hasCommand('bun')) {
    console.log('Installing memory-engine (@oh-my-pi/pi-mnemopi) using system bun...');
    runCmd(npmCmd, ['install', '--ignore-scripts', '--no-save', '@oh-my-pi/pi-mnemopi@19.8.7'], memoryDir);
  } else {
    console.log('Note: bun not found; skipping memory-engine (install bun to enable Mnemopi memory).');
  }
}

function ensureKits() {
  const manifest = loadKits(LAB_DIR);
  fs.mkdirSync(getManagedPluginsDir(LAB_DIR), { recursive: true });

  for (const kit of manifest.kits) {
    if (!kit.enabled || kit.type !== 'git' || !kit.repo) continue;
    const { dir, source } = resolveKitDir(kit, LAB_DIR);

    if (dir && source === 'local') {
      console.log(`Using existing local kit: ${kit.name} (${dir})`);
      continue;
    }

    if (dir && source === 'managed') {
      const pullRes = pullKitSafe(dir);
      if (pullRes.status === 'skipped-dirty') {
        console.log(`Skipping update for ${kit.name} (local changes)`);
      } else if (pullRes.status === 'updated') {
        console.log(`Updated ${kit.name}: ${pullRes.before} -> ${pullRes.after}`);
      } else if (pullRes.status === 'error') {
        console.warn(`Warning updating ${kit.name}: ${pullRes.error}`);
      } else {
        console.log(`Up to date: ${kit.name}`);
      }
      continue;
    }

    const destDir = getManagedKitDir(kit, LAB_DIR);
    console.log(`Cloning ${kit.repo} -> ${destDir}...`);
    const cloneRes = cloneKit(kit.repo, destDir);
    if (!cloneRes.ok) {
      console.warn(`Warning cloning ${kit.name}: ${cloneRes.error}`);
    }
  }
}

function linkBinaries() {
  fs.mkdirSync(BIN_DIR, { recursive: true });
  if (process.platform === 'win32') {
    for (const shimName of ['mykit.cmd', 'pilab.cmd']) {
      const src = path.join(LAB_DIR, 'bin', shimName);
      const dest = path.join(BIN_DIR, shimName);
      if (!fs.existsSync(src)) continue;
      fs.copyFileSync(src, dest);
    }
    return;
  }
  for (const binName of ['pilab', 'mykit']) {
    const src = path.join(LAB_DIR, 'bin', binName);
    const dest = path.join(BIN_DIR, binName);
    if (!fs.existsSync(src)) continue;
    fs.chmodSync(src, 0o755);
    try {
      fs.rmSync(dest, { force: true });
      fs.symlinkSync(src, dest);
    } catch (err) {
      console.warn(`Could not link ${dest}: ${err.message}`);
    }
  }
  const piLabPath = path.join(LAB_DIR, 'pi-lab');
  if (fs.existsSync(piLabPath)) fs.chmodSync(piLabPath, 0o755);
  const hcPath = path.join(LAB_DIR, 'runtime', 'healthcheck.sh');
  if (fs.existsSync(hcPath)) fs.chmodSync(hcPath, 0o755);
  const shPath = path.join(LAB_DIR, 'install.sh');
  if (fs.existsSync(shPath)) fs.chmodSync(shPath, 0o755);
}

function main() {
  const opts = parseFlags(process.argv.slice(2));
  console.log(`Targets: agy=${opts.agy} claude=${opts.claude} pi=${opts.pi}`);

  if (opts.pi && !opts.skipDeps) {
    installRuntimeDeps();
  }

  ensureKits();
  linkBinaries();

  if (!opts.skipSync) {
    if (opts.agy) {
      const res = syncAgy({ labDir: LAB_DIR });
      console.log(`[agy] linked=${res.linked} unchanged=${res.unchanged} removed=${res.removed}`);
      for (const w of res.warnings) console.warn(`  WARN: ${w}`);
      for (const c of res.conflicts) console.warn(`  CONFLICT (${c.kit}): ${c.path}`);
    }
    if (opts.claude) {
      const res = syncClaude({ labDir: LAB_DIR });
      console.log(`[claude] linked=${res.linked} unchanged=${res.unchanged} removed=${res.removed}`);
      for (const w of res.warnings) console.warn(`  WARN: ${w}`);
      for (const c of res.conflicts) console.warn(`  CONFLICT (${c.kit}): ${c.path}`);
    }
  }

  const report = runDoctor({ labDir: LAB_DIR, strictMissing: false });
  for (const w of report.warnings) console.warn(`  WARN: ${w}`);
  for (const e of report.errors) console.error(`  ERROR: ${e}`);
  if (!report.ok) {
    process.exitCode = 1;
    return;
  }

  if (!String(process.env.PATH || '').split(path.delimiter).includes(BIN_DIR)) {
    if (process.platform === 'win32') {
      console.log(`\nAdd ${BIN_DIR} to your User PATH (PowerShell):\n  [Environment]::SetEnvironmentVariable("PATH", "$env:PATH;${BIN_DIR}", "User")`);
    } else {
      console.log(`\nAdd ${BIN_DIR} to your PATH:\n  export PATH="${BIN_DIR}:$PATH"`);
    }
  }

  console.log('\nDone! Manage plugins anytime with: mykit');
  if (opts.pi) console.log('Run Pi Lab in any project with:   pilab');
}

main();
