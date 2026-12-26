import readline from 'node:readline/promises';
import { stdin as input, stdout as output } from 'node:process';

export async function runInteractiveMenu(actions) {
  const rl = readline.createInterface({ input, output });
  try {
    while (true) {
      output.write('\n=== mykit — Cross-Platform Plugin Manager ===\n');
      const rows = actions.getList();
      rows.forEach((row, idx) => {
        const mark = row.enabled ? '✓' : ' ';
        const targets = row.targets.length > 0 ? row.targets.join(',') : '-';
        output.write(
          `  ${idx + 1}. [${mark}] ${row.name.padEnd(22)} ${row.status.padEnd(18)} targets: ${targets}\n`
        );
      });
      output.write('\nActions:\n');
      output.write('  [l] List + check remote updates   [u] Update kit   [U] Update all\n');
      output.write('  [m] Update my-hasness             [t] Toggle enable/disable\n');
      output.write('  [a] Add kit                       [d] Uninstall kit\n');
      output.write('  [s] Sync AGY + Claude             [c] Doctor       [q] Quit\n');

      const choice = (await rl.question('\n> ')).trim();
      if (!choice || choice === 'q' || choice === 'quit') break;

      if (choice === 'l') {
        actions.list({ check: true });
      } else if (choice === 'U') {
        actions.update(null);
      } else if (choice === 'm') {
        actions.selfUpdate();
      } else if (choice === 'u') {
        const name = (await rl.question('Kit name (or Enter for all): ')).trim();
        actions.update(name || null);
      } else if (choice === 't') {
        const pick = (await rl.question('Kit name or number to toggle: ')).trim();
        const kit = resolvePick(rows, pick);
        if (!kit) {
          output.write(`Unknown kit: ${pick}\n`);
        } else {
          actions.setEnabled(kit.name, !kit.enabled);
        }
      } else if (choice === 'a') {
        const src = (await rl.question('Git URL or local path: ')).trim();
        if (src) {
          const customName = (await rl.question('Custom name (optional): ')).trim();
          actions.add(src, customName || null);
        }
      } else if (choice === 'd') {
        const pick = (await rl.question('Kit name or number to uninstall: ')).trim();
        const kit = resolvePick(rows, pick);
        if (!kit) {
          output.write(`Unknown kit: ${pick}\n`);
        } else {
          const purgeAns = (await rl.question('Also delete managed clone inside plugins/ if any? [y/N]: ')).trim();
          actions.uninstall(kit.name, purgeAns.toLowerCase() === 'y');
        }
      } else if (choice === 's') {
        actions.sync({ agy: true, claude: true, pi: true });
      } else if (choice === 'c') {
        actions.doctor({ strictMissing: false });
      } else {
        output.write(`Unknown action: ${choice}\n`);
      }
    }
  } finally {
    rl.close();
  }
}

function resolvePick(rows, pick) {
  if (!pick) return null;
  if (/^\d+$/.test(pick)) {
    const idx = Number.parseInt(pick, 10) - 1;
    return rows[idx] || null;
  }
  return rows.find((r) => r.name === pick) || null;
}
