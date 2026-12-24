#!/usr/bin/env node
import { spawnSync } from 'node:child_process'
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { basename, dirname, extname, join, relative, resolve } from 'node:path'

const SOURCE_EXTS = ['.ts', '.tsx', '.js', '.jsx', '.mjs', '.cjs', '.vue', '.svelte']
const INDEX_EXTS = SOURCE_EXTS
const SKIP_DIRS = new Set(['node_modules', 'dist', 'build', '.next', '.git', '.pw-evidence', 'coverage'])
const MAX_FILES = 5_000
const BFS_DEPTH = 3
const DEFAULT_CORE_PATHS = ['auth', 'router', 'api-client', 'store', 'layout', 'package.json', 'playwright.config']
const SHARED_DIR_RE = /(?:^|\/)(?:shared|components|hooks|utils|lib)\//i
const SPEC_FILE_RE = /\.(?:spec|e2e|test)\.(?:ts|tsx|js|jsx|mjs|cjs)$/i
const IMPORT_RE = /(?:import|export)\s+(?:[^'"]*?\s+from\s+)?['"]([^'"]+)['"]|require\s*\(\s*['"]([^'"]+)['"]\s*\)/g

function parseArgs(argv) {
  const opts = { cwd: process.cwd(), base: null, json: false }
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]
    if (arg === '--cwd' && argv[i + 1]) opts.cwd = resolve(argv[++i])
    else if (arg === '--base' && argv[i + 1]) opts.base = argv[++i]
    else if (arg === '--json') opts.json = true
  }
  return opts
}

function runGit(args, cwd) {
  const res = spawnSync('git', args, { cwd, encoding: 'utf8', timeout: 10_000 })
  if (res.status !== 0) return []
  return (res.stdout || '').split('\n').map(s => s.trim()).filter(Boolean)
}

function normalizePosix(p) {
  return p.replaceAll('\\', '/')
}

function collectChangedFiles(cwd, base) {
  const set = new Set([
    ...runGit(['diff', '--name-only'], cwd),
    ...runGit(['diff', '--cached', '--name-only'], cwd),
    ...runGit(['ls-files', '--others', '--exclude-standard'], cwd),
  ])
  if (base) {
    for (const file of runGit(['diff', '--name-only', `${base}...HEAD`], cwd)) {
      set.add(file)
    }
  }
  return [...set].map(normalizePosix).sort()
}

function loadConfig(cwd) {
  const cfgPath = join(cwd, '.pw-verify.json')
  const defaults = {
    specDir: null,
    smokeTag: '@smoke',
    corePaths: DEFAULT_CORE_PATHS,
    map: {},
  }
  if (!existsSync(cfgPath)) return defaults
  try {
    const raw = JSON.parse(readFileSync(cfgPath, 'utf8'))
    return {
      specDir: typeof raw.specDir === 'string' ? raw.specDir : null,
      smokeTag: typeof raw.smokeTag === 'string' ? raw.smokeTag : '@smoke',
      corePaths: Array.isArray(raw.corePaths) ? raw.corePaths : DEFAULT_CORE_PATHS,
      map: raw.map && typeof raw.map === 'object' ? raw.map : {},
    }
  } catch {
    return defaults
  }
}

function walkFiles(dir, root, out, limit) {
  if (out.length >= limit || !existsSync(dir)) return
  let entries
  try {
    entries = readdirSync(dir, { withFileTypes: true })
  } catch {
    return
  }
  for (const entry of entries) {
    if (out.length >= limit) break
    if (entry.name.startsWith('.') && entry.name !== '.pw-verify.json') {
      if (entry.isDirectory()) continue
    }
    if (SKIP_DIRS.has(entry.name)) continue
    const full = join(dir, entry.name)
    if (entry.isDirectory()) {
      walkFiles(full, root, out, limit)
    } else if (entry.isFile()) {
      out.push(normalizePosix(relative(root, full)))
    }
  }
}

