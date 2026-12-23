import {
  createBashToolDefinition,
  createEditToolDefinition,
  createGrepToolDefinition,
  createReadToolDefinition,
  createWriteToolDefinition,
  type EditToolDetails,
  type ExtensionAPI,
  type Theme,
} from '@earendil-works/pi-coding-agent'
import { Text } from '@earendil-works/pi-tui'

function firstText(content: readonly { type: string; text?: string }[] | undefined): string {
  if (!content) return ''
  const parts: string[] = []
  for (const block of content) {
    if (block.type === 'text' && typeof block.text === 'string' && block.text) parts.push(block.text)
  }
  return parts.join('\n')
}

function firstLine(text: string, maxLen = 80): string {
  const line = text.split('\n')[0]?.trim() ?? ''
  return line.length > maxLen ? `${line.slice(0, maxLen - 3)}...` : line
}

function countDiffStats(diff: string): { added: number; removed: number } {
  let added = 0
  let removed = 0
  for (const line of diff.split('\n')) {
    if (line.startsWith('+') && !line.startsWith('+++')) added++
    else if (line.startsWith('-') && !line.startsWith('---')) removed++
  }
  return { added, removed }
}

function statusLine(theme: Theme, isError: boolean, label: string, target: string, extra?: string): Text {
  const mark = isError ? theme.fg('error', '!') : theme.fg('success', '+')
  const tail = extra ? ` ${theme.fg('dim', extra)}` : ''
  return new Text(`${mark} ${theme.fg('muted', label)} ${theme.fg('text', target)}${tail}`, 0, 0)
}

function callLine(theme: Theme, label: string, target: string, extra?: string): Text {
  const tail = extra ? ` ${theme.fg('dim', extra)}` : ''
  return new Text(`${theme.fg('dim', '>')} ${theme.fg('accent', label)} ${theme.fg('text', target)}${tail}`, 0, 0)
}

function expandedText(theme: Theme, header: string, body: string): Text {
  if (!body.trim()) return new Text(header, 0, 0)
  return new Text(`${header}\n${theme.fg('toolOutput', body)}`, 0, 0)
}

