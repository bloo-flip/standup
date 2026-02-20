import { describe, it, expect } from 'vitest';
import { formatYesterday, formatToday, formatBlockers, formatGitHub, formatTickets } from './text.js';
import type { YesterdaySection, TodayContext, BlockersSection, GitHubSection, TicketsSection } from '../types/output.js';

function stripAnsi(str: string): string {
  return str.replace(/\u001b\[[0-9;]*m/g, '');
}

const NOW = '2026-02-20T14:00:00.000Z';

describe('formatYesterday', () => {
  it('shows "No commits" message when empty', () => {
    const data: YesterdaySection = {
      commits: [],
      grouped: [],
      timeWindow: { since: NOW, until: NOW },
    };
    const output = stripAnsi(formatYesterday(data));
    expect(output).toContain('Yesterday');
    expect(output).toContain('No commits found in the last 24 hours.');
  });

  it('renders commits grouped by branch (default hides hashes)', () => {
    const data: YesterdaySection = {
      commits: [
        { hash: 'abc1234', message: 'Fix login bug', date: NOW, branch: 'main' },
        { hash: 'def5678', message: 'Add tests', date: NOW, branch: 'main' },
      ],
      grouped: [
        {
          branch: 'main',
          commits: [
            { hash: 'abc1234', message: 'Fix login bug', date: NOW, branch: 'main' },
            { hash: 'def5678', message: 'Add tests', date: NOW, branch: 'main' },
          ],
        },
      ],
      timeWindow: { since: NOW, until: NOW },
    };
    const output = stripAnsi(formatYesterday(data));
    expect(output).toContain('Yesterday');
    expect(output).toContain('main');
    expect(output).toContain('Fix login bug');
    expect(output).toContain('Add tests');
    expect(output).not.toContain('abc1234');
  });

  it('verbose mode shows hashes and timestamps', () => {
    const data: YesterdaySection = {
      commits: [
        { hash: 'abc1234', message: 'Fix login bug', date: NOW, branch: 'main' },
      ],
      grouped: [
        {
          branch: 'main',
          commits: [
            { hash: 'abc1234', message: 'Fix login bug', date: NOW, branch: 'main' },
          ],
        },
      ],
      timeWindow: { since: NOW, until: NOW },
    };
    const output = stripAnsi(formatYesterday(data, { quiet: false, verbose: true }));
    expect(output).toContain('abc1234');
    expect(output).toContain('ago');
  });

  it('renders multiple branch groups', () => {
    const data: YesterdaySection = {
      commits: [
        { hash: 'abc1234', message: 'Fix bug', date: NOW, branch: 'main' },
        { hash: 'def5678', message: 'New feature', date: NOW, branch: 'feat/auth' },
      ],
      grouped: [
        {
          branch: 'main',
          commits: [{ hash: 'abc1234', message: 'Fix bug', date: NOW, branch: 'main' }],
        },
        {
          branch: 'feat/auth',
          commits: [{ hash: 'def5678', message: 'New feature', date: NOW, branch: 'feat/auth' }],
        },
      ],
      timeWindow: { since: NOW, until: NOW },
    };
    const output = stripAnsi(formatYesterday(data));
    expect(output).toContain('main');
    expect(output).toContain('feat/auth');
    expect(output).toContain('Fix bug');
    expect(output).toContain('New feature');
  });
});

describe('formatToday', () => {
  it('shows branch name', () => {
    const data: TodayContext = {
      branch: { name: 'feat/auth', isDetached: false },
      workingTree: { staged: 0, modified: 0, untracked: 0, isClean: true },
    };
    const output = stripAnsi(formatToday(data));
    expect(output).toContain('Today');
    expect(output).toContain('On branch: feat/auth');
  });

  it('shows detached HEAD with commit hash', () => {
    const data: TodayContext = {
      branch: { name: 'abc1234', isDetached: true, detachedHash: 'abc1234' },
      workingTree: { staged: 0, modified: 0, untracked: 0, isClean: true },
    };
    const output = stripAnsi(formatToday(data));
    expect(output).toContain('On commit: abc1234');
    expect(output).toContain('(detached HEAD)');
  });

  it('shows clean working tree message', () => {
    const data: TodayContext = {
      branch: { name: 'main', isDetached: false },
      workingTree: { staged: 0, modified: 0, untracked: 0, isClean: true },
    };
    const output = stripAnsi(formatToday(data));
    expect(output).toContain('Working tree is clean.');
  });

  it('shows file counts for dirty working tree', () => {
    const data: TodayContext = {
      branch: { name: 'main', isDetached: false },
      workingTree: { staged: 1, modified: 3, untracked: 2, isClean: false },
    };
    const output = stripAnsi(formatToday(data));
    expect(output).toContain('3 files modified');
    expect(output).toContain('1 file staged');
    expect(output).toContain('2 untracked');
  });

  it('uses singular "file" for count of 1', () => {
    const data: TodayContext = {
      branch: { name: 'main', isDetached: false },
      workingTree: { staged: 0, modified: 1, untracked: 0, isClean: false },
    };
    const output = stripAnsi(formatToday(data));
    expect(output).toContain('1 file modified');
    expect(output).not.toContain('1 files');
  });
});

describe('formatBlockers', () => {
  it('shows green "No blockers" when clean', () => {
    const data: BlockersSection = { blockers: [], hasBlockers: false };
    const output = stripAnsi(formatBlockers(data));
    expect(output).toContain('Blockers');
    expect(output).toContain('No blockers detected.');
  });

  it('shows warning blockers with icon', () => {
    const data: BlockersSection = {
      blockers: [
        { message: 'Branch "feat/old" has had no commits for 10 days', severity: 'warning', source: 'stale-branch' },
      ],
      hasBlockers: true,
    };
    const output = stripAnsi(formatBlockers(data));
    expect(output).toContain('Blockers');
    expect(output).toContain('feat/old');
    expect(output).toContain('10 days');
  });

  it('shows multiple blockers', () => {
    const data: BlockersSection = {
      blockers: [
        { message: 'Stale branch A', severity: 'warning', source: 'stale-branch' },
        { message: 'Uncommitted work', severity: 'warning', source: 'uncommitted-work' },
      ],
      hasBlockers: true,
    };
    const output = stripAnsi(formatBlockers(data));
    expect(output).toContain('Stale branch A');
    expect(output).toContain('Uncommitted work');
  });

  it('shows info blockers with different icon', () => {
    const data: BlockersSection = {
      blockers: [
        { message: 'Something informational', severity: 'info', source: 'test' },
      ],
      hasBlockers: true,
    };
    const output = stripAnsi(formatBlockers(data));
    expect(output).toContain('Something informational');
  });
});

describe('formatGitHub', () => {
  it('returns empty string for no activity', () => {
    const data: GitHubSection = { merged: [], opened: [], reviewsGiven: [], awaitingReview: [] };
    expect(formatGitHub(data)).toBe('');
  });

  it('shows merged PRs', () => {
    const data: GitHubSection = {
      merged: [{ number: 42, title: 'Add auth', url: '', state: 'merged', createdAt: NOW, repo: 'o/r' }],
      opened: [],
      reviewsGiven: [],
      awaitingReview: [],
    };
    const output = stripAnsi(formatGitHub(data));
    expect(output).toContain('GitHub');
    expect(output).toContain('Merged PR #42');
    expect(output).toContain('Add auth');
  });

  it('shows opened PRs', () => {
    const data: GitHubSection = {
      merged: [],
      opened: [{ number: 10, title: 'New feature', url: '', state: 'open', createdAt: NOW, repo: 'o/r' }],
      reviewsGiven: [],
      awaitingReview: [],
    };
    const output = stripAnsi(formatGitHub(data));
    expect(output).toContain('Opened PR #10');
  });

  it('shows reviews given', () => {
    const data: GitHubSection = {
      merged: [],
      opened: [],
      reviewsGiven: [{ prNumber: 5, prTitle: 'Fix bug', url: '', state: 'APPROVED', submittedAt: NOW, repo: 'o/r' }],
      awaitingReview: [],
    };
    const output = stripAnsi(formatGitHub(data));
    expect(output).toContain('Reviewed PR #5');
  });

  it('shows PRs awaiting review', () => {
    const data: GitHubSection = {
      merged: [],
      opened: [],
      reviewsGiven: [],
      awaitingReview: [{ number: 7, title: 'Waiting', url: '', state: 'open', createdAt: NOW, repo: 'o/r' }],
    };
    const output = stripAnsi(formatGitHub(data));
    expect(output).toContain('PR #7 awaiting review');
  });
});

describe('formatTickets', () => {
  const emptyTickets: TicketsSection = { closed: [], moved: [], inProgress: [], blocked: [] };

  it('returns empty string for no activity', () => {
    expect(formatTickets(emptyTickets)).toBe('');
  });

  it('shows closed tickets', () => {
    const data: TicketsSection = {
      ...emptyTickets,
      closed: [{ id: 'ENG-1', title: 'Fix auth', url: '', status: 'Done', action: 'closed', source: 'linear', updatedAt: NOW }],
    };
    const output = stripAnsi(formatTickets(data));
    expect(output).toContain('Tickets');
    expect(output).toContain('ENG-1');
    expect(output).toContain('Fix auth');
  });

  it('shows moved tickets with status', () => {
    const data: TicketsSection = {
      ...emptyTickets,
      moved: [{ id: 'PROJ-2', title: 'Refactor', url: '', status: 'In Review', action: 'moved', source: 'jira', updatedAt: NOW }],
    };
    const output = stripAnsi(formatTickets(data));
    expect(output).toContain('PROJ-2');
    expect(output).toContain('In Review');
  });

  it('shows in-progress tickets', () => {
    const data: TicketsSection = {
      ...emptyTickets,
      inProgress: [{ id: 'ENG-3', title: 'Dashboard', url: '', status: 'In Progress', action: 'in-progress', source: 'linear', updatedAt: NOW }],
    };
    const output = stripAnsi(formatTickets(data));
    expect(output).toContain('ENG-3');
    expect(output).toContain('In Progress');
  });

  it('shows blocked tickets', () => {
    const data: TicketsSection = {
      ...emptyTickets,
      blocked: [{ id: 'PROJ-4', title: 'Stuck task', url: '', status: 'Blocked', action: 'blocked', source: 'jira', updatedAt: NOW }],
    };
    const output = stripAnsi(formatTickets(data));
    expect(output).toContain('PROJ-4');
    expect(output).toContain('blocked');
  });
});
