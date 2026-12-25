#!/usr/bin/env node
// Reusable paired benchmark runner for OMP vs Pi Lab vs Pi --batch.
// Reads benchmark.json from workspace/paired-monorepos.zip and writes per-trial JSONL + summary outside target repos.
import { execFileSync, spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { homedir, tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const SCRIPT_DIR = dirname(fileURLToPath(import.meta.url))
const LAB = process.env.MYKIT_HOME ? resolve(process.env.MYKIT_HOME) : resolve(SCRIPT_DIR, '..')
const ZIP = join(LAB, 'workspace', 'paired-monorepos.zip')
const PI_LAB = join(LAB, 'pi-lab')
const PI_BIN = join(LAB, 'runtime', 'node_modules', '.bin', 'pi')
const MODULES = join(LAB, 'runtime', 'node_modules')
const PLUGINS = join(homedir(), 'Documents')

function parseArgs(argv) {
  const opts = {
    agents: ['omp', 'pi'],
    repos: ['changesets', 'query', 'floating'],
    rounds: 3,
    guard: 'on',
    model: 'openai-codex/gpt-6.2-sol',
    thinking: 'low',
    timeout: 300,
    out: '',
    work: '',
    verify: false,
    dryRun: false,
  }
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]
    const next = () => {
      if (i + 1 >= argv.length) throw new Error(`Missing value for ${a}`)
      return argv[++i]
    }
    if (a === '--agents') opts.agents = next().split(',').map(s => s.trim()).filter(Boolean)
    else if (a === '--repos') opts.repos = next().split(',').map(s => s.trim()).filter(Boolean)
    else if (a === '--rounds') opts.rounds = Math.max(1, Number.parseInt(next(), 10))
    else if (a === '--timeout') opts.timeout = Math.max(30, Number.parseInt(next(), 10))
    else if (a === '--guard') {
      const g = next()
      if (g !== 'on' && g !== 'off') throw new Error('--guard must be on or off')
      opts.guard = g
    } else if (a === '--model') opts.model = next()
    else if (a === '--thinking') opts.thinking = next()
    else if (a === '--out') opts.out = next()
    else if (a === '--work') opts.work = next()
    else if (a === '--verify') opts.verify = true
    else if (a === '--dry-run') opts.dryRun = true
    else throw new Error(`Unknown flag: ${a}`)
  }
  return opts
}

function loadBenchmark() {
  const raw = execFileSync('unzip', ['-p', ZIP, 'benchmark.json'], { encoding: 'utf8' })
  return JSON.parse(raw)
}

function buildSchedule(repos, agents, rounds) {
  const schedule = []
  for (let r = 0; r < rounds; r++) {
    for (let i = 0; i < repos.length; i++) {
      // Rotate start agent per repo and reverse on odd rounds to reduce order/cache bias.
      const shift = (r + i) % agents.length
      const rotated = agents.slice(shift).concat(agents.slice(0, shift))
      const ordered = r % 2 === 1 ? rotated.reverse() : rotated
      for (const agent of ordered) schedule.push({ round: r + 1, repo: repos[i], agent })
    }
  }
  return schedule
}

function buildCommand(agent, repoSpec, opts) {
  const baseArgs = [
    '--no-session',
    '--mode', 'json',
    '--thinking', opts.thinking,
    '--model', opts.model,
  ]
  if (agent === 'omp') {
    return {
      cmd: 'omp',
      args: [
        '--no-tools', '--no-extensions', '--no-context-files', '--no-skills',
        '--no-rules', '--no-title', '--no-lsp',
        ...baseArgs,
        '--tools', 'read,grep,edit',
        '-p', repoSpec.prompt,
      ],
      env: { ...process.env },
    }
  }
  const tools = agent === 'pi-batch' ? 'read,grep,edit,multi_edit' : 'read,grep,edit'
  const piArgs = [...baseArgs, '--tools', tools, '-p', repoSpec.prompt]
  if (opts.guard === 'on') {
    const prefix = agent === 'pi-batch' ? ['--batch'] : []
    return {
      cmd: PI_LAB,
      args: [...prefix, ...piArgs],
      env: { ...process.env, PI_LAB_UI: '0' },
    }
  }
  // Guard-off isolation invokes pi directly so pi-lab never grows a disable-guard flag.
  const extArgs = [
    '--no-context-files', '--no-skills',
    '-e', join(LAB, 'runtime', 'project-memory.ts'),
    '-e', join(MODULES, 'pi-lsp', 'extensions', 'pi-lsp', 'index.ts'),
    '-e', join(PLUGINS, 'dev-kit', 'extensions', 'dev-kit-guards.mjs'),
  ]
  if (agent === 'pi-batch') extArgs.push('-e', join(LAB, 'runtime', 'batch-edit.mjs'))
  return {
    cmd: PI_BIN,
    args: [...extArgs, ...piArgs],
    env: {
      ...process.env,
      PI_CODING_AGENT_DIR: join(LAB, 'agent'),
      PI_CODING_AGENT_SESSION_DIR: join(LAB, 'agent', 'sessions'),
      PI_AGENT_DIR: join(LAB, 'agent'),
      PI_LAB_PLUGINS: PLUGINS,
      PI_LAB_BATCH: agent === 'pi-batch' ? '1' : '0',
      PI_LAB_UI: '0',
    },
  }
}

