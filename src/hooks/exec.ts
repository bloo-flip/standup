import { execSync } from 'node:child_process';

export interface ExecResult {
  success: boolean;
  command: string;
  error?: string;
}

export function execHook(command: string, input: string): ExecResult {
  try {
    execSync(command, {
      input,
      stdio: ['pipe', 'inherit', 'pipe'],
      encoding: 'utf-8',
    });
    return { success: true, command };
  } catch (err: any) {
    return {
      success: false,
      command,
      error: err?.stderr?.trim() || err?.message || 'Unknown error',
    };
  }
}

export function dryRunExec(command: string, input: string): string {
  const preview = input.length > 200 ? input.slice(0, 200) + '...' : input;
  return `[dry-run] Would pipe output to: ${command}\n[dry-run] Payload (${input.length} chars):\n${preview}`;
}
