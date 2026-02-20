import { execSync } from 'node:child_process';

export interface WorkingTreeStatus {
  staged: number;
  modified: number;
  untracked: number;
  isClean: boolean;
}

export function parseStatusOutput(raw: string): WorkingTreeStatus {
  let staged = 0;
  let modified = 0;
  let untracked = 0;

  const lines = raw.split('\n').filter((l) => l.length >= 2);

  for (const line of lines) {
    const index = line[0];
    const worktree = line[1];

    if (line.startsWith('??')) {
      untracked++;
      continue;
    }

    // Index column: staged changes
    if (index && index !== ' ' && index !== '?') {
      staged++;
    }

    // Worktree column: unstaged modifications
    if (worktree && worktree !== ' ' && worktree !== '?') {
      modified++;
    }
  }

  return {
    staged,
    modified,
    untracked,
    isClean: staged === 0 && modified === 0 && untracked === 0,
  };
}

export function getWorkingTreeStatus(cwd: string = process.cwd()): WorkingTreeStatus {
  try {
    const raw = execSync('git status --porcelain', {
      cwd,
      stdio: 'pipe',
      encoding: 'utf-8',
    });
    return parseStatusOutput(raw);
  } catch {
    return { staged: 0, modified: 0, untracked: 0, isClean: true };
  }
}
