import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { execSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { parseBranchAges, getStaleBranches } from './git-stale.js';

describe('parseBranchAges', () => {
  it('returns empty array for empty input', () => {
    expect(parseBranchAges('', 7)).toEqual([]);
    expect(parseBranchAges('   ', 7)).toEqual([]);
  });

  it('identifies stale branches past threshold', () => {
    const tenDaysAgo = new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString();
    const raw = `old-feature||${tenDaysAgo}\n`;
    const result = parseBranchAges(raw, 7);
    expect(result).toHaveLength(1);
    expect(result[0].name).toBe('old-feature');
    expect(result[0].daysSinceLastCommit).toBeGreaterThanOrEqual(10);
  });

  it('excludes branches within threshold', () => {
    const yesterday = new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString();
    const raw = `active-branch||${yesterday}\n`;
    const result = parseBranchAges(raw, 7);
    expect(result).toHaveLength(0);
  });

  it('sorts by staleness descending', () => {
    const tenDaysAgo = new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString();
    const twentyDaysAgo = new Date(Date.now() - 20 * 24 * 60 * 60 * 1000).toISOString();
    const raw = `newer-stale||${tenDaysAgo}\nolder-stale||${twentyDaysAgo}\n`;
    const result = parseBranchAges(raw, 7);
    expect(result).toHaveLength(2);
    expect(result[0].name).toBe('older-stale');
    expect(result[1].name).toBe('newer-stale');
  });

  it('handles branch names with asterisk prefix (current branch)', () => {
    const tenDaysAgo = new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString();
    const raw = `* current-branch||${tenDaysAgo}\n`;
    const result = parseBranchAges(raw, 7);
    expect(result[0].name).toBe('current-branch');
  });

  it('skips HEAD entries', () => {
    const raw = `HEAD||2026-01-01T00:00:00Z\n`;
    const result = parseBranchAges(raw, 7);
    expect(result).toHaveLength(0);
  });

  it('skips lines with invalid dates', () => {
    const raw = `some-branch||not-a-date\n`;
    const result = parseBranchAges(raw, 7);
    expect(result).toHaveLength(0);
  });
});

describe('getStaleBranches (integration)', () => {
  let tmpDir: string;

  beforeAll(() => {
    tmpDir = mkdtempSync(join(tmpdir(), 'standup-stale-'));
    execSync('git init', { cwd: tmpDir, stdio: 'pipe' });
    execSync('git config user.name "Test User"', { cwd: tmpDir, stdio: 'pipe' });
    execSync('git config user.email "test@example.com"', { cwd: tmpDir, stdio: 'pipe' });

    // Create a commit on main
    execSync('git commit --allow-empty -m "init"', { cwd: tmpDir, stdio: 'pipe' });

    // Create a branch with a recent commit
    execSync('git checkout -b recent-branch', { cwd: tmpDir, stdio: 'pipe' });
    execSync('git commit --allow-empty -m "recent work"', { cwd: tmpDir, stdio: 'pipe' });

    // Create a branch with an old commit (backdate it)
    execSync('git checkout -b old-branch', { cwd: tmpDir, stdio: 'pipe' });
    const oldDate = new Date(Date.now() - 15 * 24 * 60 * 60 * 1000).toISOString();
    execSync('git commit --allow-empty -m "old work"', {
      cwd: tmpDir,
      stdio: 'pipe',
      env: { ...process.env, GIT_COMMITTER_DATE: oldDate, GIT_AUTHOR_DATE: oldDate },
    });

    execSync('git checkout recent-branch', { cwd: tmpDir, stdio: 'pipe' });
  });

  afterAll(() => {
    rmSync(tmpDir, { recursive: true, force: true });
  });

  it('detects stale branches', () => {
    const result = getStaleBranches({ cwd: tmpDir, thresholdDays: 7 });
    const names = result.map((b) => b.name);
    expect(names).toContain('old-branch');
    expect(names).not.toContain('recent-branch');
  });

  it('returns empty when threshold is very high', () => {
    const result = getStaleBranches({ cwd: tmpDir, thresholdDays: 365 });
    expect(result).toHaveLength(0);
  });
});
