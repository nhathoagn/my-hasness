import { lstatSync, mkdirSync, readFileSync, realpathSync, rmdirSync } from 'node:fs'
import { join } from 'node:path'
import { Type } from 'typebox'

const replacement = Type.Object({
  oldText: Type.String({ minLength: 1, maxLength: 65536 }),
  newText: Type.String({ maxLength: 65536 }),
})
const file = Type.Object({
  path: Type.String({ minLength: 1, maxLength: 512 }),
  edits: Type.Array(replacement, { minItems: 1, maxItems: 64 }),
})

function source(root, path) {
  if (!/^(?:[\w-][\w@.-]*\/)*[\w-][\w.-]*\.tsx?$/.test(path) || path.split('/').includes('node_modules')) {
    throw new Error(`Expected a relative TypeScript source path: ${path}`)
  }
  const target = join(root, path)
  const stat = lstatSync(target)
  if (!stat.isFile() || stat.nlink !== 1 || stat.size > 524288 || realpathSync(target) !== target) {
    throw new Error(`Unsafe or large target: ${path}`)
  }
  const text = readFileSync(target, 'utf8')
  if (/[\r\0\uFFFD\uFEFF]/.test(text)) throw new Error(`Expected UTF-8 LF source: ${path}`)
  return text
}

function plan(root, { path, edits }) {
  const before = source(root, path)
  const spans = edits.map(({ oldText, newText }) => {
    const start = before.indexOf(oldText)
    if (start < 0 || start !== before.lastIndexOf(oldText) || /[\r\0\uFFFD\uFEFF]/.test(newText)) {
      throw new Error(`Expected one exact match and LF replacement: ${path}: ${oldText.slice(0, 100)}`)
    }
    return { start, end: start + oldText.length, newText }
  }).sort((a, b) => a.start - b.start)
  let cursor = 0
  let after = ''
  for (const { start, end, newText } of spans) {
    if (start < cursor) throw new Error(`Overlapping edits: ${path}`)
    after += before.slice(cursor, start) + newText
    cursor = end
  }
  after += before.slice(cursor)
  if (!after || after === before || Buffer.byteLength(after) > 524288) throw new Error(`Invalid result: ${path}`)
  return { path, before, after, edits }
}

export default function batchEdit(pi) {
  if (process.env.PI_LAB_BATCH !== '1') return
  pi.registerTool({
    name: 'multi_edit', label: 'Batch edit', executionMode: 'sequential',
    description: 'Batch native edit across existing relative .ts/.tsx files (UTF-8 LF). Unique exact oldText per original file. Best-effort rollback on failure.',
    promptGuidelines: ['For multiple files prefer one multi_edit call over separate edit calls. Group all replacements by path.'],
    parameters: Type.Object({ files: Type.Array(file, { minItems: 1, maxItems: 24 }) }, { additionalProperties: false }),
    async execute(_id, { files }, signal, _update, ctx) {
      const root = realpathSync(ctx.cwd)
      const lock = join(root, '.git', 'pi-batch.lock')
      if (!lstatSync(join(root, '.git')).isDirectory()) throw new Error('Use a dedicated clone')
      mkdirSync(lock)
      const attempted = []
      const results = []
      const notices = []
      let clean = 0
      try {
        const paths = files.map(f => f.path)
        if (new Set(paths.map(p => p.toLowerCase())).size !== files.length) throw new Error('Duplicate target')
        const plans = files.map(f => plan(root, f))
        for (const item of plans) {
          signal?.throwIfAborted()
          const { path, before, after, edits } = item
          if (source(root, path) !== before) throw new Error(`Concurrent change: ${path}`)
          attempted.push(item)
          const { result, isError } = await ctx.executeTool('edit', { path, edits }, { signal })
          if (isError) throw new Error(`${path}: ${result.content.map(c => c.text).join('\n')}`)
          if (source(root, path) !== after) throw new Error(`Unexpected result: ${path}`)
          results.push(result.details)
          for (const block of result.content) {
            if (block.type === 'text' && block.text === `Successfully replaced ${edits.length} block(s) in ${path}.`) continue
            if (block.type === 'text' && /^LSP diagnostics:\s+✅ typescript: no diagnostics$/u.test(block.text)) {
              clean++
              continue
            }
            notices.push({ type: 'text', text: `${path}:` }, block)
          }
        }
        const summary = `Edited: ${paths.join(', ')}${clean ? `\nTypeScript: ${clean} clean` : ''}`
        return { content: [{ type: 'text', text: summary }, ...notices], details: results }
      } catch (error) {
        const failures = []
        for (const { path, before, after } of attempted.reverse()) {
          try {
            const current = source(root, path)
            if (current === before) continue
            if (current !== after) throw new Error('Content changed; left untouched')
            const undo = await ctx.executeTool('edit', { path, edits: [{ oldText: after, newText: before }] })
            if (undo.isError || source(root, path) !== before) throw new Error(undo.result.content.map(c => c.text).join('\n'))
          } catch (reason) {
            failures.push(`${path}: ${reason}`)
          }
        }
        if (failures.length) throw new Error(`${error}\nRecovery required: ${failures.join('\n')}`)
        throw error
      } finally {
        rmdirSync(lock)
      }
    },
  })
}
