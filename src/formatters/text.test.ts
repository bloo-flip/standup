import { describe, it, expect } from 'vitest';
import { formatYesterday, formatToday, formatBlockers } from './text.js';
import type { YesterdaySection, TodayContext, BlockersSection } from '../types/output.js';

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

  it('renders commits grouped by branch', () => {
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
    expect(output).toContain('abc1234');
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
