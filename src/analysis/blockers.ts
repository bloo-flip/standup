import type { Blocker, BlockersSection } from '../types/output.js';
import type { StaleBranch } from '../sources/git-stale.js';
import type { WorkingTreeStatus } from '../sources/git-status.js';

export interface BlockerInputs {
  staleBranches: StaleBranch[];
  workingTree: WorkingTreeStatus;
  uncommittedAgeDays?: number;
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

  return {
    blockers,
    hasBlockers: blockers.length > 0,
  };
}
