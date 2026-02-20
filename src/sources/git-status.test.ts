import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { execSync, execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { parseStatusOutput, getWorkingTreeStatus } from './git-status.js';

describe('parseStatusOutput', () => {
  it('returns clean status for empty input', () => {
    const result = parseStatusOutput('');
    expect(result.isClean).toBe(true);
    expect(result.staged).toBe(0);
    expect(result.modified).toBe(0);
    expect(result.untracked).toBe(0);
  });

  it('counts untracked files', () => {
    const raw = '?? newfile.ts\n?? another.ts\n';
    const result = parseStatusOutput(raw);
    expect(result.untracked).toBe(2);
    expect(result.staged).toBe(0);
    expect(result.modified).toBe(0);
    expect(result.isClean).toBe(false);
  });

  it('counts staged files', () => {
    const raw = 'A  staged.ts\nM  modified-and-staged.ts\n';
    const result = parseStatusOutput(raw);
    expect(result.staged).toBe(2);
    expect(result.modified).toBe(0);
  });

  it('counts modified (unstaged) files', () => {
    const raw = ' M unstaged.ts\n M another.ts\n';
    const result = parseStatusOutput(raw);
    expect(result.modified).toBe(2);
    expect(result.staged).toBe(0);
  });

  it('counts both staged and modified for same file', () => {
    const raw = 'MM both.ts\n';
    const result = parseStatusOutput(raw);
    expect(result.staged).toBe(1);
    expect(result.modified).toBe(1);
  });

  it('handles mixed status output', () => {
    const raw = 'M  staged.ts\n M unstaged.ts\n?? untracked.ts\nA  new.ts\n';
    const result = parseStatusOutput(raw);
    expect(result.staged).toBe(2);
    expect(result.modified).toBe(1);
    expect(result.untracked).toBe(1);
    expect(result.isClean).toBe(false);
  });
});

describe('getWorkingTreeStatus (integration)', () => {
  let tmpDir: string;

  beforeAll(() => {
    tmpDir = mkdtempSync(join(tmpdir(), 'standup-status-'));
    execSync('git init', { cwd: tmpDir, stdio: 'pipe' });
    execSync('git config user.name "Test User"', { cwd: tmpDir, stdio: 'pipe' });
    execSync('git config user.email "test@example.com"', { cwd: tmpDir, stdio: 'pipe' });
    writeFileSync(join(tmpDir, 'initial.ts'), 'export const x = 1;');
    execSync('git add .', { cwd: tmpDir, stdio: 'pipe' });
    execSync('git commit -m "init"', { cwd: tmpDir, stdio: 'pipe' });
  });

  afterAll(() => {
    rmSync(tmpDir, { recursive: true, force: true });
  });

  it('reports clean working tree', () => {
    const result = getWorkingTreeStatus(tmpDir);
    expect(result.isClean).toBe(true);
  });

  it('detects modified files', () => {
    writeFileSync(join(tmpDir, 'initial.ts'), 'export const x = 2;');
    const result = getWorkingTreeStatus(tmpDir);
    expect(result.modified).toBe(1);
    expect(result.isClean).toBe(false);
    // Reset
    execSync('git checkout -- .', { cwd: tmpDir, stdio: 'pipe' });
  });

  it('detects staged files', () => {
    writeFileSync(join(tmpDir, 'initial.ts'), 'export const x = 3;');
    execSync('git add .', { cwd: tmpDir, stdio: 'pipe' });
    const result = getWorkingTreeStatus(tmpDir);
    expect(result.staged).toBe(1);
    expect(result.isClean).toBe(false);
    // Reset
    execSync('git reset HEAD .', { cwd: tmpDir, stdio: 'pipe' });
    execSync('git checkout -- .', { cwd: tmpDir, stdio: 'pipe' });
  });

  it('detects untracked files', () => {
    writeFileSync(join(tmpDir, 'newfile.ts'), 'new');
    const result = getWorkingTreeStatus(tmpDir);
    expect(result.untracked).toBe(1);
    // Cleanup
    rmSync(join(tmpDir, 'newfile.ts'));
  });
});
