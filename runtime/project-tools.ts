import { existsSync, readFileSync, statSync } from 'node:fs'
import { homedir } from 'node:os'
import { basename, join, resolve } from 'node:path'
import { getAgentDir, type ExtensionAPI } from '@earendil-works/pi-coding-agent'

type KitMcpConfig = {
  serverName?: string
  command?: string
  args?: string[]
  env?: Record<string, string>
  description?: string
  targets?: string[]
  pi?: {
    exposure?: 'hidden' | 'direct'
    deferredTools?: string[]
  }
}

type KitEntry = {
  name: string
  type?: string
  enabled?: boolean
  path?: string
  repo?: string
  localFallbacks?: string[]
  mcp?: KitMcpConfig
}

function resolveBun(modules: string): string {
  const exe = process.platform === 'win32' ? 'bun.exe' : 'bun'
  const bundled = join(modules, `@oven/bun-${process.platform}-${process.arch}`, 'bin', exe)
  return existsSync(bundled) ? bundled : 'bun'
}

function isDir(target: string): boolean {
  try {
    return statSync(target).isDirectory()
  } catch {
    return false
  }
}

function expandTemplate(value: string, labDir: string, kitDir: string): string {
  const home = homedir()
  const pluginsRoot = process.env.PI_LAB_PLUGINS || join(home, 'Documents')
  return value
    .replaceAll('$HOME', home)
    .replaceAll('$LAB_DIR', labDir)
    .replaceAll('$PI_LAB_PLUGINS', pluginsRoot)
    .replaceAll('$NODE', process.execPath)
    .replaceAll('$KIT_DIR', kitDir)
}

function findKitDir(kit: KitEntry, labDir: string): string | null {
  if (kit.type === 'builtin') {
    const target = resolve(labDir, expandTemplate(kit.path || '.', labDir, labDir))
    return isDir(target) ? target : null
  }
  if (kit.type === 'local') {
    if (!kit.path) return null
    const target = resolve(expandTemplate(kit.path, labDir, labDir))
    return isDir(target) ? target : null
  }

  const pluginsRoot = process.env.PI_LAB_PLUGINS || join(homedir(), 'Documents')
  const localCandidate = join(pluginsRoot, kit.name)
  if (isDir(localCandidate)) return localCandidate

  if (kit.repo) {
    const repoBase = basename(kit.repo.replace(/\/+$/, ''), '.git')
    if (repoBase && repoBase !== kit.name) {
      const repoDir = join(labDir, 'plugins', repoBase)
      if (isDir(repoDir)) return repoDir
    }
  }
  const managedDir = join(labDir, 'plugins', kit.name)
  if (isDir(managedDir)) return managedDir

  if (!process.env.PI_LAB_PLUGINS && Array.isArray(kit.localFallbacks)) {
    for (const raw of kit.localFallbacks) {
      const candidate = resolve(expandTemplate(raw, labDir, labDir))
      if (isDir(candidate)) return candidate
    }
  }
  return null
}

function registerManifestMcpServers(pi: ExtensionAPI, registered: Set<string>) {
  const labDir = process.env.MYKIT_HOME ? resolve(process.env.MYKIT_HOME) : resolve(getAgentDir(), '..')
  const kitsPath = process.env.MYKIT_KITS_FILE ? resolve(process.env.MYKIT_KITS_FILE) : join(labDir, 'kits.json')
  if (!existsSync(kitsPath)) return

  let kits: KitEntry[] = []
  try {
    const parsed = JSON.parse(readFileSync(kitsPath, 'utf8').replace(/^\uFEFF/, '')) as { kits?: KitEntry[] }
    if (Array.isArray(parsed.kits)) kits = parsed.kits
  } catch {
    return
  }

  for (const kit of kits) {
    if (!kit.enabled || !kit.mcp?.command) continue
    const targets = Array.isArray(kit.mcp.targets) ? kit.mcp.targets : ['pi']
    if (!targets.includes('pi')) continue

    const serverName = kit.mcp.serverName?.trim() || kit.name
    if (registered.has(serverName)) continue

    const kitDir = findKitDir(kit, labDir)
    if (!kitDir) continue

    const command = expandTemplate(kit.mcp.command, labDir, kitDir)
    if (process.env.PI_LAB_GRAPH === '1' && basename(command) === 'codebase-memory-mcp') continue

    const args = Array.isArray(kit.mcp.args)
      ? kit.mcp.args.map((arg) => expandTemplate(String(arg), labDir, kitDir))
      : []
    const env: Record<string, string> = {}
    if (kit.mcp.env) {
      for (const [key, val] of Object.entries(kit.mcp.env)) {
        env[key] = expandTemplate(String(val), labDir, kitDir)
      }
    }

    const toolExposure: Record<string, 'deferred'> = {}
    for (const toolName of kit.mcp.pi?.deferredTools ?? []) {
      toolExposure[toolName] = 'deferred'
    }

    pi.registerMcpServer(serverName, {
      command,
      args,
      ...(Object.keys(env).length > 0 ? { env } : {}),
      description: kit.mcp.description || '',
      exposure: kit.mcp.pi?.exposure ?? 'hidden',
      ...(Object.keys(toolExposure).length > 0 ? { toolExposure } : {}),
    })
    registered.add(serverName)
  }
}

export function registerProjectTools(pi: ExtensionAPI, project: string) {
  const registered = new Set<string>()
  if (process.env.PI_LAB_GRAPH === '1') {
    registered.add('lab_graph')
    pi.registerMcpServer('lab_graph', {
      command: join(homedir(), '.local/bin/codebase-memory-mcp'),
      args: ['--tool-profile=analysis'],
      description: 'Read indexed code. Use the current project path. Check coverage before conclusions.',
      exposure: 'hidden',
      toolExposure: {
        index_status: 'deferred',
        check_index_coverage: 'deferred',
        search_graph: 'deferred',
        search_code: 'deferred',
        get_graph_schema: 'deferred',
        get_architecture: 'deferred',
        get_code_snippet: 'deferred',
        get_file_outline: 'deferred',
        trace_path: 'deferred',
        query_graph: 'deferred',
        detect_changes: 'deferred',
      },
    })
  }

  if (process.env.PI_LAB_MEMORY === '1') {
    registered.add('lab_memory')
    const modules = join(getAgentDir(), '..', 'memory-engine', 'node_modules')
    pi.registerMcpServer('lab_memory', {
      command: resolveBun(modules),
      args: [join(modules, '@oh-my-pi/pi-mnemopi/src/mcp-server.ts')],
      env: {
        MNEMOPI_DATA_DIR: join(getAgentDir(), 'mnemopi', project),
        MNEMOPI_NO_EMBEDDINGS: '1',
        MNEMOPI_LLM_ENABLED: '0',
      },
      description: 'Search project notes. Save facts only on explicit request. Never store secrets.',
      exposure: 'hidden',
      toolExposure: {
        mnemopi_recall: 'deferred',
        mnemopi_remember: 'deferred',
        mnemopi_stats: 'deferred',
      },
    })
  }

  registerManifestMcpServers(pi, registered)
}
