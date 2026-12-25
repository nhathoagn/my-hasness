import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { resolvePiConfig } from './adapters/pi.mjs';
import { isBrokenSymlink, listSkillDirs } from './fs-ops.mjs';
import {
  DEFAULT_LAB_DIR,
  expandVars,
  loadKits,
  loadState,
  resolveKitDir,
} from './registry.mjs';

export function runDoctor({ labDir = DEFAULT_LAB_DIR, strictMissing = false } = {}) {
  const errors = [];
  const warnings = [];
  const info = [];

  let manifest;
  let state;
  try {
    manifest = loadKits(labDir);
  } catch (err) {
    return {
      ok: false,
      errors: [`Invalid kits.json: ${err.message}`],
      warnings,
      info,
    };
  }

  try {
    state = loadState(labDir);
  } catch (err) {
    return {
      ok: false,
      errors: [`Invalid state.json: ${err.message}`],
      warnings,
      info,
    };
  }

  const skillOwners = new Map();

  for (const kit of manifest.kits) {
    if (!kit.enabled) {
      info.push(`disabled: ${kit.name}`);
      continue;
    }
    const { dir, source } = resolveKitDir(kit, labDir);
    if (!dir) {
      const msg = `missing enabled kit: ${kit.name}`;
      if (strictMissing) errors.push(msg);
      else warnings.push(msg);
      continue;
    }
    info.push(`ok: ${kit.name} (${source}: ${dir})`);

    const skillRoots = [
      ...(Array.isArray(kit.agy?.skills) ? kit.agy.skills : []),
      ...(Array.isArray(kit.claude?.skills) ? kit.claude.skills : []),
    ];
    const seenRoots = new Set();
    for (const rel of skillRoots) {
      const absRoot = path.resolve(dir, expandVars(rel, labDir));
      if (seenRoots.has(absRoot)) continue;
      seenRoots.add(absRoot);
      for (const skill of listSkillDirs(absRoot, kit.includeSkills)) {
        const prev = skillOwners.get(skill.name);
        if (prev && prev !== kit.name) {
          warnings.push(`duplicate skill '${skill.name}' in ${prev} and ${kit.name}`);
        } else {
          skillOwners.set(skill.name, kit.name);
        }
      }
    }
  }

  for (const target of ['agy', 'claude']) {
    const map = state.installed?.[target] || {};
    for (const [kitName, entries] of Object.entries(map)) {
      for (const item of entries || []) {
        if (isBrokenSymlink(item.path)) {
          errors.push(`broken symlink (${target}/${kitName}): ${item.path}`);
        }
      }
    }
  }

  // Self-check Pi resolver on synthetic frontend and plain dirs.
  const tmpBase = fs.mkdtempSync(path.join(os.tmpdir(), 'mykit-doctor-'));
  try {
    const feDir = path.join(tmpBase, 'fe');
    const plainDir = path.join(tmpBase, 'plain');
    fs.mkdirSync(feDir, { recursive: true });
    fs.mkdirSync(plainDir, { recursive: true });
    fs.writeFileSync(
      path.join(feDir, 'package.json'),
      JSON.stringify({ dependencies: { react: '^19.0.0' } }),
      'utf8'
    );

    const feCfg = resolvePiConfig({ cwd: feDir, auto: true, labDir });
    const plainCfg = resolvePiConfig({ cwd: plainDir, auto: true, labDir });
    if (feCfg.profile !== 'frontend') {
      errors.push(`pi resolver expected profile=frontend for React dir, got ${feCfg.profile}`);
    }
    if (plainCfg.profile !== 'code') {
      errors.push(`pi resolver expected profile=code for empty dir, got ${plainCfg.profile}`);
    }
    info.push(`pi resolver self-check: frontend=${feCfg.profile}, plain=${plainCfg.profile}`);
  } catch (err) {
    errors.push(`pi resolver self-check failed: ${err.message}`);
  } finally {
    fs.rmSync(tmpBase, { recursive: true, force: true });
  }

  return {
    ok: errors.length === 0,
    errors,
    warnings,
    info,
  };
}
