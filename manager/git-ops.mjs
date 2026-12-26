import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

function runGit(args, cwd, timeoutMs = 15000) {
  const res = spawnSync('git', args, {
    cwd,
    encoding: 'utf8',
    timeout: timeoutMs,
    windowsHide: true,
  });
  return {
    ok: !res.error && res.status === 0,
    status: res.status,
    stdout: (res.stdout || '').trim(),
    stderr: (res.stderr || '').trim(),
    error: res.error,
  };
}

export function isGitRepo(dir) {
  if (!dir) return false;
  return fs.existsSync(path.join(dir, '.git'));
}

export function getGitInfo(dir) {
  if (!isGitRepo(dir)) {
    return { isGit: false, branch: null, commit: null, dirty: false };
  }
  const branchRes = runGit(['rev-parse', '--abbrev-ref', 'HEAD'], dir);
  const commitRes = runGit(['rev-parse', '--short', 'HEAD'], dir);
  const statusRes = runGit(['status', '--porcelain'], dir);
  return {
    isGit: true,
    branch: branchRes.ok ? branchRes.stdout : null,
    commit: commitRes.ok ? commitRes.stdout : null,
    dirty: statusRes.ok ? statusRes.stdout.length > 0 : false,
  };
}

export function checkRemoteAheadBehind(dir) {
  if (!isGitRepo(dir)) return { ok: false, reason: 'not-git', behind: null };
  const fetchRes = runGit(['fetch', '--quiet'], dir, 10000);
  if (!fetchRes.ok) {
    return { ok: false, reason: fetchRes.stderr || fetchRes.error?.message || 'fetch-failed', behind: null };
  }
  const behindRes = runGit(['rev-list', '--count', 'HEAD..@{u}'], dir, 5000);
  if (!behindRes.ok) {
    return { ok: false, reason: 'no-upstream', behind: null };
  }
  const behind = Number.parseInt(behindRes.stdout, 10);
  return { ok: true, behind: Number.isFinite(behind) ? behind : 0 };
}

export function cloneKit(repo, destDir) {
  fs.mkdirSync(path.dirname(destDir), { recursive: true });
  const res = runGit(['clone', '--depth', '1', repo, destDir], path.dirname(destDir), 120000);
  if (!res.ok) {
    return { ok: false, error: res.stderr || res.error?.message || 'clone-failed' };
  }
  return { ok: true, dir: destDir };
}

export function pullKitSafe(dir) {
  const info = getGitInfo(dir);
  if (!info.isGit) return { status: 'not-git' };
  if (info.dirty) return { status: 'skipped-dirty', branch: info.branch };

  const before = info.commit;
  const pullRes = runGit(['pull', '--ff-only'], dir, 60000);
  if (!pullRes.ok) {
    return {
      status: 'error',
      error: pullRes.stderr || pullRes.error?.message || 'pull-failed',
    };
  }
  const afterInfo = getGitInfo(dir);
  if (before && afterInfo.commit && before === afterInfo.commit) {
    return { status: 'up-to-date', commit: afterInfo.commit };
  }
  return { status: 'updated', before, after: afterInfo.commit, output: pullRes.stdout };
}

export function getChangedFilesBetween(dir, fromRef, toRef) {
  if (!isGitRepo(dir) || !fromRef || !toRef) return [];
  const res = runGit(['diff', '--name-only', `${fromRef}..${toRef}`], dir, 15000);
  if (!res.ok || !res.stdout) return [];
  return res.stdout.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
}
