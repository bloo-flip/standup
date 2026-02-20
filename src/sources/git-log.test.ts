import { describe, it, expect } from 'vitest';
import { parseGitLogOutput } from './git-log.js';

describe('parseGitLogOutput', () => {
  it('parses a single commit line', () => {
    const raw = 'abc1234||Fix login bug||2026-02-20T09:00:00-05:00||HEAD -> main';
    const commits = parseGitLogOutput(raw);
    expect(commits).toHaveLength(1);
    expect(commits[0]).toEqual({
      hash: 'abc1234',
      message: 'Fix login bug',
      date: '2026-02-20T09:00:00-05:00',
      branch: 'main',
    });
  });

  it('parses multiple commit lines', () => {
    const raw = [
      'abc1234||Fix login bug||2026-02-20T09:00:00-05:00||HEAD -> main',
      'def5678||Add user model||2026-02-20T08:00:00-05:00||',
      'ghi9012||Update tests||2026-02-19T17:00:00-05:00||feat/auth',
    ].join('\n');
    const commits = parseGitLogOutput(raw);
    expect(commits).toHaveLength(3);
    expect(commits[0].message).toBe('Fix login bug');
    expect(commits[1].message).toBe('Add user model');
    expect(commits[2].branch).toBe('feat/auth');
  });

  it('returns empty array for empty input', () => {
    expect(parseGitLogOutput('')).toEqual([]);
    expect(parseGitLogOutput('   ')).toEqual([]);
    expect(parseGitLogOutput('\n\n')).toEqual([]);
  });

  it('handles commits with no branch refs', () => {
    const raw = 'abc1234||Some work||2026-02-20T09:00:00-05:00||';
    const commits = parseGitLogOutput(raw);
    expect(commits[0].branch).toBe('');
  });

  it('extracts branch from HEAD -> ref', () => {
    const raw = 'abc1234||Work||2026-02-20T09:00:00-05:00||HEAD -> feat/new-feature';
    const commits = parseGitLogOutput(raw);
    expect(commits[0].branch).toBe('feat/new-feature');
  });

  it('extracts branch from non-HEAD ref', () => {
    const raw = 'abc1234||Work||2026-02-20T09:00:00-05:00||origin/develop';
    const commits = parseGitLogOutput(raw);
    expect(commits[0].branch).toBe('origin/develop');
  });

  it('ignores tag refs', () => {
    const raw = 'abc1234||Work||2026-02-20T09:00:00-05:00||tag: v1.0.0, HEAD -> main';
    const commits = parseGitLogOutput(raw);
    expect(commits[0].branch).toBe('main');
  });

  it('filters out lines with no hash', () => {
    const raw = '||no hash here||2026-02-20T09:00:00-05:00||main';
    const commits = parseGitLogOutput(raw);
    expect(commits).toHaveLength(0);
  });
});
