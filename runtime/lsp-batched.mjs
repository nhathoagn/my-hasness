import { resolve } from 'node:path'
import piLspExtension from './node_modules/pi-lsp/extensions/pi-lsp/index.ts'

const ISSUE_PATTERN = /❌|⚠️|\berror\b/i
const CLEAN_PATTERN = /^✅\s*(?:[\w.-]+:\s*)?no (?:diagnostics|errors|issues)\b/i

function isEditTool(event) {
  return (event.toolName === 'write' || event.toolName === 'edit') && !event.isError
}

function getFilePath(event, cwd) {
  const raw = event.input?.path
  if (typeof raw !== 'string' || !raw.trim()) return null
  return resolve(cwd, raw)
}

function extractAddedText(originalEvent, result) {
  if (!result || !Array.isArray(result.content)) return ''
  const baseLen = Array.isArray(originalEvent.content) ? originalEvent.content.length : 0
  return result.content
    .slice(baseLen)
    .filter(item => item && item.type === 'text' && typeof item.text === 'string')
    .map(item => item.text.trim())
    .filter(Boolean)
    .join('\n')
}

function hasActionableIssues(text) {
  if (!text) return false
  if (ISSUE_PATTERN.test(text)) return true
  const lines = text.split('\n').map(l => l.trim()).filter(l => l && l !== 'LSP diagnostics:')
  if (lines.length === 0) return false
  if (lines.every(l => CLEAN_PATTERN.test(l))) return false
  return true
}

export default function lspBatched(pi) {
  if (process.env.PI_LAB_LSP_BATCH === '0') {
    return piLspExtension(pi)
  }

  let lspToolResultHandler = null
  const pendingEdits = new Map()

  const proxyPi = new Proxy(pi, {
    get(target, prop, receiver) {
      if (prop === 'on') {
        return (eventName, handler) => {
          if (eventName === 'tool_result') {
            lspToolResultHandler = handler
            return () => {
              if (lspToolResultHandler === handler) lspToolResultHandler = null
            }
          }
          return target.on(eventName, handler)
        }
      }
      const value = Reflect.get(target, prop, receiver)
      return typeof value === 'function' ? value.bind(target) : value
    },
  })

  piLspExtension(proxyPi)

  async function flushPendingDiagnostics(ctx) {
    if (pendingEdits.size === 0 || !lspToolResultHandler) return null
    const events = [...pendingEdits.values()]
    pendingEdits.clear()

    const results = await Promise.all(
      events.map(ev => Promise.resolve().then(() => lspToolResultHandler(ev, ctx)).catch(err => ({
        content: [...(ev.content || []), { type: 'text', text: `⚠️ LSP batch error: ${err instanceof Error ? err.message : String(err)}` }],
      }))),
    )

    const issues = []
    for (let i = 0; i < events.length; i++) {
      const added = extractAddedText(events[i], results[i])
      if (hasActionableIssues(added)) issues.push(added)
    }
    return issues.length > 0 ? issues.join('\n\n') : null
  }

  pi.on('session_start', () => { pendingEdits.clear() })
  pi.on('before_agent_start', () => { pendingEdits.clear() })

  pi.on('tool_result', (event, ctx) => {
    if (!isEditTool(event)) return undefined
    const file = getFilePath(event, ctx.cwd)
    if (file) pendingEdits.set(file, event)
    return undefined
  })

  pi.on('turn_end', async (event, ctx) => {
    if (event.outcome === 'aborted') {
      pendingEdits.clear()
      return undefined
    }
    const issues = await flushPendingDiagnostics(ctx)
    if (!issues) return undefined
    return {
      entries: [
        ...event.entries,
        {
          type: 'custom_message',
          customType: 'pi-lsp-batch-diagnostics',
          display: true,
          content: issues,
        },
      ],
      continue: event.continue || true,
    }
  })
}