function resolveImport(fromFile, specifier, repoRoot, sourceSet) {
  let basePath = null
  if (specifier.startsWith('./') || specifier.startsWith('../')) {
    basePath = resolve(repoRoot, dirname(fromFile), specifier)
  } else if (specifier.startsWith('@/')) {
    basePath = resolve(repoRoot, 'src', specifier.slice(2))
  } else {
    return null
  }

  const rel = normalizePosix(relative(repoRoot, basePath))
  if (rel.startsWith('..')) return null
  if (sourceSet.has(rel)) return rel
  for (const ext of SOURCE_EXTS) {
    if (sourceSet.has(`${rel}${ext}`)) return `${rel}${ext}`
  }
  for (const ext of INDEX_EXTS) {
    if (sourceSet.has(`${rel}/index${ext}`)) return `${rel}/index${ext}`
  }
  return null
}

function buildReverseGraph(repoRoot, sourceFiles) {
  const sourceSet = new Set(sourceFiles)
  const reverse = new Map()
  for (const file of sourceFiles) {
    const abs = join(repoRoot, file)
    let text = ''
    try {
      const st = statSync(abs)
      if (st.size > 512 * 1024) continue
      text = readFileSync(abs, 'utf8')
    } catch {
      continue
    }
    IMPORT_RE.lastIndex = 0
    let match
    while ((match = IMPORT_RE.exec(text)) !== null) {
      const spec = match[1] || match[2]
      if (!spec) continue
      const target = resolveImport(file, spec, repoRoot, sourceSet)
      if (!target) continue
      let importers = reverse.get(target)
      if (!importers) {
        importers = new Set()
        reverse.set(target, importers)
      }
      importers.add(file)
    }
  }
  return reverse
}

function bfsAffected(startFiles, reverseGraph, maxDepth) {
  const visited = new Set(startFiles)
  let frontier = [...startFiles]
  for (let depth = 0; depth < maxDepth && frontier.length > 0; depth++) {
    const next = []
    for (const file of frontier) {
      const importers = reverseGraph.get(file)
      if (!importers) continue
      for (const imp of importers) {
        if (!visited.has(imp)) {
          visited.add(imp)
          next.push(imp)
        }
      }
    }
    frontier = next
  }
  return [...visited].sort()
}

function deriveModuleName(file) {
  const normalized = normalizePosix(file)
  const match = normalized.match(/(?:^|\/)(?:pages|features|modules|routes|screens|views|app)\/([^/]+)/i)
  if (match && match[1]) {
    return match[1].replace(extname(match[1]), '').toLowerCase()
  }
  return null
}

function discoverSpecs(repoRoot, specDir) {
  const candidates = specDir ? [specDir] : ['tests', 'e2e', 'playwright', 'src']
  const found = new Set()
  for (const dir of candidates) {
    const abs = join(repoRoot, dir)
    if (!existsSync(abs)) continue
    const files = []
    walkFiles(abs, repoRoot, files, MAX_FILES)
    for (const file of files) {
      if (SPEC_FILE_RE.test(file)) found.add(file)
    }
  }
  return [...found].sort()
}

function matchesPrefix(file, prefix) {
  const norm = normalizePosix(prefix).replace(/\/?\*\*$/, '').replace(/\/$/, '')
  return file === norm || file.startsWith(`${norm}/`)
}

function collectMappings(affectedFiles, affectedModules, allSpecs, config) {
  const matchedSpecs = new Set()
  const matchedTags = new Set()

  for (const [prefix, target] of Object.entries(config.map)) {
    if (!affectedFiles.some(file => matchesPrefix(file, prefix))) continue
    const values = Array.isArray(target) ? target : [target]
    for (const val of values) {
      if (typeof val !== 'string' || !val.trim()) continue
      if (val.startsWith('@')) matchedTags.add(val.trim())
      else matchedSpecs.add(normalizePosix(val.trim()))
    }
  }

  for (const spec of allSpecs) {
    const specLower = spec.toLowerCase()
    const baseLower = basename(spec).toLowerCase()
    if (affectedFiles.includes(spec)) {
      matchedSpecs.add(spec)
      continue
    }
    for (const mod of affectedModules) {
      const token = mod.replace(/[^a-z0-9_-]/gi, '')
      if (token.length < 2) continue
      const wordRe = new RegExp(`(?:^|[/._-])${token}(?:$|[/._-])`, 'i')
      if (wordRe.test(specLower) || wordRe.test(baseLower)) {
        matchedSpecs.add(spec)
      }
    }
  }

  return {
    matchedSpecs: [...matchedSpecs].sort(),
    matchedTags: [...matchedTags].sort(),
  }
}

