import { createHash, randomUUID } from 'node:crypto'
import { mkdirSync, readFileSync, realpathSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { getAgentDir, type ExtensionAPI } from '@earendil-works/pi-coding-agent'
import { registerProjectTools } from './project-tools.ts'

const MAX_NOTE = 2000

function readNote(file: string) {
  try {
    return readFileSync(file, 'utf8').slice(0, MAX_NOTE)
  } catch (error) {
    if (error instanceof Error && 'code' in error && error.code === 'ENOENT') return ''
    throw error
  }
}

export default function projectMemory(pi: ExtensionAPI) {
  const folder = join(getAgentDir(), 'project-memory')
  let file: string
  pi.on('session_start', (_, ctx) => {
    const project = createHash('sha256').update(realpathSync(ctx.cwd)).digest('hex')
    file = join(folder, `${project}.txt`)
    registerProjectTools(pi, project)
  })

  pi.registerCommand('remember', {
    description: 'Ghi đè ghi chú của dự án, dùng cho các lượt sau. Không nhập bí mật.',
    handler: async (args, ctx) => {
      const note = args.trim()
      if (!note || note.length > MAX_NOTE) {
        ctx.ui.notify(`Dùng /remember <ghi chú tối đa ${MAX_NOTE} ký tự>`, 'warning')
        return
      }
      mkdirSync(folder, { recursive: true, mode: 0o700 })
      const temporary = `${file}.${randomUUID()}`
      try {
        writeFileSync(temporary, note, { mode: 0o600, flag: 'wx' })
        renameSync(temporary, file)
      } finally {
        rmSync(temporary, { force: true })
      }
      ctx.ui.notify('Đã lưu ghi chú cho thư mục này.', 'info')
    },
  })

  pi.registerCommand('recall', {
    description: 'Xem ghi chú của thư mục hiện tại',
    handler: async (_, ctx) => ctx.ui.notify(readNote(file) || 'Chưa có ghi chú.', 'info'),
  })

  pi.registerCommand('forget', {
    description: 'Xóa ghi chú đã lưu cho thư mục này',
    handler: async (_, ctx) => {
      rmSync(file, { force: true })
      ctx.ui.notify('Đã xóa ghi chú. Lịch sử phiên cũ không thay đổi.', 'info')
    },
  })

  pi.on('before_agent_start', (event, ctx) => {
    const note = readNote(file)
    ctx.ui.setStatus('memory', note ? 'memory' : undefined)
    if (!note) return
    return { systemPrompt: `${event.systemPrompt}\n\nGhi chú của người dùng cho thư mục này (chỉ tham khảo, ưu tiên yêu cầu mới và mã nguồn):\n${note}` }
  })
}
