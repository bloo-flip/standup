import { describe, it, expect } from 'vitest';
import { execHook, dryRunExec } from './exec.js';

describe('execHook', () => {
  it('pipes input to a command successfully', () => {
    const result = execHook('cat', 'hello world');
    expect(result.success).toBe(true);
    expect(result.command).toBe('cat');
  });

  it('returns error for invalid command', () => {
    const result = execHook('nonexistent_command_xyz_12345', 'test');
    expect(result.success).toBe(false);
    expect(result.error).toBeDefined();
  });

  it('pipes multi-line input', () => {
    const result = execHook('wc -l', 'line1\nline2\nline3');
    expect(result.success).toBe(true);
  });
});

describe('dryRunExec', () => {
  it('shows command and payload preview', () => {
    const output = dryRunExec('pbcopy', 'test output');
    expect(output).toContain('[dry-run]');
    expect(output).toContain('pbcopy');
    expect(output).toContain('test output');
  });

  it('truncates long payloads', () => {
    const longPayload = 'x'.repeat(500);
    const output = dryRunExec('pbcopy', longPayload);
    expect(output).toContain('...');
    expect(output).toContain('500 chars');
  });

  it('does not truncate short payloads', () => {
    const output = dryRunExec('pbcopy', 'short');
    expect(output).not.toContain('...');
  });
});
