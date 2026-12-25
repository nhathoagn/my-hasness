import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

export function pathExistsLstat(targetPath) {
  try {
    return fs.lstatSync(targetPath);
  } catch {
    return null;
  }
}

export function sha256File(filePath) {
  const hash = crypto.createHash('sha256');
  hash.update(fs.readFileSync(filePath));
  return hash.digest('hex');
}

function normalizeTarget(rawTarget, linkPath) {
  const stripped = rawTarget.replace(/^\\\\\?\\/, '');
  const resolved = path.resolve(path.dirname(linkPath), stripped);
  const trimmed = resolved.length > 1 && (resolved.endsWith('/') || resolved.endsWith('\\'))
    ? resolved.slice(0, -1)
    : resolved;
  return process.platform === 'win32' ? trimmed.toLowerCase() : trimmed;
}

function unlinkOrRmdirJunction(targetPath) {
  try {
    fs.unlinkSync(targetPath);
  } catch (err) {
    if (process.platform === 'win32' && err && (err.code === 'EPERM' || err.code === 'EISDIR')) {
      fs.rmdirSync(targetPath);
      return;
    }
    throw err;
  }
}

export function linkOrCopy(src, dest, { isDir = false, owned = false } = {}) {
  const resolvedSrc = path.resolve(src);
  const resolvedDest = path.resolve(dest);
  fs.mkdirSync(path.dirname(resolvedDest), { recursive: true });

  const existing = pathExistsLstat(resolvedDest);
  if (existing) {
    if (existing.isSymbolicLink()) {
      const currentTarget = normalizeTarget(fs.readlinkSync(resolvedDest), resolvedDest);
      const expectedTarget = normalizeTarget(resolvedSrc, resolvedDest);
      if (currentTarget === expectedTarget) {
        return { status: 'unchanged', mode: 'symlink', path: resolvedDest, target: resolvedSrc };
      }
      if (!owned) {
        return { status: 'conflict', path: resolvedDest, reason: 'existing-non-owned-symlink' };
      }
      unlinkOrRmdirJunction(resolvedDest);
    } else if (owned) {
      if (!isDir && existing.isFile() && sha256File(resolvedSrc) === sha256File(resolvedDest)) {
        return {
          status: 'unchanged',
          mode: 'copy',
          path: resolvedDest,
          target: resolvedSrc,
          sha256: sha256File(resolvedDest),
        };
      }
      fs.rmSync(resolvedDest, { recursive: true, force: true });
    } else {
      return { status: 'conflict', path: resolvedDest, reason: 'existing-non-owned-path' };
    }
  }

  try {
    const symlinkType = isDir
      ? process.platform === 'win32'
        ? 'junction'
        : 'dir'
      : 'file';
    fs.symlinkSync(resolvedSrc, resolvedDest, symlinkType);
    return { status: 'linked', mode: 'symlink', path: resolvedDest, target: resolvedSrc };
  } catch (err) {
    if (process.platform === 'win32' && err && (err.code === 'EPERM' || err.code === 'EACCES')) {
      fs.cpSync(resolvedSrc, resolvedDest, { recursive: isDir });
      return {
        status: 'copied',
        mode: 'copy',
        path: resolvedDest,
        target: resolvedSrc,
        sha256: isDir ? null : sha256File(resolvedDest),
      };
    }
    throw err;
  }
}

export function writeOwnedFile(dest, content, { owned = false } = {}) {
  const resolvedDest = path.resolve(dest);
  fs.mkdirSync(path.dirname(resolvedDest), { recursive: true });

  const existing = pathExistsLstat(resolvedDest);
  if (existing && !owned) {
    return { status: 'conflict', path: resolvedDest, reason: 'existing-non-owned-file' };
  }

  if (existing && existing.isFile() && fs.readFileSync(resolvedDest, 'utf8') === content) {
    return { status: 'unchanged', mode: 'generated', path: resolvedDest };
  }

  if (existing && existing.isSymbolicLink()) {
    unlinkOrRmdirJunction(resolvedDest);
  }
  fs.writeFileSync(resolvedDest, content, 'utf8');
  return { status: 'written', mode: 'generated', path: resolvedDest };
}

export function removeOwnedPath(targetPath) {
  const resolved = path.resolve(targetPath);
  const existing = pathExistsLstat(resolved);
  if (!existing) return false;
  if (existing.isSymbolicLink()) {
    unlinkOrRmdirJunction(resolved);
  } else if (existing.isFile()) {
    fs.unlinkSync(resolved);
  } else {
    fs.rmSync(resolved, { recursive: true, force: true });
  }
  return true;
}

export function isBrokenSymlink(targetPath) {
  const stat = pathExistsLstat(targetPath);
  if (!stat || !stat.isSymbolicLink()) return false;
  try {
    fs.statSync(targetPath);
    return false;
  } catch {
    return true;
  }
}

export function listSkillDirs(skillsRoot, includeSkills = null) {
  if (!fs.existsSync(skillsRoot)) return [];
  const allow = Array.isArray(includeSkills) ? new Set(includeSkills) : null;
  try {
    const entries = fs.readdirSync(skillsRoot, { withFileTypes: true });
    const skills = [];
    for (const entry of entries) {
      if (!entry.isDirectory() && !entry.isSymbolicLink()) continue;
      if (entry.name.startsWith('.')) continue;
      if (allow && !allow.has(entry.name)) continue;
      const skillDir = path.join(skillsRoot, entry.name);
      const skillMd = path.join(skillDir, 'SKILL.md');
      if (fs.existsSync(skillMd)) {
        skills.push({ name: entry.name, dir: skillDir });
      }
    }
    return skills.sort((a, b) => a.name.localeCompare(b.name));
  } catch {
    return [];
  }
}

export function listMarkdownFiles(dirPath) {
  if (!fs.existsSync(dirPath)) return [];
  try {
    return fs
      .readdirSync(dirPath, { withFileTypes: true })
      .filter((entry) => entry.isFile() && entry.name.endsWith('.md'))
      .map((entry) => ({ name: entry.name, path: path.join(dirPath, entry.name) }))
      .sort((a, b) => a.name.localeCompare(b.name));
  } catch {
    return [];
  }
}
