import { describe, it, expect, afterAll } from 'vitest';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { loadConfig, getConfigPath } from './loader.js';

describe('loadConfig', () => {
  const dirs: string[] = [];

  function makeTmpDir(): string {
    const dir = mkdtempSync(join(tmpdir(), 'standup-config-'));
    dirs.push(dir);
    return dir;
  }

  afterAll(() => {
    for (const dir of dirs) {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('returns defaults when no config file exists', () => {
    const dir = makeTmpDir();
    const config = loadConfig(dir);
    expect(config).toEqual({});
  });

  it('loads JSON config from .standuprc', () => {
    const dir = makeTmpDir();
    writeFileSync(join(dir, '.standuprc'), JSON.stringify({ since: '2 days ago', verbose: true }));
    const config = loadConfig(dir);
    expect(config.since).toBe('2 days ago');
    expect(config.verbose).toBe(true);
  });

  it('loads JSON config from .standuprc.json', () => {
    const dir = makeTmpDir();
    writeFileSync(join(dir, '.standuprc.json'), JSON.stringify({ format: 'markdown' }));
    const config = loadConfig(dir);
    expect(config.format).toBe('markdown');
  });

  it('returns defaults for malformed config', () => {
    const dir = makeTmpDir();
    writeFileSync(join(dir, '.standuprc'), '{ invalid json !!!');
    const config = loadConfig(dir);
    expect(config).toEqual({});
  });
});

describe('getConfigPath', () => {
  const dirs: string[] = [];

  function makeTmpDir(): string {
    const dir = mkdtempSync(join(tmpdir(), 'standup-configpath-'));
    dirs.push(dir);
    return dir;
  }

  afterAll(() => {
    for (const dir of dirs) {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('returns null when no config exists', () => {
    const dir = makeTmpDir();
    expect(getConfigPath(dir)).toBeNull();
  });

  it('returns path when config exists', () => {
    const dir = makeTmpDir();
    writeFileSync(join(dir, '.standuprc'), JSON.stringify({ verbose: true }));
    const path = getConfigPath(dir);
    expect(path).toBe(join(dir, '.standuprc'));
  });
});