const PROBE_ENTRIES = {
  changesets: [{ zipPath: 'changesets/policy.cjs', destPath: 'policy.cjs', run: ['node', 'policy.cjs'] }],
  query: [
    { zipPath: 'query/packages/query-sync-storage-persister/src/__tests__/paired.test.ts', destPath: 'packages/query-sync-storage-persister/src/__tests__/paired.test.ts' },
    { zipPath: 'query/packages/query-async-storage-persister/src/__tests__/paired.test.ts', destPath: 'packages/query-async-storage-persister/src/__tests__/paired.test.ts' },
  ],
  floating: [
    { zipPath: 'floating/packages/core/test/paired.test.ts', destPath: 'packages/core/test/paired.test.ts' },
  ],
}

function runChecks(repoKey, spec, clone, enabled) {
  if (!enabled) return { originalTestsExit: null, probesExit: null, details: [] }
  const details = []
  let originalTestsExit = 0
  if (Array.isArray(spec.originalTests)) {
    const r = spawnSync(spec.originalTests[0], spec.originalTests.slice(1), { cwd: clone, encoding: 'utf8' })
    details.push({ name: 'originalTests', exit: r.status })
    if (r.status !== 0) originalTestsExit = r.status ?? 1
  } else if (spec.originalTests && typeof spec.originalTests === 'object') {
    for (const [pkg, cmd] of Object.entries(spec.originalTests)) {
      const r = spawnSync('sh', ['-c', cmd], { cwd: clone, encoding: 'utf8' })
      details.push({ name: `originalTests:${pkg}`, exit: r.status })
      if (r.status !== 0) originalTestsExit = r.status ?? 1
    }
  }
  let probesExit = 0
  for (const probe of PROBE_ENTRIES[repoKey] || []) {
    const content = execFileSync('unzip', ['-p', ZIP, probe.zipPath], { encoding: 'utf8' })
    const target = join(clone, probe.destPath)
    mkdirSync(join(target, '..'), { recursive: true })
    writeFileSync(target, content)
    if (probe.run) {
      const r = spawnSync(probe.run[0], probe.run.slice(1), { cwd: clone, encoding: 'utf8' })
      details.push({ name: `probe:${probe.destPath}`, exit: r.status })
      if (r.status !== 0) probesExit = r.status ?? 1
    }
  }
  if (repoKey === 'query') {
    for (const pkg of ['query-sync-storage-persister', 'query-async-storage-persister']) {
      const r = spawnSync('sh', ['-c', `cd packages/${pkg} && ../../node_modules/.bin/vitest run src/__tests__/paired.test.ts --coverage.enabled=false --typecheck.enabled=false`], { cwd: clone, encoding: 'utf8' })
      details.push({ name: `probe:${pkg}`, exit: r.status })
      if (r.status !== 0) probesExit = r.status ?? 1
    }
  } else if (repoKey === 'floating') {
    const r = spawnSync('sh', ['-c', 'cd packages/core && ../../node_modules/.bin/vitest run test/paired.test.ts'], { cwd: clone, encoding: 'utf8' })
    details.push({ name: 'probe:core', exit: r.status })
    if (r.status !== 0) probesExit = r.status ?? 1
  }
  return { originalTestsExit, probesExit, details }
}

function summarizeJsonl(stdout) {
  const tools = {}
  const usage = { input: 0, cacheRead: 0, cacheWrite: 0, output: 0, totalTokens: 0 }
  let agentStarts = 0
  let errorMessage = ''
  for (const line of stdout.split('\n')) {
    if (!line.trim()) continue
    let ev
    try { ev = JSON.parse(line) } catch { continue }
    if (ev.type === 'agent_start') agentStarts++
    if (ev.type === 'tool_execution_start' && ev.toolName) {
      tools[ev.toolName] = (tools[ev.toolName] || 0) + 1
    }
    if (ev.type === 'message_end' && ev.message?.role === 'assistant') {
      const u = ev.message.usage
      if (u) {
        usage.input += u.input || 0
        usage.cacheRead += u.cacheRead || 0
        usage.cacheWrite += u.cacheWrite || 0
        usage.output += u.output || 0
        usage.totalTokens += u.totalTokens || 0
      }
      if (ev.message.errorMessage) errorMessage = ev.message.errorMessage
    }
  }
  return { agentStarts, tools, usage, errorMessage }
}

