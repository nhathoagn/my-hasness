import { spawnSync } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { copyFileSync, existsSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve, sep } from 'node:path'
import type { ExtensionAPI } from '@earendil-works/pi-coding-agent'

const MAX_CHECKPOINTS = 20
const GIT_TIMEOUT_MS = 10_000
const MAX_DIFF_CHARS = 2_000

type Checkpoint = {
  gitRoot: string
  worktreeTreeSha: string
  indexTreeSha: string
  label: string
  createdAt: number
}

type GitResult = {
  ok: boolean
  stdout: string
  stderr: string
}

function runGit(
  args: string[],
  cwd: string,
  env?: NodeJS.ProcessEnv,
): GitResult {
  const result = spawnSync('git', args, {
    cwd,
    env: env ?? process.env,
    encoding: 'utf8',
    timeout: GIT_TIMEOUT_MS,
    maxBuffer: 4 * 1024 * 1024,
  })
  return {
    ok: result.status === 0,
    stdout: (result.stdout ?? '').trim(),
    stderr: (result.stderr ?? '').trim(),
  }
}

function findGitRoot(cwd: string): string | null {
  const res = runGit(['rev-parse', '--show-toplevel'], cwd)
  return res.ok && res.stdout ? res.stdout : null
}

function resolveGitIndexPath(gitRoot: string): string | null {
  const res = runGit(['rev-parse', '--git-path', 'index'], gitRoot)
  if (!res.ok || !res.stdout) return null
  return resolve(gitRoot, res.stdout)
}

function isInsideRoot(target: string, root: string): boolean {
  const resolvedRoot = resolve(root)
  const resolvedTarget = resolve(target)
  return resolvedTarget.startsWith(`${resolvedRoot}${sep}`)
}

function listTreeFiles(gitRoot: string, treeSha: string): Set<string> {
  const res = runGit(['ls-tree', '-r', '--name-only', treeSha], gitRoot)
  if (!res.ok || !res.stdout) return new Set()
  return new Set(res.stdout.split('\n').filter(Boolean))
}

function listUntrackedFiles(gitRoot: string): string[] {
  const res = runGit(['ls-files', '--others', '--exclude-standard'], gitRoot)
  if (!res.ok || !res.stdout) return []
  return res.stdout.split('\n').filter(Boolean)
}

function createCheckpoint(
  stack: Checkpoint[],
  cwd: string,
  label: string,
): Checkpoint | null {
  const gitRoot = findGitRoot(cwd)
  if (!gitRoot) return null

  const indexTree = runGit(['write-tree'], gitRoot)
  if (!indexTree.ok || !indexTree.stdout) return null

  // Capture worktree via an isolated index file so git stash/log/staging stay untouched.
  const tmpIndex = join(tmpdir(), `pi-lab-index-${randomUUID()}`)
  try {
    const realIndex = resolveGitIndexPath(gitRoot)
    if (realIndex && existsSync(realIndex)) {
      copyFileSync(realIndex, tmpIndex)
    }
    const env = { ...process.env, GIT_INDEX_FILE: tmpIndex }
    const addRes = runGit(['add', '-A'], gitRoot, env)
    if (!addRes.ok) return null
    const worktreeTree = runGit(['write-tree'], gitRoot, env)
    if (!worktreeTree.ok || !worktreeTree.stdout) return null

    const checkpoint: Checkpoint = {
      gitRoot,
      worktreeTreeSha: worktreeTree.stdout,
      indexTreeSha: indexTree.stdout,
      label,
      createdAt: Date.now(),
    }
    stack.push(checkpoint)
    if (stack.length > MAX_CHECKPOINTS) stack.shift()
    return checkpoint
  } finally {
    rmSync(tmpIndex, { force: true })
  }
}

function summarizeDiff(checkpoint: Checkpoint): string {
  const stat = runGit(['diff', '--stat', checkpoint.worktreeTreeSha], checkpoint.gitRoot)
  const previousFiles = listTreeFiles(checkpoint.gitRoot, checkpoint.worktreeTreeSha)
  const addedFiles = listUntrackedFiles(checkpoint.gitRoot).filter(file => !previousFiles.has(file))

  const parts: string[] = []
  if (stat.ok && stat.stdout) parts.push(stat.stdout)
  if (addedFiles.length > 0) {
    parts.push(`File mới chưa track:\n${addedFiles.map(file => `  + ${file}`).join('\n')}`)
  }
  if (parts.length === 0) return `Không có thay đổi so với checkpoint (${checkpoint.label}, ${checkpoint.worktreeTreeSha.slice(0, 7)}).`
  const joined = parts.join('\n\n')
  return joined.length > MAX_DIFF_CHARS ? `${joined.slice(0, MAX_DIFF_CHARS)}\n...(đã cắt gọn)` : joined
}

