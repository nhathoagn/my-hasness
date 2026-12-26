import { createInterface } from 'node:readline';
import { writeHarnessHandoff } from './handoff.mjs';
import { buildHarnessSnapshot } from './snapshot.mjs';

const PROTOCOL_VERSION = '2024-11-05';
const SERVER_INFO = { name: 'mykit-context', version: '0.1.0' };

const TOOLS = [
  {
    name: 'harness_snapshot',
    description:
      'Read-only snapshot of repo state in one call: git branch/head, non-test vs test modified files against fixbug budget, matching workflow profiles, HANDOFF.md, and latest evidence-guard receipts.',
    inputSchema: {
      type: 'object',
      properties: {
        cwd: { type: 'string', description: 'Absolute path to the target repository or working directory.' },
      },
      required: ['cwd'],
      additionalProperties: false,
    },
  },
  {
    name: 'harness_handoff',
    description:
      'Write or update HANDOFF.md at the project root atomically so AGY, Claude Code, and Pi share one handoff file.',
    inputSchema: {
      type: 'object',
      properties: {
        cwd: { type: 'string', description: 'Absolute path to the target repository or working directory.' },
        summary: { type: 'string', description: 'Concise summary of current state and work completed.' },
        nextStep: { type: 'string', description: 'Concrete next step for the receiving agent.' },
        fromAgent: { type: 'string', description: 'Source agent name (e.g. agy, claude, pilab).' },
        decisions: { type: 'array', items: { type: 'string' }, description: 'Key decisions already made.' },
        openRisks: { type: 'array', items: { type: 'string' }, description: 'Unverified areas or open risks.' },
      },
      required: ['cwd', 'summary', 'nextStep'],
      additionalProperties: false,
    },
  },
];

function toolResult(payload) {
  return {
    content: [{ type: 'text', text: JSON.stringify(payload, null, 2) }],
    isError: false,
  };
}

function toolError(message) {
  return {
    content: [{ type: 'text', text: message }],
    isError: true,
  };
}

function handleCallTool(params) {
  const name = params?.name;
  const args = params?.arguments && typeof params.arguments === 'object' ? params.arguments : {};

  if (typeof args.cwd !== 'string' || !args.cwd.trim()) {
    return toolError('cwd must be a non-empty string');
  }

  try {
    if (name === 'harness_snapshot') {
      return toolResult(buildHarnessSnapshot({ cwd: args.cwd }));
    }
    if (name === 'harness_handoff') {
      return toolResult(writeHarnessHandoff(args));
    }
    return toolError(`Unknown tool: ${String(name)}`);
  } catch (err) {
    return toolError(err instanceof Error ? err.message : String(err));
  }
}

export function handleRequest(request) {
  if (!request || typeof request !== 'object') {
    return { jsonrpc: '2.0', id: null, error: { code: -32600, message: 'Invalid Request' } };
  }
  const { id, method, params } = request;
  if (method === 'notifications/initialized' || id === undefined) {
    return null;
  }
  if (method === 'initialize') {
    return {
      jsonrpc: '2.0',
      id,
      result: {
        protocolVersion: PROTOCOL_VERSION,
        capabilities: { tools: {} },
        serverInfo: SERVER_INFO,
      },
    };
  }
  if (method === 'ping') {
    return { jsonrpc: '2.0', id, result: {} };
  }
  if (method === 'tools/list') {
    return { jsonrpc: '2.0', id, result: { tools: TOOLS } };
  }
  if (method === 'tools/call') {
    return { jsonrpc: '2.0', id, result: handleCallTool(params) };
  }
  return {
    jsonrpc: '2.0',
    id,
    error: { code: -32601, message: `Method not found: ${String(method)}` },
  };
}

function writeMessage(message) {
  if (message == null) return;
  process.stdout.write(`${JSON.stringify(message)}\n`);
}

function main() {
  const rl = createInterface({ input: process.stdin, crlfDelay: Infinity });
  rl.on('line', (line) => {
    const trimmed = line.trim();
    if (!trimmed) return;
    let request;
    try {
      request = JSON.parse(trimmed);
    } catch {
      writeMessage({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error' } });
      return;
    }
    writeMessage(handleRequest(request));
  });
  rl.on('close', () => process.exit(0));
}

main();
