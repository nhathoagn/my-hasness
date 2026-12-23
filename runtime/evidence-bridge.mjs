import { readFileSync, readdirSync } from 'node:fs'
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
    ctx.ui.notify(decision.reason, 'warning')
    const retry = !reminded
    reminded = true
    return {
      entries: [...event.entries, {
        type: 'custom_message', customType: 'lab-verification', display: true,
        content: decision.reason,
      }],
      continue: event.continue || retry,
    }
  })
}
