import { describe, it, expect, afterAll } from 'vitest';
import { mkdtempSync, rmSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { initConfig } from './init.js';

describe('initConfig', () => {
  const dirs: string[] = [];

  function makeTmpDir(): string {
    const dir = mkdtempSync(join(tmpdir(), 'standup-init-'));
    dirs.push(dir);
    return dir;
  }

  afterAll(() => {
    for (const dir of dirs) {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('creates .standuprc in the target directory', () => {
    const dir = makeTmpDir();
    const result = initConfig(dir);
    expect(result.created).toBe(true);
    expect(result.path).toBe(join(dir, '.standuprc'));
    expect(existsSync(result.path)).toBe(true);
  });

  it('created file contains commented config options', () => {
    const dir = makeTmpDir();
    initConfig(dir);
    const content = readFileSync(join(dir, '.standuprc'), 'utf-8');
    expect(content).toContain('# since:');
    expect(content).toContain('# format:');
    expect(content).toContain('# verbose:');
    expect(content).toContain('# exclude_branches:');
  });

  it('does not overwrite existing config', () => {
    const dir = makeTmpDir();
    writeFileSync(join(dir, '.standuprc'), 'existing content');
    const result = initConfig(dir);
    expect(result.created).toBe(false);
    const content = readFileSync(join(dir, '.standuprc'), 'utf-8');
    expect(content).toBe('existing content');
  });
});
