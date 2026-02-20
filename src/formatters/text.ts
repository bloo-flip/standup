import chalk from 'chalk';
import type { YesterdaySection, TodayContext, BlockersSection, GitHubSection, TicketsSection } from '../types/output.js';

export interface FormatOptions {
  quiet: boolean;
  verbose: boolean;
}

const defaultOptions: FormatOptions = { quiet: false, verbose: false };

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

export function formatYesterday(data: YesterdaySection, options: FormatOptions = defaultOptions): string {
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
      if (options.verbose) {
        const time = chalk.dim(relativeTime(commit.date));
        const hash = chalk.yellow(commit.hash);
        lines.push(`    • ${commit.message}  ${hash} ${time}`);
      } else {
        lines.push(`    • ${commit.message}`);
      }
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

export function formatGitHub(data: GitHubSection): string {
  const lines: string[] = [];
  const hasActivity = data.merged.length > 0 || data.opened.length > 0 || data.reviewsGiven.length > 0 || data.awaitingReview.length > 0;

  if (!hasActivity) return '';

  lines.push(chalk.bold.white('  GitHub'));

  for (const pr of data.merged) {
    lines.push(`    ${chalk.green('✔')} Merged PR #${pr.number}: ${pr.title}`);
  }
  for (const pr of data.opened) {
    lines.push(`    ${chalk.blue('+')} Opened PR #${pr.number}: ${pr.title}`);
  }
  for (const review of data.reviewsGiven) {
    lines.push(`    ${chalk.magenta('✔')} Reviewed PR #${review.prNumber}: ${review.prTitle}`);
  }
  for (const pr of data.awaitingReview) {
    lines.push(`    ${chalk.yellow('○')} PR #${pr.number} awaiting review: ${pr.title}`);
  }

  return lines.join('\n');
}

export function formatTickets(data: TicketsSection): string {
  const lines: string[] = [];
  const hasActivity = data.closed.length > 0 || data.moved.length > 0 || data.inProgress.length > 0 || data.blocked.length > 0;

  if (!hasActivity) return '';

  lines.push(chalk.bold.white('  Tickets'));

  for (const t of data.closed) {
    lines.push(`    ${chalk.green('✔')} ${t.id}: ${t.title}`);
  }
  for (const t of data.moved) {
    lines.push(`    ${chalk.blue('→')} ${t.id} → ${t.status}: ${t.title}`);
  }
  for (const t of data.inProgress) {
    lines.push(`    ${chalk.cyan('▶')} ${t.id} (${t.status}): ${t.title}`);
  }
  for (const t of data.blocked) {
    lines.push(`    ${chalk.red('✖')} ${t.id} blocked: ${t.title}`);
  }

  return lines.join('\n');
}

export function formatStandup(
  yesterday: YesterdaySection,
  today: TodayContext,
  blockers: BlockersSection,
  options: FormatOptions = defaultOptions,
  github?: GitHubSection | null,
  tickets?: TicketsSection | null,
): string {
  const lines: string[] = [];
  const ghBlock = github ? formatGitHub(github) : '';
  const ticketBlock = tickets ? formatTickets(tickets) : '';

  if (options.quiet) {
    lines.push(formatYesterday(yesterday, options));
    if (ghBlock) lines.push(ghBlock);
    if (ticketBlock) lines.push(ticketBlock);
    lines.push(formatToday(today));
    lines.push(formatBlockers(blockers));
    return lines.join('\n');
  }

  const width = 52;

  lines.push('');
  lines.push(`  ${chalk.dim('┌')} ${chalk.bold.white('standup')} ${chalk.dim('─'.repeat(width - 10))}${chalk.dim('┐')}`);
  lines.push('');
  lines.push(formatYesterday(yesterday, options));
  if (ghBlock) {
    lines.push('');
    lines.push(ghBlock);
  }
  if (ticketBlock) {
    lines.push('');
    lines.push(ticketBlock);
  }
  lines.push('');
  lines.push(formatToday(today));
  lines.push('');
  lines.push(formatBlockers(blockers));
  lines.push('');
  lines.push(`  ${chalk.dim('└')}${chalk.dim('─'.repeat(width))}${chalk.dim('┘')}`);
  lines.push('');

  return lines.join('\n');
}