function median(values) {
  if (!values.length) return null
  const s = [...values].sort((a, b) => a - b)
  const mid = Math.floor(s.length / 2)
  return s.length % 2 ? s[mid] : Number(((s[mid - 1] + s[mid]) / 2).toFixed(2))
}

function prepareClone(repoKey, spec, baseDir) {
  const dest = join(baseDir, `${repoKey}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`)
  execFileSync('git', ['clone', '--quiet', '--no-checkout', spec.url, dest], { stdio: 'inherit' })
  execFileSync('git', ['checkout', '--quiet', spec.commit], { cwd: dest, stdio: 'inherit' })
  if (spec.install?.length) execFileSync(spec.install[0], spec.install.slice(1), { cwd: dest, stdio: 'inherit' })
  if (spec.setup?.length) execFileSync(spec.setup[0], spec.setup.slice(1), { cwd: dest, stdio: 'inherit' })
  return dest
}

function main() {
  const opts = parseArgs(process.argv.slice(2))
  const bench = loadBenchmark()
  for (const r of opts.repos) {
    if (!bench.repos[r]) throw new Error(`Unknown repo: ${r}`)
  }
  const schedule = buildSchedule(opts.repos, opts.agents, opts.rounds)

  if (opts.dryRun) {
    const preview = schedule.map(item => {
      const cmd = buildCommand(item.agent, bench.repos[item.repo], opts)
      return { ...item, cmd: cmd.cmd, argsCount: cmd.args.length, guard: opts.guard }
    })
    console.log(JSON.stringify({ model: opts.model, thinking: opts.thinking, guard: opts.guard, trials: preview.length, schedule: preview }, null, 2))
    return
  }

  const outDir = opts.out || mkdtempSync(join(tmpdir(), 'pi-lab-bench-'))
  const workDir = opts.work || mkdtempSync(join(tmpdir(), 'pi-lab-work-'))
  mkdirSync(outDir, { recursive: true })
  mkdirSync(workDir, { recursive: true })
  const results = []

  try {
    for (const [idx, item] of schedule.entries()) {
      const spec = bench.repos[item.repo]
      const clone = prepareClone(item.repo, spec, workDir)
      const { cmd, args, env } = buildCommand(item.agent, spec, opts)
      const runEnv = item.agent === 'omp' ? env : { ...env, PI_LAB_PROJECT: clone }
      const t0 = performance.now()
      const res = spawnSync(cmd, args, {
        cwd: clone,
        env: runEnv,
        encoding: 'utf8',
        maxBuffer: 50 * 1024 * 1024,
        timeout: opts.timeout * 1000,
      })
      const seconds = Number(((performance.now() - t0) / 1000).toFixed(2))
      const timedOut = res.error?.code === 'ETIMEDOUT'
      const logFile = join(outDir, `${String(idx + 1).padStart(2, '0')}-${item.repo}-${item.agent}-r${item.round}.jsonl`)
      writeFileSync(logFile, res.stdout || '')
      const metrics = summarizeJsonl(res.stdout || '')
      if (timedOut && !metrics.errorMessage) metrics.errorMessage = 'Trial timed out'
      const tc = spec.typecheck?.length ? spawnSync(spec.typecheck[0], spec.typecheck.slice(1), { cwd: clone, encoding: 'utf8' }) : { status: 0 }
      const patch = execFileSync('git', ['diff'], { cwd: clone, encoding: 'utf8' })
      writeFileSync(logFile.replace(/\.jsonl$/, '.patch'), patch)
      const checks = runChecks(item.repo, spec, clone, opts.verify)
      results.push({ ...item, guard: opts.guard, exit: res.status, timedOut, seconds, typecheckExit: tc.status, checks, logFile, ...metrics })
      rmSync(clone, { recursive: true, force: true })
    }
  } finally {
    if (!opts.work) rmSync(workDir, { recursive: true, force: true })
  }

  const summary = {}
  for (const repo of opts.repos) {
    summary[repo] = {}
    for (const agent of opts.agents) {
      const group = results.filter(r => r.repo === repo && r.agent === agent)
      const secs = group.map(r => r.seconds)
      const passed = group.filter(r =>
        r.exit === 0 &&
        r.typecheckExit === 0 &&
        !r.errorMessage &&
        (!opts.verify || (r.checks.originalTestsExit === 0 && r.checks.probesExit === 0))
      ).length
      summary[repo][agent] = {
        trials: group.length,
        passed,
        medianSeconds: median(secs),
        minSeconds: secs.length ? Math.min(...secs) : null,
        maxSeconds: secs.length ? Math.max(...secs) : null,
        medianTotalTokens: median(group.map(r => r.usage.totalTokens)),
      }
    }
  }
  const outPath = join(outDir, 'summary.json')
  writeFileSync(outPath, JSON.stringify({ model: opts.model, thinking: opts.thinking, guard: opts.guard, verify: opts.verify, summary, results }, null, 2) + '\n')
  console.log(`Wrote ${outPath}`)
}

main()
