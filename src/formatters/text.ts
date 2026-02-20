import chalk from 'chalk';
import type { YesterdaySection, TodayContext, BlockersSection } from '../types/output.js';

function relativeTime(dateStr: string): string {
  const now = Date.now();
  const then = new Date(dateStr).getTime();
  const diffMs = now - then;
  const diffMin = Math.floor(diffMs / 60000);
  const diffHr = Math.floor(diffMin / 60);

  if (diffMin < 1) return 'just now';
  if (diffMin < 60) return `${diffMin}m ago`;
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDays = Math.floor(diffHr / 24);
  return `${diffDays}d ago`;
}

export function formatYesterday(data: YesterdaySection): string {
  const lines: string[] = [];

  lines.push(chalk.bold.white('  Yesterday'));

  if (data.commits.length === 0) {
    lines.push(chalk.dim('    No commits found in the last 24 hours.'));
    return lines.join('\n');
  }

  for (const group of data.grouped) {
    if (data.grouped.length > 1 || group.branch !== 'unknown') {
      lines.push(chalk.dim(`    ${group.branch}`));
    }
    for (const commit of group.commits) {
      const time = chalk.dim(relativeTime(commit.date));
      const hash = chalk.yellow(commit.hash);
      lines.push(`    • ${commit.message}  ${hash} ${time}`);
    }
  }

  return lines.join('\n');
}

export function formatToday(data: TodayContext): string {
  const lines: string[] = [];

  lines.push(chalk.bold.white('  Today'));

  if (data.branch.isDetached) {
    lines.push(`    On commit: ${chalk.yellow(data.branch.detachedHash ?? data.branch.name)} ${chalk.dim('(detached HEAD)')}`);
  } else {
    lines.push(`    On branch: ${chalk.cyan(data.branch.name)}`);
  }

  if (data.workingTree.isClean) {
    lines.push(chalk.dim('    Working tree is clean.'));
  } else {
    const parts: string[] = [];
    if (data.workingTree.modified > 0) {
      parts.push(`${data.workingTree.modified} file${data.workingTree.modified === 1 ? '' : 's'} modified`);
    }
    if (data.workingTree.staged > 0) {
      parts.push(`${data.workingTree.staged} file${data.workingTree.staged === 1 ? '' : 's'} staged`);
    }
    if (data.workingTree.untracked > 0) {
      parts.push(`${data.workingTree.untracked} untracked`);
    }
    lines.push(`    ${parts.join(chalk.dim(' · '))}`);
  }

  return lines.join('\n');
}

export function formatBlockers(data: BlockersSection): string {
  const lines: string[] = [];

  lines.push(chalk.bold.white('  Blockers'));

  if (!data.hasBlockers) {
    lines.push(`    ${chalk.green('✓')} ${chalk.green('No blockers detected.')}`);
    return lines.join('\n');
  }

  for (const blocker of data.blockers) {
    const icon = blocker.severity === 'warning' ? chalk.yellow('⚠') : chalk.blue('ℹ');
    const msg = blocker.severity === 'warning' ? chalk.yellow(blocker.message) : blocker.message;
    lines.push(`    ${icon} ${msg}`);
  }

  return lines.join('\n');
}

export function formatStandup(yesterday: YesterdaySection, today: TodayContext, blockers: BlockersSection): string {
  const width = 52;
  const lines: string[] = [];

  lines.push('');
  lines.push(`  ${chalk.dim('┌')} ${chalk.bold.white('standup')} ${chalk.dim('─'.repeat(width - 10))}${chalk.dim('┐')}`);
  lines.push('');
  lines.push(formatYesterday(yesterday));
  lines.push('');
  lines.push(formatToday(today));
  lines.push('');
  lines.push(formatBlockers(blockers));
  lines.push('');
  lines.push(`  ${chalk.dim('└')}${chalk.dim('─'.repeat(width))}${chalk.dim('┘')}`);
  lines.push('');

  return lines.join('\n');
}
