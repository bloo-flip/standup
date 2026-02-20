import { execSync } from 'node:child_process';

export interface StaleBranch {
  name: string;
  lastCommitDate: string;
  daysSinceLastCommit: number;
}

export interface StaleBranchOptions {
  thresholdDays?: number;
  cwd?: string;
}

export function parseBranchAges(raw: string, thresholdDays: number): StaleBranch[] {
  if (!raw.trim()) return [];

  const now = Date.now();
  const stale: StaleBranch[] = [];

  const lines = raw.trim().split('\n').filter((l) => l.trim().length > 0);

  for (const line of lines) {
    const parts = line.trim().split('||');
    if (parts.length < 2) continue;

    const name = parts[0].trim().replace(/^\* /, '');
    const dateStr = parts[1].trim();

    if (!name || !dateStr || name === 'HEAD') continue;

    const commitTime = new Date(dateStr).getTime();
    if (isNaN(commitTime)) continue;

    const daysSince = Math.floor((now - commitTime) / (1000 * 60 * 60 * 24));

    if (daysSince >= thresholdDays) {
      stale.push({
        name,
        lastCommitDate: dateStr,
        daysSinceLastCommit: daysSince,
      });
    }
  }

  return stale.sort((a, b) => b.daysSinceLastCommit - a.daysSinceLastCommit);
}

export function getStaleBranches(options: StaleBranchOptions = {}): StaleBranch[] {
  const cwd = options.cwd ?? process.cwd();
  const thresholdDays = options.thresholdDays ?? 7;

  try {
    const raw = execSync(
      'git for-each-ref --format="%(refname:short)||%(committerdate:iso8601)" refs/heads/',
      { cwd, stdio: 'pipe', encoding: 'utf-8' },
    );
    return parseBranchAges(raw, thresholdDays);
  } catch {
    return [];
  }
}
