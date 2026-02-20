import { describe, it, expect } from 'vitest';
import { deduplicateCommits } from './aggregator.js';
import type { Commit, YesterdaySection, TodayContext } from '../types/output.js';

const makeCommit = (overrides: Partial<Commit> = {}): Commit => ({
  hash: 'abc1234',
  message: 'test commit',
  date: new Date().toISOString(),
  branch: 'main',
  ...overrides,
});

describe('deduplicateCommits', () => {
  it('returns empty array for empty input', () => {
    expect(deduplicateCommits([])).toHaveLength(0);
  });

  it('keeps unique commits', () => {
    const commits = [
      makeCommit({ hash: 'aaa' }),
      makeCommit({ hash: 'bbb' }),
      makeCommit({ hash: 'ccc' }),
    ];
    expect(deduplicateCommits(commits)).toHaveLength(3);
  });

  it('removes duplicate commits by hash', () => {
    const commits = [
      makeCommit({ hash: 'aaa', message: 'first' }),
      makeCommit({ hash: 'bbb', message: 'second' }),
      makeCommit({ hash: 'aaa', message: 'duplicate' }),
    ];
    const result = deduplicateCommits(commits);
    expect(result).toHaveLength(2);
    expect(result[0].message).toBe('first');
    expect(result[1].message).toBe('second');
  });

  it('preserves order of first occurrence', () => {
    const commits = [
      makeCommit({ hash: 'ccc' }),
      makeCommit({ hash: 'aaa' }),
      makeCommit({ hash: 'bbb' }),
      makeCommit({ hash: 'aaa' }),
    ];
    const result = deduplicateCommits(commits);
    expect(result.map((c) => c.hash)).toEqual(['ccc', 'aaa', 'bbb']);
  });

  it('handles all duplicates', () => {
    const commits = [
      makeCommit({ hash: 'aaa' }),
      makeCommit({ hash: 'aaa' }),
      makeCommit({ hash: 'aaa' }),
    ];
    expect(deduplicateCommits(commits)).toHaveLength(1);
  });
});
