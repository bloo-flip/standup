import { describe, it, expect } from 'vitest';
import { formatJson } from './json.js';
import type { YesterdaySection, TodayContext, BlockersSection } from '../types/output.js';

const yesterday: YesterdaySection = {
  commits: [
    { hash: 'abc1234', message: 'Fix login bug', date: '2026-02-20T09:00:00-05:00', branch: 'main' },
  ],
  grouped: [
    {
      branch: 'main',
      commits: [
        { hash: 'abc1234', message: 'Fix login bug', date: '2026-02-20T09:00:00-05:00', branch: 'main' },
      ],
    },
  ],
  timeWindow: { since: '2026-02-19T14:00:00.000Z', until: '2026-02-20T14:00:00.000Z' },
};

const today: TodayContext = {
  branch: { name: 'main', isDetached: false },
  workingTree: { staged: 1, modified: 2, untracked: 0, isClean: false },
};

const blockers: BlockersSection = {
  blockers: [
    { message: 'Stale branch', severity: 'warning', source: 'stale-branch' },
  ],
  hasBlockers: true,
};

const noBlockers: BlockersSection = { blockers: [], hasBlockers: false };

describe('formatJson', () => {
  it('produces valid JSON', () => {
    const output = formatJson(yesterday, today, noBlockers);
    expect(() => JSON.parse(output)).not.toThrow();
  });

  it('includes all top-level fields', () => {
    const output = formatJson(yesterday, today, noBlockers);
    const data = JSON.parse(output);
    expect(data).toHaveProperty('version');
    expect(data).toHaveProperty('generatedAt');
    expect(data).toHaveProperty('author');
    expect(data).toHaveProperty('yesterday');
    expect(data).toHaveProperty('today');
    expect(data).toHaveProperty('blockers');
  });

  it('includes commit data in yesterday section', () => {
    const output = formatJson(yesterday, today, noBlockers);
    const data = JSON.parse(output);
    expect(data.yesterday.commits).toHaveLength(1);
    expect(data.yesterday.commits[0].hash).toBe('abc1234');
    expect(data.yesterday.commits[0].message).toBe('Fix login bug');
  });

  it('includes branch and working tree in today section', () => {
    const output = formatJson(yesterday, today, noBlockers);
    const data = JSON.parse(output);
    expect(data.today.branch.name).toBe('main');
    expect(data.today.workingTree.staged).toBe(1);
    expect(data.today.workingTree.modified).toBe(2);
  });

  it('includes blockers when present', () => {
    const output = formatJson(yesterday, today, blockers);
    const data = JSON.parse(output);
    expect(data.blockers.hasBlockers).toBe(true);
    expect(data.blockers.blockers).toHaveLength(1);
    expect(data.blockers.blockers[0].message).toBe('Stale branch');
  });

  it('has stable key ordering (version first)', () => {
    const output = formatJson(yesterday, today, noBlockers);
    const keys = Object.keys(JSON.parse(output));
    expect(keys[0]).toBe('version');
    expect(keys[1]).toBe('generatedAt');
    expect(keys[2]).toBe('author');
  });

  it('generatedAt is a valid ISO date', () => {
    const output = formatJson(yesterday, today, noBlockers);
    const data = JSON.parse(output);
    const date = new Date(data.generatedAt);
    expect(date.getTime()).not.toBeNaN();
  });
});
