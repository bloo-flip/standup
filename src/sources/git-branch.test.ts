import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { execSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { getCurrentBranch } from './git-branch.js';

describe('getCurrentBranch', () => {
  let tmpDir: string;

  beforeAll(() => {
    tmpDir = mkdtempSync(join(tmpdir(), 'standup-branch-'));
    execSync('git init', { cwd: tmpDir, stdio: 'pipe' });
    execSync('git config user.name "Test User"', { cwd: tmpDir, stdio: 'pipe' });
    execSync('git config user.email "test@example.com"', { cwd: tmpDir, stdio: 'pipe' });
    execSync('git commit --allow-empty -m "init"', { cwd: tmpDir, stdio: 'pipe' });
  });

  afterAll(() => {
    rmSync(tmpDir, { recursive: true, force: true });
  });

  it('returns the current branch name', () => {
    const result = getCurrentBranch(tmpDir);
    expect(result.isDetached).toBe(false);
    expect(typeof result.name).toBe('string');
    expect(result.name.length).toBeGreaterThan(0);
  });

  it('returns a named branch after checkout', () => {
    execSync('git checkout -b feat/test-branch', { cwd: tmpDir, stdio: 'pipe' });
    const result = getCurrentBranch(tmpDir);
    expect(result.name).toBe('feat/test-branch');
    expect(result.isDetached).toBe(false);
  });

  it('detects detached HEAD', () => {
    const hash = execSync('git rev-parse HEAD', { cwd: tmpDir, stdio: 'pipe', encoding: 'utf-8' }).trim();
    execSync(`git checkout ${hash}`, { cwd: tmpDir, stdio: 'pipe', env: { ...process.env, GIT_ADVICE: '0' } });
    const result = getCurrentBranch(tmpDir);
    expect(result.isDetached).toBe(true);
    expect(result.detachedHash).toBeDefined();
    expect(result.detachedHash!.length).toBeGreaterThan(0);
    // Restore
    execSync('git checkout feat/test-branch', { cwd: tmpDir, stdio: 'pipe' });
  });
});
