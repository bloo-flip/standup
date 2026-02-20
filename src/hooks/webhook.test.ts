import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { dryRunWebhook } from './webhook.js';

describe('dryRunWebhook', () => {
  it('shows URL and payload preview', () => {
    const output = dryRunWebhook('https://hooks.slack.com/test', 'standup output');
    expect(output).toContain('[dry-run]');
    expect(output).toContain('https://hooks.slack.com/test');
    expect(output).toContain('standup output');
  });

  it('truncates long payloads', () => {
    const longPayload = 'x'.repeat(500);
    const output = dryRunWebhook('https://example.com', longPayload);
    expect(output).toContain('...');
    expect(output).toContain('500 chars');
  });

  it('does not truncate short payloads', () => {
    const output = dryRunWebhook('https://example.com', 'short');
    expect(output).not.toContain('...');
  });
});
