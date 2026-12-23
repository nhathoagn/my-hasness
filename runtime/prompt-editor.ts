import { basename } from 'node:path'
import { CustomEditor, type ContextUsage, type ExtensionAPI, type ExtensionContext, type Theme } from '@earendil-works/pi-coding-agent'
import { truncateToWidth, visibleWidth } from '@earendil-works/pi-tui'
import { observeCodexQuota } from './codex-quota.ts'

const tokens = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 })
const time = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit' })

function usageForSession(ctx: ExtensionContext) {
  let leaf: string | null | undefined
  let stats: string[] = []
  let context: ContextUsage | undefined
  let model = ctx.model
  return () => {
    const current = ctx.sessionManager.getLeafId()
    if (current === leaf && model === ctx.model) return { stats, context }
    leaf = current
    model = ctx.model
    context = ctx.getContextUsage()
    let input = 0, output = 0, cached = 0, cost = 0
    for (const entry of ctx.sessionManager.getEntries()) {
      const source = entry.type === 'message' ? entry.message : entry
      if (!('usage' in source) || !source.usage) continue
      const usage = source.usage
      input += usage.input
      output += usage.output
      cached += usage.cacheRead
      cost += usage.cost.total
    }
    stats = []
    if (input || output || cached) stats.push(`in:${tokens.format(input)}`, `out:${tokens.format(output)}`)
    if (cached) stats.push(`cache:${tokens.format(cached)}`)
    if (cost) stats.push(`~$${cost.toFixed(cost < 0.01 ? 4 : 2)}`)
    return { stats, context }
  }
}

function pressure(theme: Theme, percent: number, text: string) {
  return theme.fg(percent >= 90 ? 'error' : percent >= 80 ? 'warning' : percent >= 60 ? 'accent' : 'text', text)
}

function fit(parts: string[], width: number, theme: Theme) {
  const separator = theme.fg('dim', ' │ ')
  let line = ''
  let remaining = width
  for (const part of parts) {
    if (!part) continue
    const size = visibleWidth(part) + (line ? 3 : 0)
    if (size > remaining && line) continue
    if (size > remaining) return truncateToWidth(part, width)
    line += (line ? separator : '') + part
    remaining -= size
  }
  return line
}

export default function promptEditor(pi: ExtensionAPI) {
  const quota = observeCodexQuota(pi)
  pi.on('session_start', (_, ctx) => {
    if (!ctx.hasUI) return
    const usage = usageForSession(ctx)
    const started = Date.parse(ctx.sessionManager.getHeader()?.timestamp ?? '') || Date.now()
    const project = basename(ctx.cwd)
    const edge = (text: string) => ctx.ui.theme.fg('dim', text)
    ctx.ui.setEditorComponent((tui, theme, keys) => {
      class PiLabPromptEditor extends CustomEditor {
        protected override renderTopBorder(width: number, hidden: number) {
          if (width < 3) return super.renderTopBorder(width, hidden)
          const now = Date.now()
          const { stats, context } = usage()
          const palette = ctx.ui.theme
          const capacity = context?.contextWindow ?? ctx.model?.contextWindow
          const percent = context?.percent
          const value = percent == null ? '?' : `${percent.toFixed(1)}%`
          const label = `ctx:${value}${capacity ? `/${tokens.format(capacity)}` : ''}`
          const parts = [pressure(palette, percent ?? 0, label)]
          if (hidden) parts.unshift(`↑${hidden}`)
          if (ctx.model?.provider === 'openai-codex') {
            const { plan, limits } = quota(now)
            for (const limit of limits) parts.push(pressure(palette, limit.percent, limit.text))
            if (plan) parts.push(palette.fg('accent', plan))
          }
          for (const stat of stats) parts.push(palette.fg(stat.startsWith('out:') ? 'accent' : 'warning', stat))
          parts.push(`${Math.max(0, Math.floor((now - started) / 60000))}m`, time.format(now))
          const line = fit(parts, width - 2, palette)
          return palette.fg('accent', '─'.repeat(Math.max(0, width - visibleWidth(line) - 1))) + ' ' + line
        }

        protected override renderBottomBorder(width: number, hidden: number) {
          const model = ctx.model?.name || ctx.model?.id || 'No model'
          const line = `${hidden ? `↓${hidden}  ` : ''}[${pi.getThinkingLevel()}] ${model}`
          return ctx.ui.theme.fg('accent', truncateToWidth(line, width))
        }

        override render(width: number) {
          if (width < 10) return super.render(width)
          const inner = width - 4
          const lines = super.render(inner)
          return lines.map((line, i) => {
            const left = i === 0 ? edge('╭─') : edge('│') + (i === 1 ? ctx.ui.theme.fg('accent', '❯') : ' ')
            const right = i === 0 ? edge('─╮') : edge(' │')
            return left + line + ' '.repeat(Math.max(0, inner - visibleWidth(line))) + right
          })
        }
      }
      return new PiLabPromptEditor(tui, theme, keys, { embedWorkingStatus: false })
    })

    ctx.ui.setFooter((tui, theme, footer) => {
      const refresh = () => tui.requestRender()
      const unsubscribe = footer.onBranchChange(refresh)
      const timer = setInterval(refresh, 30000)
      return {
        invalidate() {},
        dispose() { clearInterval(timer); unsubscribe() },
        render(width) {
          const state = !ctx.model ? theme.fg('warning', '○ No model') : ctx.isIdle() ? theme.fg('success', '● Ready') : theme.fg('accent', '● Working')
          if (width < 10) return [truncateToWidth(state, width)]
          const parts = [state, ...footer.getExtensionStatuses().values(), footer.getGitBranch() ?? '', project, ctx.model?.provider ?? '']
          const line = fit(parts.map(part => part.replace(/[\r\n\t]/g, ' ')), width - 4, theme)
          return [edge('╰─') + line + edge('─'.repeat(width - visibleWidth(line) - 3) + '╯')]
        },
      }
    })
  })
}
