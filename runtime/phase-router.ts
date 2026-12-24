import type { ExtensionAPI } from '@earendil-works/pi-coding-agent'

type ThinkingLevel = ReturnType<ExtensionAPI['getThinkingLevel']>

const PHASE_ROUTES = {
  plan: 'high',
  review: 'high',
  debug: 'medium',
  legacy: 'medium',
  refactor: 'medium',
  ship: 'medium',
  'verify-pw': 'medium',
  code: 'low',
  fast: 'low',
} as const satisfies Record<string, ThinkingLevel>

const COMMAND_PATTERN = /^\/([a-z-]+)(?:\s|$)/

function getRoute(command: string): ThinkingLevel | undefined {
  return (PHASE_ROUTES as Record<string, ThinkingLevel>)[command]
}

function formatRouteTable(current: ThinkingLevel): string {
  const entries = Object.entries(PHASE_ROUTES)
    .map(([cmd, level]) => `/${cmd}→${level}`)
    .join(', ')
  return `Thinking hiện tại: ${current}\nRoutes: ${entries}\nDùng /phase reset để về low.`
}

export default function phaseRouter(pi: ExtensionAPI): void {
  pi.on('input', (event, ctx) => {
    const match = event.text.trim().match(COMMAND_PATTERN)
    const command = match?.[1]
    if (!command) return { action: 'continue' }

    const target = getRoute(command)
    if (!target) return { action: 'continue' }

    if (pi.getThinkingLevel() !== target) {
      pi.setThinkingLevel(target)
    }
    ctx.ui.setStatus('phase', `${command}:${target}`)
    ctx.ui.notify(`Phase /${command} → thinking: ${target}`, 'info')
    return { action: 'continue' }
  })

  pi.registerCommand('phase', {
    description: 'Xem bảng định tuyến thinking theo workflow hoặc /phase reset về low',
    handler: async (args, ctx) => {
      if (args.trim() === 'reset') {
        pi.setThinkingLevel('low')
        ctx.ui.setStatus('phase', undefined)
        ctx.ui.notify('Đã đặt lại thinking: low', 'info')
        return
      }
      ctx.ui.notify(formatRouteTable(pi.getThinkingLevel()), 'info')
    },
  })
}
