import type { YesterdaySection, TodayContext, BlockersSection, GitHubSection, TicketsSection } from '../types/output.js';

export function formatMarkdown(
  yesterday: YesterdaySection,
  today: TodayContext,
  blockers: BlockersSection,
  github?: GitHubSection | null,
  tickets?: TicketsSection | null,
): string {
  const lines: string[] = [];

  lines.push('## Yesterday');
  lines.push('');

  if (yesterday.commits.length === 0) {
    lines.push('_No commits found in the last 24 hours._');
  } else {
    for (const group of yesterday.grouped) {
      if (yesterday.grouped.length > 1 || group.branch !== 'unknown') {
        lines.push(`**${group.branch}**`);
      }
      for (const commit of group.commits) {
        lines.push(`- ${commit.message}`);
      }
      lines.push('');
    }
  }

  if (github) {
    const hasActivity = github.merged.length > 0 || github.opened.length > 0 || github.reviewsGiven.length > 0 || github.awaitingReview.length > 0;
    if (hasActivity) {
      lines.push('');
      lines.push('## GitHub');
      lines.push('');
      for (const pr of github.merged) {
        lines.push(`- ✅ Merged PR #${pr.number}: ${pr.title}`);
      }
      for (const pr of github.opened) {
        lines.push(`- 🆕 Opened PR #${pr.number}: ${pr.title}`);
      }
      for (const review of github.reviewsGiven) {
        lines.push(`- 👀 Reviewed PR #${review.prNumber}: ${review.prTitle}`);
      }
      for (const pr of github.awaitingReview) {
        lines.push(`- ⏳ PR #${pr.number} awaiting review: ${pr.title}`);
      }
    }
  }

  if (tickets) {
    const hasActivity = tickets.closed.length > 0 || tickets.moved.length > 0 || tickets.inProgress.length > 0 || tickets.blocked.length > 0;
    if (hasActivity) {
      lines.push('');
      lines.push('## Tickets');
      lines.push('');
      for (const t of tickets.closed) {
        lines.push(`- ✅ ${t.id}: ${t.title}`);
      }
      for (const t of tickets.moved) {
        lines.push(`- ➡️ ${t.id} → ${t.status}: ${t.title}`);
      }
      for (const t of tickets.inProgress) {
        lines.push(`- ▶️ ${t.id} (${t.status}): ${t.title}`);
      }
      for (const t of tickets.blocked) {
        lines.push(`- 🚫 ${t.id} blocked: ${t.title}`);
      }
    }
  }

  lines.push('');
  lines.push('## Today');
  lines.push('');

  if (today.branch.isDetached) {
    lines.push(`On commit: \`${today.branch.detachedHash ?? today.branch.name}\` (detached HEAD)`);
  } else {
    lines.push(`On branch: \`${today.branch.name}\``);
  }

  if (today.workingTree.isClean) {
    lines.push('Working tree is clean.');
  } else {
    const parts: string[] = [];
    if (today.workingTree.modified > 0) {
      parts.push(`${today.workingTree.modified} file${today.workingTree.modified === 1 ? '' : 's'} modified`);
    }
    if (today.workingTree.staged > 0) {
      parts.push(`${today.workingTree.staged} file${today.workingTree.staged === 1 ? '' : 's'} staged`);
    }
    if (today.workingTree.untracked > 0) {
      parts.push(`${today.workingTree.untracked} untracked`);
    }
    lines.push(parts.join(' · '));
  }

  lines.push('');
  lines.push('## Blockers');
  lines.push('');

  if (!blockers.hasBlockers) {
    lines.push('No blockers detected.');
  } else {
    for (const blocker of blockers.blockers) {
      const icon = blocker.severity === 'warning' ? '⚠️' : 'ℹ️';
      lines.push(`- ${icon} ${blocker.message}`);
    }
  }

  lines.push('');

  return lines.join('\n');
}