export default function ompTui(pi: ExtensionAPI) {
  pi.on('session_start', (_event, ctx) => {
    if (!ctx.hasUI) return
    ctx.ui.setHiddenThinkingLabel('Thinking... (ctrl+t)')
    ctx.ui.setWorkingIndicator({
      frames: ['-', '\\', '|', '/'].map(frame => ctx.ui.theme.fg('success', frame)),
      intervalMs: 110,
    })
    ctx.ui.setWorkingMessage(ctx.ui.theme.fg('muted', 'Working...'))
  })

  pi.on('agent_start', (_event, ctx) => {
    if (ctx.hasUI) ctx.ui.setWorkingMessage(ctx.ui.theme.fg('muted', 'Working...'))
  })

  pi.on('tool_call', (event, ctx) => {
    if (ctx.hasUI && event.toolName) {
      ctx.ui.setWorkingMessage(ctx.ui.theme.fg('muted', `Running ${event.toolName}...`))
    }
  })

  pi.on('tool_result', (_event, ctx) => {
    if (ctx.hasUI) ctx.ui.setWorkingMessage(ctx.ui.theme.fg('muted', 'Working...'))
  })

  if (!process.stdout.isTTY) return
  if (process.env.PI_LAB_BRAID === '1' || process.env.PI_LAB_SANDBOX === '1') return
  const cwd = process.cwd()

  const readTool = createReadToolDefinition(cwd)
  pi.registerTool({
    ...readTool,
    renderShell: 'self',
    renderCall(args, theme) {
      const extra = args.offset ? `:${args.offset}` : undefined
      return callLine(theme, 'read', args.path, extra)
    },
    renderResult(result, { expanded, isPartial }, theme) {
      if (isPartial) return new Text(theme.fg('dim', '... read'), 0, 0)
      const isError = Boolean((result as { isError?: boolean }).isError)
      const text = firstText(result.content)
      if (!expanded && !isError) {
        const lines = text ? text.split('\n').length : 0
        return statusLine(theme, false, 'read', lines ? `${lines} lines` : 'ok')
      }
      const head = isError ? theme.fg('error', '! read') : theme.fg('success', '+ read')
      return expandedText(theme, head, text)
    },
  })

  const grepTool = createGrepToolDefinition(cwd)
  pi.registerTool({
    ...grepTool,
    renderShell: 'self',
    renderCall(args, theme) {
      const extra = args.path ? `in ${args.path}` : undefined
      return callLine(theme, 'grep', args.pattern, extra)
    },
    renderResult(result, { expanded, isPartial }, theme) {
      if (isPartial) return new Text(theme.fg('dim', '... grep'), 0, 0)
      const text = firstText(result.content)
      const lines = text.trim() ? text.trim().split('\n').length : 0
      const isError = Boolean((result as { isError?: boolean }).isError)
      if (!expanded && !isError) {
        return statusLine(theme, false, 'grep', `(${lines} lines)`)
      }
      const head = isError ? theme.fg('error', '! grep') : theme.fg('success', '+ grep')
      return expandedText(theme, head, text)
    },
  })

  const editTool = createEditToolDefinition(cwd)
  pi.registerTool({
    ...editTool,
    renderShell: 'self',
    renderCall(args, theme) {
      const count = Array.isArray(args.edits) ? args.edits.length : 1
      return callLine(theme, 'edit', args.path, `(${count} ${count === 1 ? 'edit' : 'edits'})`)
    },
    renderResult(result, { expanded, isPartial }, theme) {
      if (isPartial) return new Text(theme.fg('dim', '... edit'), 0, 0)
      const details = result.details as EditToolDetails | undefined
      const isError = Boolean((result as { isError?: boolean }).isError)
      if (isError) return expandedText(theme, theme.fg('error', '! edit'), firstText(result.content))
      if (details?.diff) {
        const { added, removed } = countDiffStats(details.diff)
        const stat = `(+${added}/-${removed})`
        if (!expanded) return statusLine(theme, false, 'edit', stat)
        return expandedText(theme, `${theme.fg('success', '+ edit')} ${theme.fg('dim', stat)}`, details.diff)
      }
      if (!expanded) return statusLine(theme, false, 'edit', 'ok')
      return expandedText(theme, theme.fg('success', '+ edit'), firstText(result.content))
    },
  })

  const writeTool = createWriteToolDefinition(cwd)
  pi.registerTool({
    ...writeTool,
    renderShell: 'self',
    renderCall(args, theme) {
      return callLine(theme, 'write', args.path)
    },
    renderResult(result, { expanded, isPartial }, theme) {
      if (isPartial) return new Text(theme.fg('dim', '... write'), 0, 0)
      const isError = Boolean((result as { isError?: boolean }).isError)
      if (!expanded && !isError) return statusLine(theme, false, 'write', 'ok')
      const head = isError ? theme.fg('error', '! write') : theme.fg('success', '+ write')
      return expandedText(theme, head, firstText(result.content))
    },
  })

  const bashTool = createBashToolDefinition(cwd)
  pi.registerTool({
    ...bashTool,
    renderShell: 'self',
    renderCall(args, theme) {
      return callLine(theme, '$', firstLine(args.command))
    },
    renderResult(result, { expanded, isPartial }, theme) {
      if (isPartial) return new Text(theme.fg('dim', '... $'), 0, 0)
      const isError = Boolean((result as { isError?: boolean }).isError)
      if (!expanded && !isError) return statusLine(theme, false, '$', 'ok')
      const head = isError ? theme.fg('error', '! $') : theme.fg('success', '+ $')
      return expandedText(theme, head, firstText(result.content))
    },
  })
}