function classifyBlastRadius(changedFiles, affectedModules, config) {
  const hitsCore = changedFiles.some(file => {
    const lower = file.toLowerCase()
    return config.corePaths.some(pat => lower.includes(pat.toLowerCase()))
  })
  if (hitsCore || affectedModules.length > 10) return 'core'

  const hitsShared = changedFiles.some(file => SHARED_DIR_RE.test(file))
  if (hitsShared || affectedModules.length >= 4) return 'shared'

  return 'local'
}

function buildCommands(blastRadius, matchedSpecs, matchedTags, smokeTag) {
  let tier1Command = null
  if (matchedSpecs.length > 0 && matchedTags.length > 0) {
    tier1Command = `npx playwright test ${matchedSpecs.join(' ')} --grep "${matchedTags.join('|')}"`
  } else if (matchedSpecs.length > 0) {
    tier1Command = `npx playwright test ${matchedSpecs.join(' ')}`
  } else if (matchedTags.length > 0) {
    tier1Command = `npx playwright test --grep "${matchedTags.join('|')}"`
  } else {
    tier1Command = `npx playwright test --grep "${smokeTag}"`
  }

  let finalGateRecommendation = `Tier 1 + Tier 2 smoke (npx playwright test --grep "${smokeTag}")`
  if (blastRadius === 'core') {
    finalGateRecommendation = 'Tier 3 FULL suite (1 lần cuối trước khi merge/release)'
  } else if (blastRadius === 'shared') {
    finalGateRecommendation = `Tier 1 mở rộng + Tier 2 smoke (${smokeTag}); nâng lên Tier 3 nếu đụng hành vi toàn cục`
  }
  return { tier1Command, finalGateRecommendation }
}

function formatText(report) {
  const lines = [
    `## Playwright Blast Radius: \`${report.blastRadius}\``,
    `- Changed files: ${report.changedFiles.length}`,
    `- Affected files (BFS depth ${BFS_DEPTH}): ${report.affectedFiles.length}`,
    `- Affected modules: ${report.affectedModules.length ? report.affectedModules.join(', ') : '(none)'}`,
    `- Matched specs: ${report.matchedSpecs.length ? report.matchedSpecs.join(', ') : '(none)'}`,
    `- Matched tags: ${report.matchedTags.length ? report.matchedTags.join(', ') : '(none)'}`,
    `- Tier 1 command: \`${report.tier1Command}\``,
    `- Final gate: ${report.finalGateRecommendation}`,
  ]
  return lines.join('\n')
}

function main() {
  const opts = parseArgs(process.argv.slice(2))
  const config = loadConfig(opts.cwd)
  const changedFiles = collectChangedFiles(opts.cwd, opts.base)

  const scanRoot = existsSync(join(opts.cwd, 'src')) ? join(opts.cwd, 'src') : opts.cwd
  const allScanned = []
  walkFiles(scanRoot, opts.cwd, allScanned, MAX_FILES)
  const sourceFiles = allScanned.filter(file => SOURCE_EXTS.includes(extname(file)))

  const reverseGraph = buildReverseGraph(opts.cwd, sourceFiles)
  const affectedFiles = bfsAffected(changedFiles, reverseGraph, BFS_DEPTH)
  const affectedModules = [...new Set(affectedFiles.map(deriveModuleName).filter(Boolean))].sort()

  const allSpecs = discoverSpecs(opts.cwd, config.specDir)
  const { matchedSpecs, matchedTags } = collectMappings(affectedFiles, affectedModules, allSpecs, config)
  const blastRadius = classifyBlastRadius(changedFiles, affectedModules, config)
  const { tier1Command, finalGateRecommendation } = buildCommands(
    blastRadius,
    matchedSpecs,
    matchedTags,
    config.smokeTag,
  )

  const report = {
    blastRadius,
    changedFiles,
    affectedFiles,
    affectedModules,
    matchedSpecs,
    matchedTags,
    tier1Command,
    finalGateRecommendation,
  }

  if (opts.json) {
    process.stdout.write(`${JSON.stringify(report, null, 2)}\n`)
  } else {
    process.stdout.write(`${formatText(report)}\n`)
  }
}

main()
