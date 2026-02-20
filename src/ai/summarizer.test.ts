import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { buildStandupContext, getApiKey } from './summarizer.js';
import type { YesterdaySection, TodayContext, BlockersSection, GitHubSection, TicketsSection } from '../types/output.js';

const NOW = '2026-02-20T14:00:00.000Z';

const emptyYesterday: YesterdaySection = {
  commits: [],
  grouped: [],
  timeWindow: { since: NOW, until: NOW },
};

const sampleYesterday: YesterdaySection = {
  commits: [
    { hash: 'abc1234', message: 'Fix login bug', date: NOW, branch: 'main' },
    { hash: 'def5678', message: 'Add rate limiting', date: NOW, branch: 'feat/api' },
  ],
  grouped: [
    { branch: 'main', commits: [{ hash: 'abc1234', message: 'Fix login bug', date: NOW, branch: 'main' }] },
    { branch: 'feat/api', commits: [{ hash: 'def5678', message: 'Add rate limiting', date: NOW, branch: 'feat/api' }] },
  ],
  timeWindow: { since: NOW, until: NOW },
};

const cleanToday: TodayContext = {
  branch: { name: 'main', isDetached: false },
  workingTree: { staged: 0, modified: 0, untracked: 0, isClean: true },
};

const dirtyToday: TodayContext = {
  branch: { name: 'feat/dashboard', isDetached: false },
  workingTree: { staged: 2, modified: 3, untracked: 1, isClean: false },
};

const noBlockers: BlockersSection = { blockers: [], hasBlockers: false };

const withBlockers: BlockersSection = {
  blockers: [
    { message: 'PR #42 open 5 days with no review', severity: 'warning', source: 'stale-pr' },
  ],
  hasBlockers: true,
};

describe('buildStandupContext', () => {
  it('handles empty yesterday', () => {
    const ctx = buildStandupContext(emptyYesterday, cleanToday, noBlockers);
    expect(ctx).toContain('No commits.');
    expect(ctx).toContain('Branch: main');
  });

  it('includes commit messages', () => {
    const ctx = buildStandupContext(sampleYesterday, cleanToday, noBlockers);
    expect(ctx).toContain('Fix login bug');
    expect(ctx).toContain('Add rate limiting');
  });

  it('includes branch and working tree info', () => {
    const ctx = buildStandupContext(emptyYesterday, dirtyToday, noBlockers);
    expect(ctx).toContain('Branch: feat/dashboard');
    expect(ctx).toContain('3 modified');
    expect(ctx).toContain('2 staged');
  });

  it('includes blockers', () => {
    const ctx = buildStandupContext(emptyYesterday, cleanToday, withBlockers);
    expect(ctx).toContain('## Blockers');
    expect(ctx).toContain('PR #42 open 5 days');
  });

  it('does not include blockers section when none', () => {
    const ctx = buildStandupContext(emptyYesterday, cleanToday, noBlockers);
    expect(ctx).not.toContain('## Blockers');
  });

  it('includes GitHub data when provided', () => {
    const github: GitHubSection = {
      merged: [{ number: 10, title: 'Auth module', url: '', state: 'merged', createdAt: NOW, repo: 'o/r' }],
      opened: [],
      reviewsGiven: [{ prNumber: 5, prTitle: 'Fix bug', url: '', state: 'APPROVED', submittedAt: NOW, repo: 'o/r' }],
      awaitingReview: [],
    };
    const ctx = buildStandupContext(sampleYesterday, cleanToday, noBlockers, github);
    expect(ctx).toContain('PR #10: Auth module');
    expect(ctx).toContain('PR #5: Fix bug');
  });

  it('includes ticket data when provided', () => {
    const tickets: TicketsSection = {
      closed: [{ id: 'ENG-1', title: 'Done task', url: '', status: 'Done', action: 'closed', source: 'linear', updatedAt: NOW }],
      moved: [],
      inProgress: [{ id: 'ENG-2', title: 'Active task', url: '', status: 'In Progress', action: 'in-progress', source: 'linear', updatedAt: NOW }],
      blocked: [],
    };
    const ctx = buildStandupContext(sampleYesterday, cleanToday, noBlockers, null, tickets);
    expect(ctx).toContain('ENG-1: Done task');
    expect(ctx).toContain('ENG-2: Active task');
  });
});

describe('getApiKey', () => {
  const originalEnv = process.env;

  beforeEach(() => {
    process.env = { ...originalEnv };
  });

  afterEach(() => {
    process.env = originalEnv;
  });

  it('returns null when no key is set', () => {
    delete process.env.OPENAI_API_KEY;
    expect(getApiKey()).toBeNull();
  });

  it('returns OPENAI_API_KEY by default', () => {
    process.env.OPENAI_API_KEY = 'sk-test-123';
    expect(getApiKey()).toBe('sk-test-123');
  });

  it('uses custom env var from config', () => {
    process.env.MY_CUSTOM_KEY = 'sk-custom-456';
    expect(getApiKey({ api_key_env: 'MY_CUSTOM_KEY' })).toBe('sk-custom-456');
  });

  it('returns null when custom env var is not set', () => {
    delete process.env.MY_CUSTOM_KEY;
    expect(getApiKey({ api_key_env: 'MY_CUSTOM_KEY' })).toBeNull();
  });
});