function restoreCheckpoint(checkpoint: Checkpoint): { ok: boolean; error?: string; removed: number } {
  const checkout = runGit(['checkout', checkpoint.worktreeTreeSha, '--', '.'], checkpoint.gitRoot)
  if (!checkout.ok) {
    return { ok: false, error: checkout.stderr || 'git checkout failed', removed: 0 }
  }

  const previousFiles = listTreeFiles(checkpoint.gitRoot, checkpoint.worktreeTreeSha)
  const untracked = listUntrackedFiles(checkpoint.gitRoot)
  let removed = 0
  for (const rel of untracked) {
    if (previousFiles.has(rel)) continue
    const abs = resolve(checkpoint.gitRoot, rel)
    if (!isInsideRoot(abs, checkpoint.gitRoot)) continue
    rmSync(abs, { force: true, recursive: true })
    removed += 1
  }

  const readTree = runGit(['read-tree', checkpoint.indexTreeSha], checkpoint.gitRoot)
  if (!readTree.ok) {
    return { ok: false, error: readTree.stderr || 'git read-tree failed', removed }
  }
  return { ok: true, removed }
}

export default function turnCheckpoint(pi: ExtensionAPI): void {
  const checkpoints: Checkpoint[] = []
  let capturedThisRun = false

  function updateBadge(setStatus: (key: string, value: string | undefined) => void): void {
    setStatus('checkpoint', checkpoints.length > 0 ? `cp:${checkpoints.length}` : undefined)
  }

  pi.on('session_start', (_, ctx) => {
    capturedThisRun = false
    updateBadge(ctx.ui.setStatus.bind(ctx.ui))
  })

  pi.on('before_agent_start', () => {
    capturedThisRun = false
  })

  pi.on('tool_call', (event, ctx) => {
    if ((event.toolName !== 'edit' && event.toolName !== 'write') || capturedThisRun) return
    capturedThisRun = true
    const cp = createCheckpoint(checkpoints, ctx.cwd, `auto:${event.toolName}`)
    if (cp) updateBadge(ctx.ui.setStatus.bind(ctx.ui))
  })

  pi.registerCommand('checkpoint', {
    description: 'Tạo snapshot Git ngầm (không chạm git log/stash) để quay lại bằng /undo',
    handler: async (args, ctx) => {
      const label = args.trim() || 'manual'
      const cp = createCheckpoint(checkpoints, ctx.cwd, label)
      if (!cp) {
        ctx.ui.notify('Không tạo được checkpoint (cần thư mục Git hợp lệ).', 'warning')
        return
      }
      updateBadge(ctx.ui.setStatus.bind(ctx.ui))
      ctx.ui.notify(`Đã lưu checkpoint #${checkpoints.length} (${label}, ${cp.worktreeTreeSha.slice(0, 7)})`, 'info')
    },
  })

  pi.registerCommand('diff', {
    description: 'Xem thay đổi hiện tại so với checkpoint gần nhất',
    handler: async (_, ctx) => {
      const top = checkpoints.at(-1)
      if (!top) {
        ctx.ui.notify('Chưa có checkpoint nào.', 'info')
        return
      }
      const gitRoot = findGitRoot(ctx.cwd)
      if (!gitRoot || gitRoot !== top.gitRoot) {
        ctx.ui.notify('Checkpoint gần nhất thuộc repository khác.', 'warning')
        return
      }
      ctx.ui.notify(summarizeDiff(top), 'info')
    },
  })

  pi.registerCommand('undo', {
    description: 'Hoàn tác working tree và staging area về checkpoint gần nhất',
    handler: async (_, ctx) => {
      const top = checkpoints.at(-1)
      if (!top) {
        ctx.ui.notify('Không có checkpoint nào để hoàn tác.', 'info')
        return
      }
      const gitRoot = findGitRoot(ctx.cwd)
      if (!gitRoot || gitRoot !== top.gitRoot) {
        ctx.ui.notify('Checkpoint gần nhất thuộc repository khác.', 'warning')
        return
      }
      checkpoints.pop()
      const res = restoreCheckpoint(top)
      updateBadge(ctx.ui.setStatus.bind(ctx.ui))
      if (!res.ok) {
        checkpoints.push(top)
        updateBadge(ctx.ui.setStatus.bind(ctx.ui))
        ctx.ui.notify(`Hoàn tác thất bại: ${res.error}`, 'error')
        return
      }
      const extra = res.removed > 0 ? `, đã xóa ${res.removed} file mới` : ''
      ctx.ui.notify(`Đã hoàn tác về checkpoint #${checkpoints.length + 1} (${top.worktreeTreeSha.slice(0, 7)}${extra})`, 'info')
    },
  })
}
