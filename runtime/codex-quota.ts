import type { ExtensionAPI } from '@earendil-works/pi-coding-agent'

type Window = { percent: number; minutes: number; reset: number }

function readWindow(value: unknown): Window | undefined {
  if (!value || typeof value !== 'object' || !('used_percent' in value) || !('window_minutes' in value) || !('reset_at' in value)) return
  const { used_percent: percent, window_minutes: minutes, reset_at: reset } = value
  if (typeof percent !== 'number' || !(percent >= 0 && percent <= 100)) return
  if (typeof minutes !== 'number' || !Number.isSafeInteger(minutes) || minutes <= 0) return
  if (typeof reset !== 'number' || !Number.isSafeInteger(reset) || reset <= 0) return
  return { percent, minutes, reset }
}

function duration(minutes: number) {
  if (minutes < 60) return `${minutes}m`
  const days = Math.floor(minutes / 1440)
  const hours = Math.floor(minutes / 60) % 24
  if (days) return `${days}d${hours ? ` ${hours}h` : ''}`
  return `${hours}h${minutes % 60 ? ` ${minutes % 60}m` : ''}`
}

export function observeCodexQuota(pi: ExtensionAPI) {
  let plan = ''
  let windows: Window[] = []
  function update(primary: unknown, secondary: unknown) {
    const next = [readWindow(primary), readWindow(secondary)].filter(w => w !== undefined)
    if (next.length) windows = next
  }

  pi.on('after_provider_response', ({ headers }, ctx) => {
    if (ctx.model?.provider !== 'openai-codex') return
    function fromHeaders(key: string) {
      const prefix = `x-codex-${key}`
      return {
        used_percent: Number.parseFloat(headers[`${prefix}-used-percent`]),
        window_minutes: Number(headers[`${prefix}-window-minutes`]),
        reset_at: Number(headers[`${prefix}-reset-at`]),
      }
    }
    update(fromHeaders('primary'), fromHeaders('secondary'))
  })

  pi.on('provider_stream_event', ({ provider, data }) => {
    if (provider !== 'openai-codex' || !data || typeof data !== 'object' || !('type' in data) || data.type !== 'codex.rate_limits') return
    if ('plan_type' in data && typeof data.plan_type === 'string' && /^[a-z0-9_-]{1,32}$/i.test(data.plan_type)) plan = data.plan_type
    if (!('rate_limits' in data)) return
    const limits = data.rate_limits
    if (!limits || typeof limits !== 'object') return
    update('primary' in limits ? limits.primary : undefined, 'secondary' in limits ? limits.secondary : undefined)
  })

  pi.on('session_start', () => { plan = ''; windows = [] })
  return (now: number) => ({
    plan,
    limits: windows.filter(w => w.reset * 1000 > now).map(w => {
      const window = duration(w.minutes)
      const reset = duration(Math.ceil((w.reset * 1000 - now) / 60000))
      return {
        window,
        percent: w.percent,
        reset,
        text: `${window} ${w.percent}% (${reset})`,
      }
    }),
  })
}
