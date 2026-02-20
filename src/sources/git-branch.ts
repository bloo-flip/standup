import { execSync } from 'node:child_process';

export interface BranchInfo {
  name: string;
  isDetached: boolean;
  detachedHash?: string;
}

export function getCurrentBranch(cwd: string = process.cwd()): BranchInfo {
  try {
    const name = execSync('git symbolic-ref --short HEAD', {
      cwd,
      stdio: 'pipe',
      encoding: 'utf-8',
    }).trim();
    return { name, isDetached: false };
  } catch {
    // Detached HEAD — fall back to commit hash
    try {
      const hash = execSync('git rev-parse --short HEAD', {
        cwd,
        stdio: 'pipe',
        encoding: 'utf-8',
      }).trim();
      return { name: hash, isDetached: true, detachedHash: hash };
    } catch {
      return { name: 'unknown', isDetached: false };
    }
  }
}
