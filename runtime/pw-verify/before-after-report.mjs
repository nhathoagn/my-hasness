#!/usr/bin/env node
import { spawnSync } from 'node:child_process'
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, extname, join, resolve } from 'node:path'

const ANSI_RE = /\u001b\[[0-9;]*m/g

function parseArgs(argv) {
  const opts = {
    before: null,
    after: null,
    out: null,
    cwd: process.cwd(),
    title: 'Playwright Before / After Report',
  }
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]
    if (arg === '--before' && argv[i + 1]) opts.before = resolve(argv[++i])
    else if (arg === '--after' && argv[i + 1]) opts.after = resolve(argv[++i])
    else if (arg === '--out' && argv[i + 1]) opts.out = resolve(argv[++i])
    else if (arg === '--cwd' && argv[i + 1]) opts.cwd = resolve(argv[++i])
    else if (arg === '--title' && argv[i + 1]) opts.title = argv[++i]
  }
  return opts
}

function stripAnsi(text) {
  return String(text || '').replace(ANSI_RE, '')
}

function isPassed(status) {
  return status === 'passed' || status === 'expected'
}

function sanitizeSlug(text) {
  return String(text || 'case')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80) || 'case'
}

function pickScreenshot(attachments, preferredName) {
  if (!Array.isArray(attachments)) return null
  const preferred = attachments.find(a => a?.name === preferredName && (a.path || a.body))
  if (preferred) return preferred
  return attachments.find(
    a => (a?.contentType === 'image/png' || a?.contentType === 'image/jpeg') && (a.path || a.body),
  ) || null
}

function walkSuites(suites, parentTitles, visitor) {
  if (!Array.isArray(suites)) return
  for (const suite of suites) {
    const titles = suite.title ? [...parentTitles, suite.title] : parentTitles
    if (Array.isArray(suite.specs)) {
      for (const spec of suite.specs) {
        const file = spec.file || suite.file || 'unknown'
        const titlePath = [...titles, spec.title].filter(Boolean)
        const tests = Array.isArray(spec.tests) ? spec.tests : []
        for (const test of tests) {
          visitor({ file, titlePath, test })
        }
      }
    }
    walkSuites(suite.suites, titles, visitor)
  }
}

function parseReport(reportPath, phase) {
  const raw = JSON.parse(readFileSync(reportPath, 'utf8'))
  const baseDir = dirname(reportPath)
  const cases = new Map()
  const preferredName = `evidence-${phase}`

  walkSuites(raw.suites, [], ({ file, titlePath, test }) => {
    const results = Array.isArray(test.results) ? test.results : []
    const finalResult = results[results.length - 1]
    if (!finalResult) return

    const title = titlePath.join(' > ')
    const caseId = `${file} :: ${title}`
    const primaryError = finalResult.error || (Array.isArray(finalResult.errors) ? finalResult.errors[0] : null)
    const errorText = primaryError ? stripAnsi(primaryError.message || primaryError.stack || '').slice(0, 600) : ''
    const screenshot = pickScreenshot(finalResult.attachments, preferredName)

    cases.set(caseId, {
      caseId,
      file,
      title,
      status: finalResult.status || 'unknown',
      passed: isPassed(finalResult.status),
      durationMs: finalResult.duration ?? 0,
      error: errorText,
      screenshot,
      baseDir,
    })
  })
  return cases
}

function persistScreenshot(entry, phase, slug, outDir) {
  const att = entry?.screenshot
  if (!att) return null
  const ext = att.contentType === 'image/jpeg' ? '.jpg' : (att.path ? extname(att.path) || '.png' : '.png')
  const relPath = `assets/${phase}/${slug}${ext}`
  const dest = join(outDir, relPath)
  mkdirSync(dirname(dest), { recursive: true })

  if (att.path) {
    const src = resolve(entry.baseDir, att.path)
    const direct = existsSync(att.path) ? att.path : (existsSync(src) ? src : null)
    if (direct) {
      copyFileSync(direct, dest)
      return relPath
    }
  }
  if (typeof att.body === 'string' && att.body.length > 0) {
    writeFileSync(dest, Buffer.from(att.body, 'base64'))
    return relPath
  }
  return null
}

function classifyPair(before, after) {
  if (before && after) {
    if (!before.passed && after.passed) return 'fixed'
    if (!before.passed && !after.passed) return 'still_failing'
    if (before.passed && !after.passed) return 'regression'
    return 'passed'
  }
  if (before) return 'only_before'
  return 'only_after'
}

function readGitDiffStat(cwd) {
  const res = spawnSync('git', ['diff', '--stat'], { cwd, encoding: 'utf8', timeout: 10_000 })
  if (res.status !== 0) return ''
  return (res.stdout || '').trim()
}

