import type { Blocker, BlockersSection, PullRequest, TicketItem } from '../types/output.js';
import type { StaleBranch } from '../sources/git-stale.js';
import type { WorkingTreeStatus } from '../sources/git-status.js';

export interface BlockerInputs {
  staleBranches: StaleBranch[];
  workingTree: WorkingTreeStatus;
  uncommittedAgeDays?: number;
  stalePRs?: PullRequest[];
  blockedTickets?: TicketItem[];
}

export function analyzeBlockers(inputs: BlockerInputs): BlockersSection {
  const blockers: Blocker[] = [];

  // Stale branches
  for (const branch of inputs.staleBranches) {
    blockers.push({
      message: `Branch "${branch.name}" has had no commits for ${branch.daysSinceLastCommit} days`,
      severity: 'warning',
      source: 'stale-branch',
    });
  }

  // Uncommitted work sitting around
  if (inputs.uncommittedAgeDays !== undefined && inputs.uncommittedAgeDays >= 1) {
    const total = inputs.workingTree.staged + inputs.workingTree.modified;
    if (total > 0) {
      blockers.push({
        message: `${total} uncommitted change${total === 1 ? '' : 's'} sitting for ${inputs.uncommittedAgeDays}+ day${inputs.uncommittedAgeDays === 1 ? '' : 's'}`,
        severity: 'warning',
        source: 'uncommitted-work',
      });
    }
  }

  // Stale PRs awaiting review
  if (inputs.stalePRs) {
    for (const pr of inputs.stalePRs) {
      const daysOpen = Math.floor((Date.now() - new Date(pr.createdAt).getTime()) / (1000 * 60 * 60 * 24));
      blockers.push({
        message: `PR #${pr.number} open ${daysOpen} days with no review`,
        severity: 'warning',
        source: 'stale-pr',
      });
    }
  }

  // Blocked tickets from Linear/Jira
  if (inputs.blockedTickets) {
    for (const ticket of inputs.blockedTickets) {
      blockers.push({
        message: `${ticket.id} blocked: ${ticket.title}`,
        severity: 'warning',
        source: `blocked-ticket-${ticket.source}`,
      });
    }
  }

  return {
    blockers,
    hasBlockers: blockers.length > 0,
  };
}
