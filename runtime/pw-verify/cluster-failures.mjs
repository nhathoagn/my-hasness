#!/usr/bin/env node
import { readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'

const ANSI_RE = /\u001b\[[0-9;]*m/g
const ISO_TS_RE = /\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z?/g
const UUID_RE = /\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/gi
const HEX_RE = /\b[0-9a-f]{12,64}\b/gi
const MS_RE = /\b\d+(?:\.\d+)?\s*ms\b/gi
const ABS_PATH_RE = /(?:\/[A-Za-z0-9._-]+){2,}\//g
const FRAME_RE = /([A-Za-z0-9_./-]+\.(?:spec|test|e2e|ts|tsx|js|jsx|mjs|cjs)):(\d+)(?::\d+)?/
const MAX_SAMPLE_ERROR = 600

function parseArgs(argv) {
  const opts = { input: null, out: null }
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]
    if (arg === '--out' && argv[i + 1]) opts.out = resolve(argv[++i])
    else if (!opts.input && !arg.startsWith('-')) opts.input = resolve(arg)
  }
  return opts
}

function stripAnsi(text) {
  return String(text || '').replace(ANSI_RE, '')
}

function normalizeMessage(raw) {
  return stripAnsi(raw)
    .split('\n')
    .slice(0, 3)
    .join(' ')
    .replace(ISO_TS_RE, '<TS>')
    .replace(UUID_RE, '<UUID>')
    .replace(HEX_RE, '<HEX>')
    .replace(MS_RE, '<MS>')
    .replace(ABS_PATH_RE, '<PATH>/')
    .replace(/\s+/g, ' ')
    .trim()
}

function extractTopFrame(errorObj) {
  if (errorObj?.location?.file) {
    return `${errorObj.location.file}:${errorObj.location.line ?? 0}`
  }
  const stack = stripAnsi(errorObj?.stack || errorObj?.message || '')
  const match = stack.match(FRAME_RE)
  return match ? `${match[1]}:${match[2]}` : 'unknown'
}

function findAttachmentPath(attachments, matchFn) {
  if (!Array.isArray(attachments)) return null
  const found = attachments.find(matchFn)
  return found?.path || null
}

function isFailedStatus(status) {
  return status === 'failed' || status === 'timedOut' || status === 'interrupted'
}

function isPassedStatus(status) {
  return status === 'passed'
}

function walkSuites(suites, parentTitles, visitor) {
  if (!Array.isArray(suites)) return
  for (const suite of suites) {
    const titles = suite.title ? [...parentTitles, suite.title] : parentTitles
    if (Array.isArray(suite.specs)) {
      for (const spec of suite.specs) {
        const file = spec.file || suite.file || 'unknown'
        const line = spec.line ?? 0
        const titlePath = [...titles, spec.title].filter(Boolean)
        const tests = Array.isArray(spec.tests) ? spec.tests : []
        for (const test of tests) {
          visitor({ file, line, titlePath, test })
        }
      }
    }
    walkSuites(suite.suites, titles, visitor)
  }
}

function buildClusters(report) {
  const clusterMap = new Map()
  let totalTests = 0
  let failedCount = 0
  let flakyCount = 0

  walkSuites(report.suites, [], ({ file, line, titlePath, test }) => {
    totalTests += 1
    const results = Array.isArray(test.results) ? test.results : []
    if (results.length === 0) return

    const finalResult = results[results.length - 1]
    const hadEarlierFailure = results.slice(0, -1).some(r => isFailedStatus(r.status))
    if (hadEarlierFailure && isPassedStatus(finalResult.status)) {
      flakyCount += 1
      return
    }
    if (!isFailedStatus(finalResult.status)) return

    failedCount += 1
    const primaryError = finalResult.error || (Array.isArray(finalResult.errors) ? finalResult.errors[0] : null)
    const rawMessage = stripAnsi(primaryError?.message || primaryError?.stack || finalResult.status)
    const normalized = normalizeMessage(rawMessage)
    const topFrame = extractTopFrame(primaryError)
    const signature = `${normalized} @ ${topFrame}`
    const title = titlePath.join(' > ')
    const caseId = `${file} :: ${title}`

    const entry = {
      caseId,
      title,
      file,
      line,
      status: finalResult.status,
      screenshotPath: findAttachmentPath(finalResult.attachments, a => a?.contentType?.startsWith('image/')),
      tracePath: findAttachmentPath(finalResult.attachments, a => a?.name === 'trace' || a?.contentType === 'application/zip'),
    }

    let cluster = clusterMap.get(signature)
    if (!cluster) {
      cluster = {
        signature,
        sampleError: rawMessage.slice(0, MAX_SAMPLE_ERROR),
        representative: entry,
        affectedCases: [],
      }
      clusterMap.set(signature, cluster)
    }
    cluster.affectedCases.push(entry)
  })

  const clusters = [...clusterMap.values()]
    .sort((a, b) => b.affectedCases.length - a.affectedCases.length)
    .map((cluster, idx) => ({
      id: `C${idx + 1}`,
      count: cluster.affectedCases.length,
      signature: cluster.signature,
      sampleError: cluster.sampleError,
      representative: cluster.representative,
      affectedCases: cluster.affectedCases,
    }))

  return { totalTests, failedCount, flakyCount, clusterCount: clusters.length, clusters }
}

function escapeCell(text) {
  return String(text || '').replaceAll('|', '\\|').replaceAll('\n', ' ')
}

function formatMarkdown(triage) {
  const lines = [
    `## Playwright Failure Triage`,
    `- Total: ${triage.totalTests} | Failed: ${triage.failedCount} | Flaky: ${triage.flakyCount} | Clusters: ${triage.clusterCount}`,
    '',
  ]
  if (triage.clusters.length === 0) {
    lines.push('No failed cases.')
    return lines.join('\n')
  }
  lines.push('| ID | Count | Signature | Representative |')
  lines.push('| --- | ---: | --- | --- |')
  for (const c of triage.clusters) {
    const rep = `${c.representative.file}:${c.representative.line} (${c.representative.title})`
    lines.push(`| ${c.id} | ${c.count} | \`${escapeCell(c.signature.slice(0, 120))}\` | ${escapeCell(rep.slice(0, 100))} |`)
  }
  return lines.join('\n')
}

function main() {
  const opts = parseArgs(process.argv.slice(2))
  if (!opts.input) {
    process.stderr.write('Usage: cluster-failures.mjs <pw-report.json> [--out <triage.json>]\n')
    process.exit(2)
  }
  const report = JSON.parse(readFileSync(opts.input, 'utf8'))
  const triage = buildClusters(report)
  if (opts.out) {
    writeFileSync(opts.out, `${JSON.stringify(triage, null, 2)}\n`, 'utf8')
  }
  process.stdout.write(`${formatMarkdown(triage)}\n`)
}

main()
