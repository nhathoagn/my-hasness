import fs from 'node:fs';
import path from 'node:path';
import { readGitContext } from './snapshot.mjs';

function formatList(items) {
  const clean = (Array.isArray(items) ? items : [])
    .map((item) => String(item ?? '').trim())
    .filter(Boolean);
  if (clean.length === 0) return '- (none)';
  return clean.map((item) => `- ${item}`).join('\n');
}

function writeTextAtomic(filePath, content) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  const tmpPath = `${filePath}.${process.pid}.tmp`;
  fs.writeFileSync(tmpPath, content, 'utf8');
  try {
    fs.renameSync(tmpPath, filePath);
  } catch (err) {
    if (process.platform === 'win32' && err && (err.code === 'EPERM' || err.code === 'EACCES')) {
      fs.copyFileSync(tmpPath, filePath);
      fs.rmSync(tmpPath, { force: true });
      return;
    }
    throw err;
  }
}

export function writeHarnessHandoff({
  cwd,
  fromAgent = 'agent',
  summary,
  nextStep,
  decisions = [],
  openRisks = [],
}) {
  const cleanSummary = String(summary ?? '').trim();
  const cleanNextStep = String(nextStep ?? '').trim();
  if (!cleanSummary) throw new Error('summary is required');
  if (!cleanNextStep) throw new Error('nextStep is required');

  const git = readGitContext(cwd);
  const updatedAt = new Date().toISOString();
  const ref = git.branch ? `${git.branch}@${git.head || '?'}` : 'non-git';
  const modified = [...git.nonTestFiles, ...git.testFiles];

  const markdown = [
    '# Handoff',
    '',
    `- **Updated:** ${updatedAt}`,
    `- **From:** ${String(fromAgent || 'agent').trim()}`,
    `- **Ref:** \`${ref}\``,
    '',
    '## Summary',
    cleanSummary,
    '',
    '## Decisions',
    formatList(decisions),
    '',
    '## Open Risks',
    formatList(openRisks),
    '',
    '## Modified Files',
    formatList(modified),
    '',
    '## Next Step',
    cleanNextStep,
    '',
  ].join('\n');

  const handoffPath = path.join(git.projectRoot, 'HANDOFF.md');
  writeTextAtomic(handoffPath, markdown);

  return {
    path: handoffPath,
    bytes: Buffer.byteLength(markdown, 'utf8'),
    branch: git.branch,
    head: git.head,
    updatedAt,
  };
}
