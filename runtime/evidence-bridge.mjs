import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { createRequire } from 'node:module'
import { join } from 'node:path'

const plugins = process.env.PI_LAB_PLUGINS || ''
const evidenceDir = process.env.PI_LAB_EVIDENCE_GUARD || join(plugins, 'evidence-guard')
const devKitDir = process.env.PI_LAB_DEV_KIT || join(plugins, 'dev-kit')
const pluginArchDir = process.env.PI_LAB_PLUGIN_ARCH || join(plugins, 'plugin-architecture')
const load = createRequire(import.meta.url)
const evidence = load(join(evidenceDir, 'extensions/evidence-guard.mjs'))
const { resolveRuleText, stripFrontmatter } = load(join(evidenceDir, 'scripts/guard.mjs'))

function loadRules() {
  const paths = [join(evidenceDir, 'rules/evidence-guard.md')]
  if (process.env.PI_LAB_PROFILE === 'frontend') {
    paths.push(join(devKitDir, 'rules/AGENTS.md'))
    for (const name of readdirSync(join(pluginArchDir, 'rules')).sort()) {
      if (name.endsWith('.md')) paths.push(join(pluginArchDir, 'rules', name))
    }
  }
  return paths.map(path => {
    const rule = stripFrontmatter(readFileSync(path, 'utf8'))
    return resolveRuleText(rule).replaceAll('skill://fe-kit', join(pluginArchDir, 'skills/fe-kit/SKILL.md'))
  }).join('\n\n')
}

const MAX_OUTPUT_CHARS = 2_000
const AUTO_VERIFY_TIMEOUT_MS = 60_000

function findGitRoot(cwd) {
  const res = spawnSync('git', ['rev-parse', '--show-toplevel'], {
    cwd,
    encoding: 'utf8',
    timeout: 5_000,
  })
  if (res.status !== 0) return null
  const root = (res.stdout ?? '').trim()
  return root || null
}

function resolveAutoVerifyArgs(gitRoot) {
  if (existsSync(join(gitRoot, '.evidence-guard.json'))) {
    return ['verify', '--all']
  }
  if (existsSync(join(gitRoot, 'tsconfig.json')) && existsSync(join(gitRoot, 'node_modules/.bin/tsc'))) {
    return ['verify', '--', './node_modules/.bin/tsc', '--noEmit']
  }
  return null
}

function tailOutput(text) {
  const trimmed = text.trim()
  if (trimmed.length <= MAX_OUTPUT_CHARS) return trimmed
  return `...(truncated)\n${trimmed.slice(-MAX_OUTPUT_CHARS)}`
}

function tryAutoVerify(ctx) {
  if (process.env.PI_LAB_AUTO_VERIFY === '0') return { attempted: false }
  const gitRoot = findGitRoot(ctx.cwd)
  if (!gitRoot) return { attempted: false }
  const args = resolveAutoVerifyArgs(gitRoot)
  if (!args) return { attempted: false }

  const guardScript = join(evidenceDir, 'scripts/guard.mjs')
  const res = spawnSync('node', [guardScript, ...args], {
    cwd: gitRoot,
    encoding: 'utf8',
    timeout: AUTO_VERIFY_TIMEOUT_MS,
    maxBuffer: 2 * 1024 * 1024,
  })
  if (res.status === 0) {
    return { attempted: true, passed: true }
  }
  if (res.error?.code === 'ETIMEDOUT') {
    return {
      attempted: true,
      passed: false,
      output: `Auto-verify timed out after ${AUTO_VERIFY_TIMEOUT_MS / 1_000}s.`,
    }
  }
  const combined = [res.stderr ?? '', res.stdout ?? ''].filter(Boolean).join('\n')
  return {
    attempted: true,
    passed: false,
    output: tailOutput(combined || res.error?.message || `exit ${res.status ?? 'unknown'}`),
  }
}

function isCodeEditBlock(decision) {
  if (decision?.kind) return decision.kind === 'unverified-edit'
  const reason = String(decision?.reason ?? '')
  if (/the final answer claims\b/i.test(reason)) return false
  return /modified without a valid passing receipt|unverified.*edit/i.test(reason)
}

export default function evidenceBridge(pi) {
  const rules = loadRules()
  let pending
  let reminded = false
  evidence.default({
    on(name, handler) {
      if (name === 'tool_call' || name === 'session_shutdown') pi.on(name, handler)
    },
  })
  pi.on('before_agent_start', event => {
    pending = undefined
    reminded = false
    return { systemPrompt: `${event.systemPrompt}\n\n${rules}` }
  })
  pi.on('agent_end', event => { pending = event.messages })
  pi.on('agent_before_settle', (event, ctx) => {
    if (event.outcome !== 'completed' || !pending?.length) return
    const messages = pending
    pending = undefined
    const decision = evidence.handleSessionStop({ messages }, ctx)
    if (decision?.decision !== 'block') return

    let reason = decision.reason
    if (!reminded && isCodeEditBlock(decision)) {
      const auto = tryAutoVerify(ctx)
      if (auto.passed) {
        const recheck = evidence.handleSessionStop({ messages }, ctx)
        if (recheck?.decision !== 'block') {
          ctx.ui.notify('Auto-verify PASS (receipt recorded)', 'info')
          return
        }
      } else if (auto.attempted && auto.output) {
        reason = `${reason}\n\nAuto-verify failed:\n${auto.output}`
      }
    }

    ctx.ui.notify(reason, 'warning')
    const retry = !reminded
    reminded = true
    return {
      entries: [...event.entries, {
        type: 'custom_message', customType: 'lab-verification', display: true,
        content: reason,
      }],
      continue: event.continue || retry,
    }
  })
}
