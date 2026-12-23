import { homedir } from 'node:os'
import { join } from 'node:path'
import { getAgentDir, type ExtensionAPI } from '@earendil-works/pi-coding-agent'

export function registerProjectTools(pi: ExtensionAPI, project: string) {
  if (process.env.PI_LAB_GRAPH === '1') {
    pi.registerMcpServer('lab_graph', {
      command: join(homedir(), '.local/bin/codebase-memory-mcp'),
      args: ['--tool-profile=analysis'],
      description: 'Read indexed code. Use the current project path. Check coverage before conclusions.',
      exposure: 'hidden',
      toolExposure: {
        index_status: 'direct',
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
    const modules = join(getAgentDir(), '..', 'memory-engine', 'node_modules')
    pi.registerMcpServer('lab_memory', {
      command: join(modules, '@oven/bun-darwin-aarch64/bin/bun'),
      args: [join(modules, '@oh-my-pi/pi-mnemopi/src/mcp-server.ts')],
      env: {
        MNEMOPI_DATA_DIR: join(getAgentDir(), 'mnemopi', project),
        MNEMOPI_NO_EMBEDDINGS: '1',
        MNEMOPI_LLM_ENABLED: '0',
      },
      description: 'Search project notes. Save facts only on explicit request. Never store secrets.',
      exposure: 'hidden',
      toolExposure: {
        mnemopi_recall: 'direct',
        mnemopi_remember: 'deferred',
        mnemopi_stats: 'deferred',
      },
    })
  }
}
