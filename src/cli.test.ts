import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { execSync } from 'node:child_process';
import { resolve } from 'node:path';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const CLI_PATH = resolve(import.meta.dirname, 'cli.ts');
const PROJECT_ROOT = resolve(import.meta.dirname, '..');

function stripAnsi(str: string): string {
  return str.replace(/\u001b\[[0-9;]*m/g, '');
}

function run(args: string = '', cwd: string = PROJECT_ROOT): { stdout: string; stderr: string; exitCode: number } {
  try {
    const stdout = execSync(`npx tsx ${CLI_PATH} ${args}`, {
      encoding: 'utf-8',
      cwd,
      env: { ...process.env, FORCE_COLOR: '0' },
    });
    return { stdout: stdout.trim(), stderr: '', exitCode: 0 };
  } catch (error: unknown) {
    const err = error as { stdout?: string; stderr?: string; status?: number };
    return {
      stdout: (err.stdout ?? '').trim(),
      stderr: (err.stderr ?? '').trim(),
      exitCode: err.status ?? 1,
    };
  }
}

describe('standup CLI', () => {
  it('boots without error and exits 0', () => {
    const result = run();
    expect(result.exitCode).toBe(0);
  });

  it('prints the standup box with Yesterday section', () => {
    const result = run();
    const output = stripAnsi(result.stdout);
    expect(output).toContain('standup');
    expect(output).toContain('Yesterday');
  });

  it('--version flag prints version and exits 0', () => {
    const result = run('--version');
    expect(result.exitCode).toBe(0);
    expect(result.stdout).toMatch(/^\d+\.\d+\.\d+$/);
  });

  it('--help flag prints usage with examples and exits 0', () => {
    const result = run('--help');
    expect(result.exitCode).toBe(0);
    const output = stripAnsi(result.stdout);
    expect(output).toContain('standup');
    expect(output).toContain('Generate a ready-to-paste standup summary');
    expect(output).toContain('--since');
    expect(output).toContain('--author');
    expect(output).toContain('--quiet');
    expect(output).toContain('--verbose');
    expect(output).toContain('--no-color');
    expect(output).toContain('Examples:');
  });

  it('exits 1 with formatted error when not in a git repo', () => {
    const tmpDir = mkdtempSync(join(tmpdir(), 'standup-nogit-'));
    try {
      const result = run('', tmpDir);
      expect(result.exitCode).toBe(1);
      expect(result.stderr).toContain('Not a git repository');
      expect(result.stderr).toContain('Run this command inside a git repository');
    } finally {
      rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it('--quiet suppresses box chrome', () => {
    const result = run('--quiet');
    const output = stripAnsi(result.stdout);
    expect(result.exitCode).toBe(0);
    expect(output).toContain('Yesterday');
    expect(output).not.toContain('┌');
    expect(output).not.toContain('┘');
  });

  it('--verbose shows commit hashes and timestamps', () => {
    const result = run('--verbose');
    const output = stripAnsi(result.stdout);
    expect(result.exitCode).toBe(0);
    expect(output).toMatch(/[a-f0-9]{7}/);
    expect(output).toMatch(/ago/);
  });

  it('default mode hides commit hashes', () => {
    const result = run();
    const output = stripAnsi(result.stdout);
    expect(output).toContain('Yesterday');
    expect(output).not.toMatch(/[a-f0-9]{7}.*ago/);
  });

  it('--json outputs valid JSON with all fields', () => {
    const result = run('--json');
    expect(result.exitCode).toBe(0);
    const data = JSON.parse(result.stdout);
    expect(data).toHaveProperty('version');
    expect(data).toHaveProperty('generatedAt');
    expect(data).toHaveProperty('author');
    expect(data).toHaveProperty('yesterday');
    expect(data).toHaveProperty('today');
    expect(data).toHaveProperty('blockers');
  });

  it('--json suppresses box chrome and spinner', () => {
    const result = run('--json');
    const output = result.stdout;
    expect(output).not.toContain('┌');
    expect(output).not.toContain('Gathering data');
    expect(() => JSON.parse(output)).not.toThrow();
  });

  it('--format json is equivalent to --json', () => {
    const result = run('--format json');
    expect(result.exitCode).toBe(0);
    const data = JSON.parse(result.stdout);
    expect(data).toHaveProperty('version');
    expect(data).toHaveProperty('yesterday');
  });

  it('--format markdown outputs markdown headings', () => {
    const result = run('--format markdown');
    expect(result.exitCode).toBe(0);
    expect(result.stdout).toContain('## Yesterday');
    expect(result.stdout).toContain('## Today');
    expect(result.stdout).toContain('## Blockers');
  });

  it('--help shows --json and --format flags', () => {
    const result = run('--help');
    const output = stripAnsi(result.stdout);
    expect(output).toContain('--json');
    expect(output).toContain('--format');
  });
});

describe('standup CLI — integration with seeded repo', () => {
  let tmpDir: string;

  beforeAll(() => {
    tmpDir = mkdtempSync(join(tmpdir(), 'standup-test-'));
    execSync('git init', { cwd: tmpDir, stdio: 'pipe' });
    execSync('git config user.name "Test User"', { cwd: tmpDir, stdio: 'pipe' });
    execSync('git config user.email "test@example.com"', { cwd: tmpDir, stdio: 'pipe' });

    execSync('git checkout -b feat/auth', { cwd: tmpDir, stdio: 'pipe' });
    execSync('touch auth.ts', { cwd: tmpDir, stdio: 'pipe' });
    execSync('git add .', { cwd: tmpDir, stdio: 'pipe' });
    execSync('git commit -m "Add authentication module" --allow-empty-message', {
      cwd: tmpDir,
      stdio: 'pipe',
      env: { ...process.env, GIT_COMMITTER_DATE: new Date().toISOString(), GIT_AUTHOR_DATE: new Date().toISOString() },
    });

    execSync('git checkout -b fix/login-bug', { cwd: tmpDir, stdio: 'pipe' });
    execSync('touch login-fix.ts', { cwd: tmpDir, stdio: 'pipe' });
    execSync('git add .', { cwd: tmpDir, stdio: 'pipe' });
    execSync('git commit -m "Fix login redirect loop"', {
      cwd: tmpDir,
      stdio: 'pipe',
      env: { ...process.env, GIT_COMMITTER_DATE: new Date().toISOString(), GIT_AUTHOR_DATE: new Date().toISOString() },
    });
  });

  afterAll(() => {
    rmSync(tmpDir, { recursive: true, force: true });
  });

  it('shows commits from seeded repo', () => {
    const result = run('--author "Test User"', tmpDir);
    const output = stripAnsi(result.stdout);
    expect(result.exitCode).toBe(0);
    expect(output).toContain('Yesterday');
    expect(output).toContain('Add authentication module');
    expect(output).toContain('Fix login redirect loop');
  });

  it('shows branch grouping', () => {
    const result = run('--author "Test User"', tmpDir);
    const output = stripAnsi(result.stdout);
    expect(output).toContain('feat/auth');
    expect(output).toContain('fix/login-bug');
  });

  it('shows no commits for unknown author', () => {
    const result = run('--author "Nobody"', tmpDir);
    const output = stripAnsi(result.stdout);
    expect(result.exitCode).toBe(0);
    expect(output).toContain('No commits found in the last 24 hours.');
  });

  it('respects --since flag', () => {
    const result = run('--author "Test User" --since "1 second ago"', tmpDir);
    const output = stripAnsi(result.stdout);
    expect(result.exitCode).toBe(0);
    expect(output).toContain('No commits found');
  });

  it('shows Today section with current branch', () => {
    const result = run('--author "Test User"', tmpDir);
    const output = stripAnsi(result.stdout);
    expect(output).toContain('Today');
    expect(output).toContain('On branch: fix/login-bug');
  });

  it('shows working tree status when files are modified', () => {
    // Create an untracked file to make the tree dirty
    execSync('touch temp-untracked.ts', { cwd: tmpDir, stdio: 'pipe' });
    const result = run('--author "Test User"', tmpDir);
    const output = stripAnsi(result.stdout);
    expect(output).toContain('untracked');
    // Cleanup
    rmSync(join(tmpDir, 'temp-untracked.ts'));
  });

  it('shows clean working tree when nothing is changed', () => {
    const result = run('--author "Test User"', tmpDir);
    const output = stripAnsi(result.stdout);
    expect(output).toContain('Working tree is clean.');
  });

  it('shows Blockers section with no blockers in fresh repo', () => {
    const result = run('--author "Test User"', tmpDir);
    const output = stripAnsi(result.stdout);
    expect(output).toContain('Blockers');
    expect(output).toContain('No blockers detected.');
  });
});

describe('standup CLI — blockers with stale branch', () => {
  let tmpDir: string;

  beforeAll(() => {
    tmpDir = mkdtempSync(join(tmpdir(), 'standup-blockers-'));
    execSync('git init', { cwd: tmpDir, stdio: 'pipe' });
    execSync('git config user.name "Test User"', { cwd: tmpDir, stdio: 'pipe' });
    execSync('git config user.email "test@example.com"', { cwd: tmpDir, stdio: 'pipe' });

    // Recent commit on main
    execSync('git commit --allow-empty -m "init"', {
      cwd: tmpDir,
      stdio: 'pipe',
      env: { ...process.env, GIT_COMMITTER_DATE: new Date().toISOString(), GIT_AUTHOR_DATE: new Date().toISOString() },
    });

    // Create a stale branch with a 15-day-old commit
    execSync('git checkout -b stale/old-feature', { cwd: tmpDir, stdio: 'pipe' });
    const oldDate = new Date(Date.now() - 15 * 24 * 60 * 60 * 1000).toISOString();
    execSync('git commit --allow-empty -m "old work"', {
      cwd: tmpDir,
      stdio: 'pipe',
      env: { ...process.env, GIT_COMMITTER_DATE: oldDate, GIT_AUTHOR_DATE: oldDate },
    });

    // Go back to main
    execSync('git checkout master || git checkout main', { cwd: tmpDir, stdio: 'pipe', shell: '/bin/zsh' });
  });

  afterAll(() => {
    rmSync(tmpDir, { recursive: true, force: true });
  });

  it('detects stale branch as a blocker', () => {
    const result = run('--author "Test User"', tmpDir);
    const output = stripAnsi(result.stdout);
    expect(output).toContain('Blockers');
    expect(output).toContain('stale/old-feature');
    expect(output).not.toContain('No blockers detected.');
  });
});
