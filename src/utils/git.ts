import { execSync } from 'node:child_process';

export function isGitRepo(cwd: string = process.cwd()): boolean {
  try {
    execSync('git rev-parse --is-inside-work-tree', {
      cwd,
      stdio: 'pipe',
      encoding: 'utf-8',
    });
    return true;
  } catch {
    return false;
  }
}

export function getGitUser(cwd: string = process.cwd()): string {
  try {
    return execSync('git config user.name', {
      cwd,
      stdio: 'pipe',
      encoding: 'utf-8',
    }).trim();
  } catch {
    return '';
  }
}

export function isGitInstalled(): boolean {
  try {
    execSync('git --version', { stdio: 'pipe' });
    return true;
  } catch {
    return false;
  }
}
