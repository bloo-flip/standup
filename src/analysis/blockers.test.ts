import { describe, it, expect } from 'vitest';
import { analyzeBlockers } from './blockers.js';
import type { StaleBranch } from '../sources/git-stale.js';
import type { WorkingTreeStatus } from '../sources/git-status.js';

const cleanTree: WorkingTreeStatus = { staged: 0, modified: 0, untracked: 0, isClean: true };
const dirtyTree: WorkingTreeStatus = { staged: 2, modified: 1, untracked: 0, isClean: false };

describe('analyzeBlockers', () => {
  it('returns no blockers when everything is clean', () => {
    const result = analyzeBlockers({
      staleBranches: [],
      workingTree: cleanTree,
    });
    expect(result.hasBlockers).toBe(false);
    expect(result.blockers).toHaveLength(0);
  });

  it('flags stale branches as warnings', () => {
    const stale: StaleBranch[] = [
      { name: 'feat/old', lastCommitDate: '2026-01-01T00:00:00Z', daysSinceLastCommit: 50 },
    ];
    const result = analyzeBlockers({
      staleBranches: stale,
      workingTree: cleanTree,
    });
    expect(result.hasBlockers).toBe(true);
    expect(result.blockers).toHaveLength(1);
    expect(result.blockers[0].severity).toBe('warning');
    expect(result.blockers[0].source).toBe('stale-branch');
    expect(result.blockers[0].message).toContain('feat/old');
    expect(result.blockers[0].message).toContain('50 days');
  });

  it('flags multiple stale branches', () => {
    const stale: StaleBranch[] = [
      { name: 'feat/old-a', lastCommitDate: '2026-01-01T00:00:00Z', daysSinceLastCommit: 30 },
      { name: 'feat/old-b', lastCommitDate: '2026-01-10T00:00:00Z', daysSinceLastCommit: 20 },
    ];
    const result = analyzeBlockers({
      staleBranches: stale,
      workingTree: cleanTree,
    });
    expect(result.blockers).toHaveLength(2);
  });

  it('flags uncommitted work when age is provided', () => {
    const result = analyzeBlockers({
      staleBranches: [],
      workingTree: dirtyTree,
      uncommittedAgeDays: 2,
    });
    expect(result.hasBlockers).toBe(true);
    expect(result.blockers).toHaveLength(1);
    expect(result.blockers[0].source).toBe('uncommitted-work');
    expect(result.blockers[0].message).toContain('3 uncommitted changes');
    expect(result.blockers[0].message).toContain('2+ days');
  });

  it('does not flag uncommitted work when age is under 1 day', () => {
    const result = analyzeBlockers({
      staleBranches: [],
      workingTree: dirtyTree,
      uncommittedAgeDays: 0,
    });
    expect(result.hasBlockers).toBe(false);
  });

  it('does not flag uncommitted work when tree is clean even with age', () => {
    const result = analyzeBlockers({
      staleBranches: [],
      workingTree: cleanTree,
      uncommittedAgeDays: 5,
    });
    expect(result.hasBlockers).toBe(false);
  });

  it('combines stale branches and uncommitted work', () => {
    const stale: StaleBranch[] = [
      { name: 'feat/old', lastCommitDate: '2026-01-01T00:00:00Z', daysSinceLastCommit: 10 },
    ];
    const result = analyzeBlockers({
      staleBranches: stale,
      workingTree: dirtyTree,
      uncommittedAgeDays: 3,
    });
    expect(result.blockers).toHaveLength(2);
    expect(result.blockers[0].source).toBe('stale-branch');
    expect(result.blockers[1].source).toBe('uncommitted-work');
  });

  it('uses singular form for 1 uncommitted change and 1 day', () => {
    const oneFile: WorkingTreeStatus = { staged: 1, modified: 0, untracked: 0, isClean: false };
    const result = analyzeBlockers({
      staleBranches: [],
      workingTree: oneFile,
      uncommittedAgeDays: 1,
    });
    expect(result.blockers[0].message).toContain('1 uncommitted change ');
    expect(result.blockers[0].message).toContain('1+ day');
    expect(result.blockers[0].message).not.toContain('days');
  });

  it('flags stale PRs as blockers', () => {
    const fiveDaysAgo = new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString();
    const result = analyzeBlockers({
      staleBranches: [],
      workingTree: cleanTree,
      stalePRs: [
        { number: 42, title: 'Old PR', url: '', state: 'open', createdAt: fiveDaysAgo, repo: 'o/r' },
      ],
    });
    expect(result.hasBlockers).toBe(true);
    expect(result.blockers).toHaveLength(1);
    expect(result.blockers[0].source).toBe('stale-pr');
    expect(result.blockers[0].message).toContain('PR #42');
  });

  it('does not flag stale PRs when stalePRs is undefined', () => {
    const result = analyzeBlockers({
      staleBranches: [],
      workingTree: cleanTree,
    });
    expect(result.hasBlockers).toBe(false);
  });
});
