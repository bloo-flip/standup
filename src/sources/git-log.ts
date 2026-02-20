import { execSync } from 'node:child_process';
import type { Commit, BranchGroup, YesterdaySection } from '../types/output.js';
import { getGitUser } from '../utils/git.js';

const FIELD_SEP = '||';
const FORMAT = ['%h', '%s', '%aI', '%D'].join(FIELD_SEP);

export interface GitLogOptions {
  since?: string;
  author?: string;
  cwd?: string;
}

function parseBranchFromRefs(refs: string): string {
  if (!refs) return '';
  const parts = refs.split(',').map((r) => r.trim());
  for (const part of parts) {
    if (part.startsWith('HEAD -> ')) return part.replace('HEAD -> ', '');
    if (!part.startsWith('tag:') && !part.includes('HEAD')) return part;
  }
  return '';
}

export function parseGitLogOutput(raw: string): Commit[] {
  if (!raw.trim()) return [];

  return raw
    .trim()
    .split('\n')
    .filter((line) => line.trim().length > 0)
    .map((line) => {
      const [hash = '', message = '', date = '', refs = ''] = line.split(FIELD_SEP);
      return {
        hash: hash.trim(),
        message: message.trim(),
        date: date.trim(),
        branch: parseBranchFromRefs(refs.trim()),
      };
    })
    .filter((c) => c.hash.length > 0);
}

function isMergeCommit(message: string): boolean {
  return /^Merge (branch|pull request|remote-tracking)/i.test(message);
}

function deduplicateCommits(commits: Commit[]): Commit[] {
  const seen = new Set<string>();
  return commits.filter((c) => {
    if (seen.has(c.hash)) return false;
    seen.add(c.hash);
    return true;
  });
}

function groupByBranch(commits: Commit[]): BranchGroup[] {
  const map = new Map<string, Commit[]>();
  for (const commit of commits) {
    const key = commit.branch || 'unknown';
    const group = map.get(key) ?? [];
    group.push(commit);
    map.set(key, group);
  }
  return Array.from(map.entries()).map(([branch, commits]) => ({
    branch,
    commits,
  }));
}

export function getGitLog(options: GitLogOptions = {}): YesterdaySection {
  const cwd = options.cwd ?? process.cwd();
  const author = options.author ?? getGitUser(cwd);
  const since = options.since ?? '24 hours ago';

  const cmd = `git log --all --author="${author}" --since="${since}" --format="${FORMAT}" --no-merges`;

  let raw = '';
  try {
    raw = execSync(cmd, {
      cwd,
      stdio: 'pipe',
      encoding: 'utf-8',
    });
  } catch {
    raw = '';
  }

  const commits = deduplicateCommits(parseGitLogOutput(raw));
  const grouped = groupByBranch(commits);

  const now = new Date();
  const sinceDate = new Date(now.getTime() - 24 * 60 * 60 * 1000);

  return {
    commits,
    grouped,
    timeWindow: {
      since: sinceDate.toISOString(),
      until: now.toISOString(),
    },
  };
}
