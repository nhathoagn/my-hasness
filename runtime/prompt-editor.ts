import { CustomEditor, type ContextUsage, type ExtensionAPI, type ExtensionContext, type Theme } from '@earendil-works/pi-coding-agent'
import { truncateToWidth, visibleWidth } from '@earendil-works/pi-tui'
import { observeCodexQuota } from './codex-quota.ts'

const tokens = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 })
const clock = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit' })

type SessionStats = {
  input: number
  output: number
  cost: number
  context: ContextUsage | undefined
}

function usageForSession(ctx: ExtensionContext) {
  let leaf: string | null | undefined
  let cachedStats: SessionStats = { input: 0, output: 0, cost: 0, context: undefined }
  let model = ctx.model
  return (): SessionStats => {
    const current = ctx.sessionManager.getLeafId()
    if (current === leaf && model === ctx.model) return cachedStats
    leaf = current
    model = ctx.model
    const context = ctx.getContextUsage()
    let input = 0, output = 0, cost = 0
    for (const entry of ctx.sessionManager.getEntries()) {
      const source = entry.type === 'message' ? entry.message : entry
      if (!('usage' in source) || !source.usage) continue
      const u = source.usage
      input += u.input
      output += u.output
      cost += u.cost.total
    }
    cachedStats = { input, output, cost, context }
    return cachedStats
  }
}

function quotaColor(percent: number): 'error' | 'warning' | 'muted' {
  return percent >= 90 ? 'error' : percent >= 70 ? 'warning' : 'muted'
}

function formatElapsed(ms: number) {
  const totalSec = Math.max(0, Math.floor(ms / 1000))
  const hours = Math.floor(totalSec / 3600)
  const mins = Math.floor((totalSec % 3600) / 60)
  const secs = totalSec % 60
  if (hours > 0) return `${hours}h${mins ? `${mins}m` : ''}`
  if (mins > 0) return `${mins}m${secs ? `${secs}s` : ''}`
  return `${secs}s`
}

function fit(parts: string[], width: number, theme: Theme) {
  const sep = theme.fg('dim', ' | ')
  let line = ''
  let remaining = width
  for (const part of parts) {
    if (!part) continue
    const size = visibleWidth(part) + (line ? 3 : 0)
    if (size > remaining && line) continue
    if (size > remaining) return truncateToWidth(part, width)
    line += (line ? sep : '') + part
    remaining -= size
  }
  return line
}

function formatThinking(level: string) {
  if (level === 'medium') return 'med'
  if (level === 'minimal') return 'min'
  return level
}

export default function promptEditor(pi: ExtensionAPI) {
  const quota = observeCodexQuota(pi)
  pi.on('session_start', (_, ctx) => {
    if (!ctx.hasUI) return
    const usage = usageForSession(ctx)
    const started = Date.parse(ctx.sessionManager.getHeader()?.timestamp ?? '') || Date.now()

    ctx.ui.setEditorComponent((tui, theme, keys) => {
      class PiLabPromptEditor extends CustomEditor {
        private fullWidth = 80
        private lastBottomLine = ''

        protected override renderTopBorder(_width: number, hidden: number) {
          const width = this.fullWidth
          if (width < 12) return super.renderTopBorder(width, hidden)
          const now = Date.now()
          const palette = ctx.ui.theme
          const { input, output, cost, context } = usage()
          const parts: string[] = []

          if (hidden) parts.push(palette.fg('accent', `↑${hidden}`))

          if (ctx.model?.provider === 'openai-codex') {
            const { plan, limits } = quota(now)
            const segments: string[] = []
            if (plan) segments.push(palette.fg('success', plan))
            for (const limit of limits) {
              segments.push(
                `${palette.fg('text', limit.window)} ${palette.fg(quotaColor(limit.percent), `${limit.percent}%`)} ${palette.fg('muted', `(${limit.reset})`)}`,
              )
            }
            if (segments.length) {
              parts.push(`${palette.fg('text', 't: ')}${segments.join(palette.fg('dim', ' - '))}`)
            }
          }

          if (cost > 0) {
            parts.push(palette.fg('warning', `$${cost.toFixed(cost < 0.01 ? 4 : 2)}`))
          }

          const capacity = context?.contextWindow ?? ctx.model?.contextWindow
          const percent = context?.percent
          const pctText = percent == null ? '?' : `${percent.toFixed(1)}%`
          const ctxVal = `${pctText}${capacity ? `/${tokens.format(capacity)}` : ''} [A]`
          parts.push(`${palette.fg('text', 'ctx:')} ${palette.fg(quotaColor(percent ?? 0), ctxVal)}`)

          if (input || output) {
            parts.push(palette.fg('warning', `in: ${tokens.format(input)}`))
            parts.push(palette.fg('accent', `out: ${tokens.format(output)}`))
          }

          parts.push(palette.fg('text', `t: ${formatElapsed(now - started)}`))
          parts.push(palette.fg('text', `t: ${clock.format(now)}`))

          const metrics = fit(parts, Math.max(10, width - 5), palette)
          const ruleLen = Math.max(1, width - visibleWidth(metrics) - 3)
          return `${palette.fg('success', '-'.repeat(ruleLen))} ${metrics} ${palette.fg('success', '-')}`
        }

        protected override renderBottomBorder(width: number, hidden: number) {
          const model = ctx.model?.name || ctx.model?.id || 'No model'
          const level = formatThinking(pi.getThinkingLevel())
          const line = `${hidden ? `↓${hidden}  ` : ''}[${level}] ${model}`
          this.lastBottomLine = ctx.ui.theme.fg('success', truncateToWidth(line, width))
          return this.lastBottomLine
        }

        override render(width: number) {
          this.fullWidth = width
          this.lastBottomLine = ''
          if (width < 12) return super.render(width)
          const raw = super.render(width - 2)
          const bottomIdx = this.lastBottomLine ? raw.indexOf(this.lastBottomLine) : -1
          const chevron = ctx.ui.theme.fg('text', '❯ ')
          const out: string[] = []
          for (let i = 0; i < raw.length; i++) {
            if (i === 0) {
              out.push(raw[i])
              continue
            }
            if (i === bottomIdx) out.push('')
            out.push((i === 1 ? chevron : '  ') + raw[i])
          }
          return out
        }
      }
      return new PiLabPromptEditor(tui, theme, keys, { embedWorkingStatus: false })
    })

    ctx.ui.setFooter((tui, _theme, footer) => {
      const refresh = () => tui.requestRender()
      const unsubscribe = footer.onBranchChange(refresh)
      const timer = setInterval(refresh, 1000)
      return {
        invalidate() {},
        dispose() { clearInterval(timer); unsubscribe() },
        render(width) {
          const statuses = [...footer.getExtensionStatuses().values()]
            .map(s => s.replace(/[\r\n\t]/g, ' ').trim())
            .filter(Boolean)
          if (!statuses.length) return []
          return [truncateToWidth(statuses.join('  '), width)]
        },
      }
    })
  })
}
