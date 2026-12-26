import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { isSelfTarget, runSelfUpdate } from './cli.mjs';
import { getChangedFilesBetween } from './git-ops.mjs';

function git(args, cwd) {
  const res = spawnSync(
    'git',
    ['-c', 'user.name=Test', '-c', 'user.email=test@example.com', ...args],
    { cwd, encoding: 'utf8', windowsHide: true }
  );
  assert.equal(res.status, 0, `git ${args.join(' ')} failed: ${res.stderr || res.stdout}`);
  return res.stdout.trim();
}

function makeGitFixture() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'mykit-self-update-'));
  const remoteDir = path.join(root, 'remote.git');
  const seedDir = path.join(root, 'seed');
  const cloneDir = path.join(root, 'clone');

  fs.mkdirSync(remoteDir, { recursive: true });
  git(['init', '--bare', '-b', 'main', remoteDir], root);
  git(['clone', remoteDir, seedDir], root);
  fs.writeFileSync(path.join(seedDir, 'README.md'), 'v1\n', 'utf8');
  git(['add', 'README.md'], seedDir);
  git(['commit', '-m', 'initial'], seedDir);
  git(['push', '-u', 'origin', 'main'], seedDir);

  git(['clone', remoteDir, cloneDir], root);
  return { root, remoteDir, seedDir, cloneDir };
}

function pushRemoteCommit(seedDir, filename, content, message) {
  const target = path.join(seedDir, filename);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, content, 'utf8');
  git(['add', filename], seedDir);
  git(['commit', '-m', message], seedDir);
  git(['push', 'origin', 'main'], seedDir);
  return git(['rev-parse', '--short', 'HEAD'], seedDir);
}

test('isSelfTarget matches self aliases case-insensitively and rejects kit names', () => {
  for (const alias of ['self', 'SELF', '--self', 'my-hasness', 'My-Hasness', 'my-harness', 'MY-HARNESS']) {
    assert.equal(isSelfTarget(alias), true, alias);
  }
  for (const other of ['dev-kit', 'plugin-architecture', 'all', '--all', '', null, undefined]) {
    assert.equal(isSelfTarget(other), false, String(other));
  }
});

test('runSelfUpdate fast-forwards a clean clone and reports changed files', () => {
  const { root, seedDir, cloneDir } = makeGitFixture();
  try {
    const before = git(['rev-parse', '--short', 'HEAD'], cloneDir);
    const expectedAfter = pushRemoteCommit(seedDir, 'runtime/workflows/new.md', '# new\n', 'add workflow');

    const res = runSelfUpdate(cloneDir, { skipSync: true, skipDeps: true });
    assert.equal(res.status, 'updated');
    assert.equal(res.before, before);
    assert.equal(res.after, expectedAfter);
    assert.equal(git(['rev-parse', '--short', 'HEAD'], cloneDir), expectedAfter);
    assert.deepEqual(getChangedFilesBetween(cloneDir, before, expectedAfter), ['runtime/workflows/new.md']);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('runSelfUpdate reports up-to-date when clone already matches remote', () => {
  const { root, cloneDir } = makeGitFixture();
  try {
    const head = git(['rev-parse', '--short', 'HEAD'], cloneDir);
    const res = runSelfUpdate(cloneDir, { skipSync: true, skipDeps: true });
    assert.equal(res.status, 'up-to-date');
    assert.equal(res.commit, head);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('runSelfUpdate skips dirty clone without overwriting local edits', () => {
  const { root, seedDir, cloneDir } = makeGitFixture();
  try {
    pushRemoteCommit(seedDir, 'README.md', 'v2\n', 'remote update');
    fs.writeFileSync(path.join(cloneDir, 'README.md'), 'local-edit\n', 'utf8');

    const res = runSelfUpdate(cloneDir, { skipSync: true, skipDeps: true });
    assert.equal(res.status, 'skipped-dirty');
    assert.equal(fs.readFileSync(path.join(cloneDir, 'README.md'), 'utf8'), 'local-edit\n');
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('runSelfUpdate reports not-git for non-repository directory', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'mykit-self-nongit-'));
  try {
    const res = runSelfUpdate(root, { skipSync: true, skipDeps: true });
    assert.equal(res.status, 'not-git');
    assert.deepEqual(getChangedFilesBetween(root, 'a', 'b'), []);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});