function escapeHtml(text) {
  return String(text || '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
}

function buildHtml(title, counts, pairs, diffStat) {
  const cards = pairs.map(pair => {
    const beforeImg = pair.beforeImage
      ? `<img src="${escapeHtml(pair.beforeImage)}" alt="Before" class="shot" data-zoom="1">`
      : '<div class="empty">No screenshot</div>'
    const afterImg = pair.afterImage
      ? `<img src="${escapeHtml(pair.afterImage)}" alt="After" class="shot" data-zoom="1">`
      : '<div class="empty">No screenshot</div>'
    const errBlock = pair.beforeError
      ? `<pre class="err"><strong>Before error:</strong>\n${escapeHtml(pair.beforeError)}</pre>`
      : ''
    const afterErrBlock = pair.afterError
      ? `<pre class="err"><strong>After error:</strong>\n${escapeHtml(pair.afterError)}</pre>`
      : ''
    return `
    <article class="card status-${escapeHtml(pair.category)}" data-status="${escapeHtml(pair.category)}">
      <header>
        <span class="badge badge-${escapeHtml(pair.category)}">${escapeHtml(pair.category.replace('_', ' '))}</span>
        <h3>${escapeHtml(pair.title)}</h3>
        <div class="meta">${escapeHtml(pair.file)} · ${escapeHtml(pair.beforeStatus)} → ${escapeHtml(pair.afterStatus)}</div>
      </header>
      <div class="grid">
        <div><div class="col-label">Before</div>${beforeImg}</div>
        <div><div class="col-label">After</div>${afterImg}</div>
      </div>
      ${errBlock}${afterErrBlock}
    </article>`
  }).join('\n')

  const diffSection = diffStat
    ? `<section class="diff"><h2>git diff --stat</h2><pre>${escapeHtml(diffStat)}</pre></section>`
    : ''

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>${escapeHtml(title)}</title>
<style>
  body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; margin: 24px; background: #0f1115; color: #e6e9ef; }
  h1 { margin: 0 0 12px; font-size: 22px; }
  .summary { display: flex; flex-wrap: wrap; gap: 10px; margin-bottom: 16px; }
  .stat { background: #181c24; border: 1px solid #2b313e; border-radius: 8px; padding: 8px 14px; font-size: 13px; }
  .filters { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 18px; }
  .filters button { background: #181c24; color: #e6e9ef; border: 1px solid #2b313e; border-radius: 6px; padding: 6px 12px; cursor: pointer; }
  .filters button.active { background: #2f6feb; border-color: #2f6feb; }
  .card { background: #151921; border: 1px solid #2b313e; border-radius: 10px; padding: 14px; margin-bottom: 16px; }
  .card h3 { margin: 6px 0 4px; font-size: 15px; }
  .meta { color: #9aa4b2; font-size: 12px; margin-bottom: 10px; }
  .badge { display: inline-block; font-size: 11px; text-transform: uppercase; padding: 2px 8px; border-radius: 999px; font-weight: 600; }
  .badge-fixed { background: #164e2e; color: #7ee787; }
  .badge-still_failing { background: #5a1e24; color: #ffa198; }
  .badge-regression { background: #6e3b00; color: #f2cc60; }
  .badge-passed, .badge-only_before, .badge-only_after { background: #262c36; color: #b1bac4; }
  .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
  .col-label { font-size: 12px; color: #9aa4b2; margin-bottom: 6px; }
  .shot { width: 100%; border-radius: 6px; border: 1px solid #2b313e; cursor: zoom-in; background: #0b0d11; }
  .empty { padding: 24px; text-align: center; color: #6e7681; border: 1px dashed #2b313e; border-radius: 6px; font-size: 12px; }
  .err { background: #0d1016; border: 1px solid #30363d; padding: 10px; border-radius: 6px; overflow-x: auto; font-size: 12px; margin-top: 10px; white-space: pre-wrap; }
  .diff pre { background: #151921; border: 1px solid #2b313e; padding: 12px; border-radius: 8px; font-size: 12px; overflow-x: auto; }
  .modal { display: none; position: fixed; inset: 0; background: rgba(0,0,0,0.85); align-items: center; justify-content: center; z-index: 99; cursor: zoom-out; }
  .modal.open { display: flex; }
  .modal img { max-width: 95vw; max-height: 95vh; border-radius: 6px; }
</style>
</head>
<body>
  <h1>${escapeHtml(title)}</h1>
  <div class="summary">
    <div class="stat">Total: <strong>${counts.total}</strong></div>
    <div class="stat">Fixed: <strong>${counts.fixed}</strong></div>
    <div class="stat">Still failing: <strong>${counts.still_failing}</strong></div>
    <div class="stat">Regression: <strong>${counts.regression}</strong></div>
    <div class="stat">Passed: <strong>${counts.passed}</strong></div>
    <div class="stat">Only before: <strong>${counts.only_before}</strong></div>
    <div class="stat">Only after: <strong>${counts.only_after}</strong></div>
  </div>
  <div class="filters">
    <button class="active" data-filter="all">All</button>
    <button data-filter="fixed">Fixed</button>
    <button data-filter="still_failing">Still Failing</button>
    <button data-filter="regression">Regression</button>
  </div>
  ${diffSection}
  <main>${cards}</main>
  <div class="modal" id="modal"><img id="modal-img" alt="Zoomed screenshot"></div>
  <script>
    const buttons = document.querySelectorAll('.filters button');
    const cards = document.querySelectorAll('.card');
    for (const btn of buttons) {
      btn.addEventListener('click', () => {
        buttons.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        const filter = btn.dataset.filter;
        for (const card of cards) {
          card.style.display = (filter === 'all' || card.dataset.status === filter) ? '' : 'none';
        }
      });
    }
    const modal = document.getElementById('modal');
    const modalImg = document.getElementById('modal-img');
    document.addEventListener('click', ev => {
      if (ev.target && ev.target.dataset && ev.target.dataset.zoom === '1') {
        modalImg.src = ev.target.src;
        modal.classList.add('open');
      } else if (ev.target === modal || ev.target === modalImg) {
        modal.classList.remove('open');
      }
    });
  </script>
</body>
</html>
`
}

function escapeMd(text) {
  return String(text || '').replaceAll('|', '\\|').replaceAll('\n', ' ')
}

function buildMarkdown(title, counts, pairs, diffStat) {
  const lines = [
    `# ${title}`,
    '',
    `- Total: **${counts.total}** | Fixed: **${counts.fixed}** | Still failing: **${counts.still_failing}** | Regression: **${counts.regression}** | Passed: **${counts.passed}**`,
    '',
  ]
  if (diffStat) {
    lines.push('## git diff --stat', '```text', diffStat, '```', '')
  }
  lines.push('| Status | Case | Before | After |')
  lines.push('| --- | --- | --- | --- |')
  for (const p of pairs) {
    const b = p.beforeImage ? `[before](${p.beforeImage})` : p.beforeStatus
    const a = p.afterImage ? `[after](${p.afterImage})` : p.afterStatus
    lines.push(`| ${p.category} | ${escapeMd(p.title)} (${escapeMd(p.file)}) | ${b} | ${a} |`)
  }
  return `${lines.join('\n')}\n`
}

function main() {
  const opts = parseArgs(process.argv.slice(2))
  if (!opts.before || !opts.after || !opts.out) {
    process.stderr.write('Usage: before-after-report.mjs --before <before.json> --after <after.json> --out <output-dir> [--cwd <repo-dir>] [--title <label>]\n')
    process.exit(2)
  }

  mkdirSync(opts.out, { recursive: true })
  const beforeMap = parseReport(opts.before, 'before')
  const afterMap = parseReport(opts.after, 'after')
  const allIds = [...new Set([...beforeMap.keys(), ...afterMap.keys()])].sort()

  const counts = {
    total: allIds.length,
    fixed: 0,
    still_failing: 0,
    regression: 0,
    passed: 0,
    only_before: 0,
    only_after: 0,
  }

  const pairs = allIds.map((caseId, idx) => {
    const before = beforeMap.get(caseId) || null
    const after = afterMap.get(caseId) || null
    const category = classifyPair(before, after)
    counts[category] += 1
    const slug = `${String(idx + 1).padStart(3, '0')}-${sanitizeSlug(caseId)}`
    return {
      caseId,
      file: (after || before).file,
      title: (after || before).title,
      category,
      beforeStatus: before ? before.status : 'missing',
      afterStatus: after ? after.status : 'missing',
      beforeError: before?.error || '',
      afterError: after?.error || '',
      beforeImage: persistScreenshot(before, 'before', slug, opts.out),
      afterImage: persistScreenshot(after, 'after', slug, opts.out),
    }
  })

  const diffStat = readGitDiffStat(opts.cwd)
  const htmlPath = join(opts.out, 'report.html')
  const mdPath = join(opts.out, 'report.md')
  writeFileSync(htmlPath, buildHtml(opts.title, counts, pairs, diffStat), 'utf8')
  writeFileSync(mdPath, buildMarkdown(opts.title, counts, pairs, diffStat), 'utf8')

  process.stdout.write(`${JSON.stringify({ counts, htmlPath, mdPath }, null, 2)}\n`)
}

main()
