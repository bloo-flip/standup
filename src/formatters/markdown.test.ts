import { describe, it, expect } from 'vitest';
import { formatMarkdown } from './markdown.js';
import type { YesterdaySection, TodayContext, BlockersSection } from '../types/output.js';

const yesterday: YesterdaySection = {
  commits: [
    { hash: 'abc1234', message: 'Fix login bug', date: '2026-02-20T09:00:00-05:00', branch: 'main' },
    { hash: 'def5678', message: 'Add feature', date: '2026-02-20T08:00:00-05:00', branch: 'feat/auth' },
  ],
  grouped: [
    {
      branch: 'main',
      commits: [{ hash: 'abc1234', message: 'Fix login bug', date: '2026-02-20T09:00:00-05:00', branch: 'main' }],
    },
    {
      branch: 'feat/auth',
      commits: [{ hash: 'def5678', message: 'Add feature', date: '2026-02-20T08:00:00-05:00', branch: 'feat/auth' }],
    },
  ],
  timeWindow: { since: '2026-02-19T14:00:00.000Z', until: '2026-02-20T14:00:00.000Z' },
};

const emptyYesterday: YesterdaySection = {
  commits: [],
  grouped: [],
  timeWindow: { since: '2026-02-19T14:00:00.000Z', until: '2026-02-20T14:00:00.000Z' },
};

const today: TodayContext = {
  branch: { name: 'feat/auth', isDetached: false },
  workingTree: { staged: 1, modified: 2, untracked: 3, isClean: false },
};

const cleanToday: TodayContext = {
  branch: { name: 'main', isDetached: false },
  workingTree: { staged: 0, modified: 0, untracked: 0, isClean: true },
};

const detachedToday: TodayContext = {
  branch: { name: 'abc1234', isDetached: true, detachedHash: 'abc1234' },
  workingTree: { staged: 0, modified: 0, untracked: 0, isClean: true },
};

const blockers: BlockersSection = {
  blockers: [
    { message: 'Branch "old" stale for 10 days', severity: 'warning', source: 'stale-branch' },
  ],
  hasBlockers: true,
};

const noBlockers: BlockersSection = { blockers: [], hasBlockers: false };

describe('formatMarkdown', () => {
  it('renders Yesterday heading with commits', () => {
    const output = formatMarkdown(yesterday, today, noBlockers);
    expect(output).toContain('## Yesterday');
    expect(output).toContain('- Fix login bug');
    expect(output).toContain('- Add feature');
  });

  it('renders branch names as bold', () => {
    const output = formatMarkdown(yesterday, today, noBlockers);
    expect(output).toContain('**main**');
    expect(output).toContain('**feat/auth**');
  });

  it('renders empty yesterday as italic message', () => {
    const output = formatMarkdown(emptyYesterday, cleanToday, noBlockers);
    expect(output).toContain('_No commits found in the last 24 hours._');
  });

  it('renders Today heading with branch', () => {
    const output = formatMarkdown(yesterday, today, noBlockers);
    expect(output).toContain('## Today');
    expect(output).toContain('On branch: `feat/auth`');
  });

  it('renders working tree status', () => {
    const output = formatMarkdown(yesterday, today, noBlockers);
    expect(output).toContain('2 files modified');
    expect(output).toContain('1 file staged');
    expect(output).toContain('3 untracked');
  });

  it('renders clean working tree', () => {
    const output = formatMarkdown(emptyYesterday, cleanToday, noBlockers);
    expect(output).toContain('Working tree is clean.');
  });

  it('renders detached HEAD', () => {
    const output = formatMarkdown(emptyYesterday, detachedToday, noBlockers);
    expect(output).toContain('On commit: `abc1234`');
    expect(output).toContain('detached HEAD');
  });

  it('renders Blockers heading with warnings', () => {
    const output = formatMarkdown(yesterday, today, blockers);
    expect(output).toContain('## Blockers');
    expect(output).toContain('Branch "old" stale for 10 days');
  });

  it('renders no blockers message', () => {
    const output = formatMarkdown(yesterday, today, noBlockers);
    expect(output).toContain('No blockers detected.');
  });
});
