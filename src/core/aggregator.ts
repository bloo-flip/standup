import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { homedir } from 'node:os';
import { execSync } from 'node:child_process';
import { getGitLog } from '../sources/git-log.js';
import { getCurrentBranch } from '../sources/git-branch.js';
import { getWorkingTreeStatus } from '../sources/git-status.js';
import { getStaleBranches } from '../sources/git-stale.js';
import type { Commit, BranchGroup, YesterdaySection, TodayContext } from '../types/output.js';
import type { StaleBranch } from '../sources/git-stale.js';
import type { WorkingTreeStatus } from '../sources/git-status.js';

export interface RepoResult {
  path: string;
  name: string;
  yesterday: YesterdaySection;
  today: TodayContext;
  staleBranches: StaleBranch[];
  error?: string;
}

export interface AggregatedData {
  yesterday: YesterdaySection;
  today: TodayContext;
  staleBranches: StaleBranch[];
  repos: RepoResult[];
  errors: string[];
}

function expandPath(p: string): string {
  if (p.startsWith('~/')) {
    return resolve(homedir(), p.slice(2));
  }
  return resolve(p);
}

function repoName(repoPath: string): string {
  return repoPath.split('/').filter(Boolean).pop() ?? repoPath;
}

function isGitRepoAt(dir: string): boolean {
  try {
    execSync('git rev-parse --is-inside-work-tree', { cwd: dir, stdio: 'pipe' });
    return true;
  } catch {
    return false;
  }
}

export function collectRepo(
  repoPath: string,
  options: { since?: string; author?: string },
): RepoResult {
  const expanded = expandPath(repoPath);
  const name = repoName(expanded);

  if (!existsSync(expanded)) {
    return {
      path: expanded,
      name,
      yesterday: { commits: [], grouped: [], timeWindow: { since: '', until: '' } },
      today: { branch: { name: '', isDetached: false }, workingTree: { staged: 0, modified: 0, untracked: 0, isClean: true } },
      staleBranches: [],
      error: `Path not found: ${expanded}`,
    };
  }

  if (!isGitRepoAt(expanded)) {
    return {
      path: expanded,
      name,
      yesterday: { commits: [], grouped: [], timeWindow: { since: '', until: '' } },
      today: { branch: { name: '', isDetached: false }, workingTree: { staged: 0, modified: 0, untracked: 0, isClean: true } },
      staleBranches: [],
      error: `Not a git repository: ${expanded}`,
    };
  }

  const yesterday = getGitLog({ since: options.since, author: options.author, cwd: expanded });
  const branch = getCurrentBranch(expanded);
  const workingTree = getWorkingTreeStatus(expanded);
  const staleBranches = getStaleBranches({ cwd: expanded });

  // Tag commits with repo name for multi-repo grouping
  for (const commit of yesterday.commits) {
    commit.branch = commit.branch ? `${name}/${commit.branch}` : name;
  }
  for (const group of yesterday.grouped) {
    group.branch = group.branch !== 'unknown' ? `${name}/${group.branch}` : name;
  }

  return {
    path: expanded,
    name,
    yesterday,
    today: { branch, workingTree },
    staleBranches,
  };
}

export function deduplicateCommits(commits: Commit[]): Commit[] {
  const seen = new Set<string>();
  return commits.filter((c) => {
    if (seen.has(c.hash)) return false;
    seen.add(c.hash);
    return true;
  });
}

export function aggregateRepos(
  repoPaths: string[],
  options: { since?: string; author?: string },
): AggregatedData {
  const repos: RepoResult[] = [];
  const errors: string[] = [];
  const allCommits: Commit[] = [];
  const allGroups: BranchGroup[] = [];
  let allStaleBranches: StaleBranch[] = [];

  // Merge working tree status across repos
  let totalStaged = 0;
  let totalModified = 0;
  let totalUntracked = 0;

  for (const repoPath of repoPaths) {
    const result = collectRepo(repoPath, options);
    repos.push(result);

    if (result.error) {
      errors.push(result.error);
      continue;
    }

    allCommits.push(...result.yesterday.commits);
    allGroups.push(...result.yesterday.grouped);
    allStaleBranches = [...allStaleBranches, ...result.staleBranches];
    totalStaged += result.today.workingTree.staged;
    totalModified += result.today.workingTree.modified;
    totalUntracked += result.today.workingTree.untracked;
  }

  const dedupedCommits = deduplicateCommits(allCommits);

  const now = new Date();
  const sinceDate = new Date(now.getTime() - 24 * 60 * 60 * 1000);

  const yesterday: YesterdaySection = {
    commits: dedupedCommits,
    grouped: allGroups,
    timeWindow: {
      since: sinceDate.toISOString(),
      until: now.toISOString(),
    },
  };

  // Use first repo's branch as primary, or summarize
  const firstValid = repos.find((r) => !r.error);
  const today: TodayContext = firstValid
    ? {
        branch: firstValid.today.branch,
        workingTree: {
          staged: totalStaged,
          modified: totalModified,
          untracked: totalUntracked,
          isClean: totalStaged === 0 && totalModified === 0 && totalUntracked === 0,
        },
      }
    : {
        branch: { name: 'unknown', isDetached: false },
        workingTree: { staged: 0, modified: 0, untracked: 0, isClean: true },
      };

  return {
    yesterday,
    today,
    staleBranches: allStaleBranches,
    repos,
    errors,
  };
}
