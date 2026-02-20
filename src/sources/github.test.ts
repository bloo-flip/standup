import { describe, it, expect } from 'vitest';
import { parseGitHubData } from './github.js';
import type { GitHubSection, PullRequest, PRReview } from '../types/output.js';

const makePR = (overrides: Partial<PullRequest> = {}): PullRequest => ({
  number: 1,
  title: 'Test PR',
  url: 'https://github.com/owner/repo/pull/1',
  state: 'open',
  createdAt: new Date().toISOString(),
  repo: 'owner/repo',
  ...overrides,
});

const makeReview = (overrides: Partial<PRReview> = {}): PRReview => ({
  prNumber: 1,
  prTitle: 'Test PR',
  url: 'https://github.com/owner/repo/pull/1',
  state: 'APPROVED',
  submittedAt: new Date().toISOString(),
  repo: 'owner/repo',
  ...overrides,
});

describe('parseGitHubData', () => {
  it('returns empty arrays for no activity', () => {
    const data: GitHubSection = { merged: [], opened: [], reviewsGiven: [], awaitingReview: [] };
    const result = parseGitHubData(data);
    expect(result.yesterdayItems).toHaveLength(0);
    expect(result.todayItems).toHaveLength(0);
    expect(result.stalePRs).toHaveLength(0);
  });

  it('includes merged PRs in yesterday items', () => {
    const data: GitHubSection = {
      merged: [makePR({ number: 42, title: 'Add auth', state: 'merged' })],
      opened: [],
      reviewsGiven: [],
      awaitingReview: [],
    };
    const result = parseGitHubData(data);
    expect(result.yesterdayItems).toHaveLength(1);
    expect(result.yesterdayItems[0]).toContain('Merged PR #42');
    expect(result.yesterdayItems[0]).toContain('Add auth');
  });

  it('includes opened PRs in yesterday items', () => {
    const data: GitHubSection = {
      merged: [],
      opened: [makePR({ number: 10, title: 'New feature' })],
      reviewsGiven: [],
      awaitingReview: [],
    };
    const result = parseGitHubData(data);
    expect(result.yesterdayItems).toHaveLength(1);
    expect(result.yesterdayItems[0]).toContain('Opened PR #10');
  });

  it('includes reviews given in yesterday items', () => {
    const data: GitHubSection = {
      merged: [],
      opened: [],
      reviewsGiven: [makeReview({ prNumber: 5, prTitle: 'Fix bug' })],
      awaitingReview: [],
    };
    const result = parseGitHubData(data);
    expect(result.yesterdayItems).toHaveLength(1);
    expect(result.yesterdayItems[0]).toContain('Reviewed PR #5');
  });

  it('includes awaiting review PRs in today items', () => {
    const data: GitHubSection = {
      merged: [],
      opened: [],
      reviewsGiven: [],
      awaitingReview: [makePR({ number: 7, title: 'Waiting' })],
    };
    const result = parseGitHubData(data);
    expect(result.todayItems).toHaveLength(1);
    expect(result.todayItems[0]).toContain('PR #7 awaiting review');
  });

  it('detects stale PRs (open > 3 days)', () => {
    const fourDaysAgo = new Date(Date.now() - 4 * 24 * 60 * 60 * 1000).toISOString();
    const data: GitHubSection = {
      merged: [],
      opened: [],
      reviewsGiven: [],
      awaitingReview: [makePR({ number: 99, title: 'Old PR', createdAt: fourDaysAgo })],
    };
    const result = parseGitHubData(data);
    expect(result.stalePRs).toHaveLength(1);
    expect(result.stalePRs[0].number).toBe(99);
  });

  it('does not flag recent PRs as stale', () => {
    const data: GitHubSection = {
      merged: [],
      opened: [],
      reviewsGiven: [],
      awaitingReview: [makePR({ number: 1, createdAt: new Date().toISOString() })],
    };
    const result = parseGitHubData(data);
    expect(result.stalePRs).toHaveLength(0);
  });

  it('combines all activity types', () => {
    const data: GitHubSection = {
      merged: [makePR({ number: 1, state: 'merged' })],
      opened: [makePR({ number: 2 })],
      reviewsGiven: [makeReview({ prNumber: 3 })],
      awaitingReview: [makePR({ number: 4 })],
    };
    const result = parseGitHubData(data);
    expect(result.yesterdayItems).toHaveLength(3);
    expect(result.todayItems).toHaveLength(1);
  });
});
