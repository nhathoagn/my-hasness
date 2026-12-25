import path from 'node:path';
import { listSkillDirs } from '../fs-ops.mjs';
import {
  DEFAULT_LAB_DIR,
  expandVars,
  isDirSafe,
  isFileSafe,
  isMainModule,
  loadKits,
  matchesDetect,
  readProjectDeps,
  resolveKitDir,
} from '../registry.mjs';

const FRONTEND_DEPS = ['react', 'next', 'vue', 'nuxt', 'svelte', '@angular/core', 'vite'];

function shQuote(value) {
  return `'${String(value).replaceAll("'", "'\\''")}'`;
}

export function resolvePiConfig({ cwd = process.cwd(), auto = true, labDir = DEFAULT_LAB_DIR } = {}) {
  const manifest = loadKits(labDir);
  const projectDir = path.resolve(cwd);
  const deps = readProjectDeps(projectDir);
  const isFrontend = Boolean(deps && FRONTEND_DEPS.some((dep) => deps.has(dep)));
  const profile = auto && isFrontend ? 'frontend' : 'code';
  const modulesDir = path.join(labDir, 'runtime', 'node_modules');

  const env = {
    PI_LAB_PROFILE: profile,
    PI_LAB_DEV_KIT: '',
    PI_LAB_EVIDENCE_GUARD: '',
    PI_LAB_PLUGIN_ARCH: '',
    PI_LAB_HANDOFF_REPO: '',
  };
  const args = [];
  const resolved = [];

  if (auto && isFrontend) {
    const mwgSkills = path.join(modulesDir, 'modern-web-guidance', 'skills');
    if (isDirSafe(mwgSkills)) {
      args.push('--skill', mwgSkills);
    }
  }

  for (const kit of manifest.kits) {
    if (!kit.enabled) continue;
    const { dir, source } = resolveKitDir(kit, labDir);
    const piCfg = kit.pi || {};

    if (!dir) {
      resolved.push({ name: kit.name, source: 'missing', dir: null });
      continue;
    }

    resolved.push({ name: kit.name, source, dir });

    if (piCfg.envVar) {
      env[piCfg.envVar] = dir;
    }

    if (Array.isArray(piCfg.alwaysExtensions)) {
      for (const rel of piCfg.alwaysExtensions) {
        const extPath = path.resolve(dir, expandVars(rel, labDir));
        if (isFileSafe(extPath)) {
          args.push('-e', extPath);
        }
      }
    }

    if (piCfg.requireFile && piCfg.bridgeExtension) {
      const reqPath = path.resolve(dir, expandVars(piCfg.requireFile, labDir));
      const bridgePath = path.resolve(expandVars(piCfg.bridgeExtension, labDir));
      if (isFileSafe(reqPath) && isFileSafe(bridgePath)) {
        args.push('-e', bridgePath);
      }
    }

    if (auto && Array.isArray(piCfg.autoSkills)) {
      for (const rel of piCfg.autoSkills) {
        const skillPath = path.resolve(dir, expandVars(rel, labDir));
        if (!isDirSafe(skillPath)) continue;
        if (Array.isArray(kit.includeSkills)) {
          for (const skill of listSkillDirs(skillPath, kit.includeSkills)) {
            args.push('--skill', skill.dir);
          }
        } else {
          args.push('--skill', skillPath);
        }
      }
    }

    if (auto && matchesDetect(kit, projectDir, deps)) {
      if (Array.isArray(piCfg.detectedExtensions)) {
        for (const rel of piCfg.detectedExtensions) {
          const extPath = path.resolve(dir, expandVars(rel, labDir));
          if (isFileSafe(extPath)) {
            args.push('-e', extPath);
          }
        }
      }
      if (Array.isArray(piCfg.detectedSkills)) {
        for (const rel of piCfg.detectedSkills) {
          const skillPath = path.resolve(dir, expandVars(rel, labDir));
          if (!isDirSafe(skillPath)) continue;
          if (Array.isArray(kit.includeSkills)) {
            for (const skill of listSkillDirs(skillPath, kit.includeSkills)) {
              args.push('--skill', skill.dir);
            }
          } else {
            args.push('--skill', skillPath);
          }
        }
      }
    }

    if (Array.isArray(piCfg.promptTemplates)) {
      for (const rel of piCfg.promptTemplates) {
        const tplPath = path.resolve(dir, expandVars(rel, labDir));
        if (isDirSafe(tplPath) || isFileSafe(tplPath)) {
          args.push('--prompt-template', tplPath);
        }
      }
    }
  }

  return { env, args, profile, resolved };
}

export function formatPiShell(config) {
  const lines = [];
  for (const [key, val] of Object.entries(config.env)) {
    lines.push(`export ${key}=${shQuote(val)}`);
  }
  if (config.args.length > 0) {
    lines.push(`set -- ${config.args.map(shQuote).join(' ')} "$@"`);
  }
  return `${lines.join('\n')}\n`;
}

if (isMainModule(import.meta.url)) {
  const mode = process.argv[2];
  if (mode === '--print-sh') {
    const cwd = process.argv[3] || process.cwd();
    const autoFlag = process.argv[4];
    const auto = autoFlag === '1' || autoFlag === 'true';
    const cfg = resolvePiConfig({ cwd, auto });
    process.stdout.write(formatPiShell(cfg));
  } else if (mode === '--json') {
    const cwd = process.argv[3] || process.cwd();
    const autoFlag = process.argv[4];
    const auto = autoFlag === '1' || autoFlag === 'true';
    const cfg = resolvePiConfig({ cwd, auto });
    process.stdout.write(`${JSON.stringify(cfg, null, 2)}\n`);
  } else {
    process.stderr.write('Usage: node pi.mjs <--print-sh|--json> <cwd> <0|1>\n');
    process.exit(2);
  }
}
