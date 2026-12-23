import { uuidv7 } from '@earendil-works/pi-ai'
import { convertToLlm, serializeConversation } from '@earendil-works/pi-coding-agent'

const MIN_TOKENS_FOR_CHUNKING = 120_000
const CHUNK_CHAR_LIMIT = 240_000

function splitIntoChunks(text, maxChars) {
  if (text.length <= maxChars) return [text]
  const chunks = []
  let start = 0
  while (start < text.length) {
    let end = Math.min(start + maxChars, text.length)
    if (end < text.length) {
      const nl = text.lastIndexOf('\n', end)
      if (nl > start + Math.floor(maxChars * 0.5)) end = nl + 1
    }
    chunks.push(text.slice(start, end))
    start = end
  }
  return chunks
}

function extractText(content) {
  return (content || [])
    .filter(c => c && c.type === 'text' && typeof c.text === 'string')
    .map(c => c.text)
    .join('\n')
    .trim()
}

export default function chunkedCompaction(pi) {
  pi.on('session_before_compact', async (event, ctx) => {
    const { preparation, customInstructions, signal } = event
    const { messagesToSummarize, turnPrefixMessages, tokensBefore, firstKeptEntryId, previousSummary } = preparation
    if (!firstKeptEntryId || tokensBefore < MIN_TOKENS_FOR_CHUNKING) return
    const model = ctx.model
    if (!model) return

    const allMessages = [...(messagesToSummarize || []), ...(turnPrefixMessages || [])]
    if (!allMessages.length) return
    const text = serializeConversation(convertToLlm(allMessages))
    const chunks = splitIntoChunks(text, CHUNK_CHAR_LIMIT)
    if (chunks.length <= 1) return

    let running = previousSummary || ''
    const totalUsage = {
      input: 0, output: 0, cacheRead: 0, cacheWrite: 0, totalTokens: 0,
      cost: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0, total: 0 },
    }
    const focus = customInstructions ? `\nAdditional focus: ${customInstructions}` : ''

    try {
      for (let i = 0; i < chunks.length; i++) {
        if (signal?.aborted) return
        const prevBlock = running ? `<previous-summary>\n${running}\n</previous-summary>\n\n` : ''
        const prompt = `${prevBlock}Update a concise structured session summary using chunk ${i + 1}/${chunks.length} of the conversation below. Preserve exact IDs, codes, file paths, decisions, errors, and next steps. Ignore repetitive filler records. Do NOT echo raw logs.${focus}\n\n<chunk>\n${chunks[i]}\n</chunk>`
        const response = await ctx.modelRegistry.complete(
          model,
          {
            messages: [{
              role: 'user',
              content: [{ type: 'text', text: prompt }],
              timestamp: Date.now(),
            }],
          },
          { maxTokens: 4096, signal, cacheRetention: 'none', sessionId: uuidv7() },
        )
        if (response.stopReason === 'error' || response.stopReason === 'length') {
          ctx.ui?.notify?.(`Chunked compaction stopped (${response.stopReason}) at chunk ${i + 1}/${chunks.length}; falling back.`, 'warning')
          return
        }
        const next = extractText(response.content)
        if (!next) return
        running = next
        if (response.usage) {
          totalUsage.input += response.usage.input || 0
          totalUsage.output += response.usage.output || 0
          totalUsage.cacheRead += response.usage.cacheRead || 0
          totalUsage.cacheWrite += response.usage.cacheWrite || 0
          totalUsage.totalTokens += response.usage.totalTokens || 0
        }
      }
      if (!running) return
      return {
        compaction: {
          summary: running,
          firstKeptEntryId,
          tokensBefore,
          usage: totalUsage,
        },
      }
    } catch (error) {
      if (!signal?.aborted) {
        ctx.ui?.notify?.(`Chunked compaction failed: ${error instanceof Error ? error.message : String(error)}`, 'warning')
      }
      return
    }
  })
}
