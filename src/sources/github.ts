import { Octokit } from '@octokit/rest';
import { execSync } from 'node:child_process';
import type { PullRequest, PRReview, GitHubSection } from '../types/output.js';

export interface GitHubOptions {
  token?: string;
  since?: string;
  username?: string;
}

function getToken(): string | null {
  // 1. Explicit env var
  if (process.env.GITHUB_TOKEN) return process.env.GITHUB_TOKEN;

  // 2. Try gh CLI auth
  try {
    const token = execSync('gh auth token', { stdio: 'pipe', encoding: 'utf-8' }).trim();
    if (token) return token;
  } catch {
    // gh not installed or not authenticated
  }

  return null;
}

function getRemoteOwnerRepo(): { owner: string; repo: string } | null {
  try {
    const url = execSync('git remote get-url origin', { stdio: 'pipe', encoding: 'utf-8' }).trim();
    // SSH: git@github.com:owner/repo.git
    const sshMatch = url.match(/github\.com[:/]([^/]+)\/([^/.]+)/);
    if (sshMatch) return { owner: sshMatch[1], repo: sshMatch[2] };
    // HTTPS: https://github.com/owner/repo.git
    const httpsMatch = url.match(/github\.com\/([^/]+)\/([^/.]+)/);
    if (httpsMatch) return { owner: httpsMatch[1], repo: httpsMatch[2] };
  } catch {
    // no remote
  }
  return null;
}

async function getUsername(octokit: Octokit, providedUsername?: string): Promise<string | null> {
  if (providedUsername) return providedUsername;
  try {
    const { data } = await octokit.users.getAuthenticated();
    return data.login;
  } catch {
    return null;
  }
}

export async function getGitHubData(options: GitHubOptions = {}): Promise<GitHubSection | null> {
  const token = options.token ?? getToken();
  if (!token) return null;

  const remote = getRemoteOwnerRepo();
  if (!remote) return null;

  const octokit = new Octokit({ auth: token });
  const username = await getUsername(octokit, options.username);
  if (!username) return null;

  const since = options.since ?? new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();

  const { owner, repo } = remote;
  const repoFullName = `${owner}/${repo}`;

  const merged: PullRequest[] = [];
  const opened: PullRequest[] = [];
  const awaitingReview: PullRequest[] = [];
  const reviewsGiven: PRReview[] = [];

  try {
    // Fetch PRs authored by user
    const { data: prs } = await octokit.pulls.list({
      owner,
      repo,
      state: 'all',
      sort: 'updated',
      direction: 'desc',
      per_page: 50,
    });

    for (const pr of prs) {
      if (pr.user?.login !== username) continue;

      const prData: PullRequest = {
        number: pr.number,
        title: pr.title,
        url: pr.html_url,
        state: pr.merged_at ? 'merged' : pr.state as 'open' | 'closed',
        createdAt: pr.created_at,
        mergedAt: pr.merged_at ?? undefined,
        repo: repoFullName,
      };

      if (pr.merged_at && new Date(pr.merged_at) >= new Date(since)) {
        merged.push(prData);
      } else if (pr.state === 'open' && new Date(pr.created_at) >= new Date(since)) {
        opened.push(prData);
      }

      // Check for PRs awaiting review (open, requested reviewers)
      if (pr.state === 'open' && pr.requested_reviewers && pr.requested_reviewers.length > 0) {
        awaitingReview.push(prData);
      }
    }

    // Fetch reviews given by user on recent PRs
    const { data: recentPrs } = await octokit.pulls.list({
      owner,
      repo,
      state: 'all',
      sort: 'updated',
      direction: 'desc',
      per_page: 30,
    });

    for (const pr of recentPrs) {
      try {
        const { data: reviews } = await octokit.pulls.listReviews({
          owner,
          repo,
          pull_number: pr.number,
        });

        for (const review of reviews) {
          if (review.user?.login !== username) continue;
          if (!review.submitted_at) continue;
          if (new Date(review.submitted_at) < new Date(since)) continue;

          reviewsGiven.push({
            prNumber: pr.number,
            prTitle: pr.title,
            url: pr.html_url,
            state: review.state,
            submittedAt: review.submitted_at,
            repo: repoFullName,
          });
        }
      } catch {
        // skip individual PR review fetch errors
      }
    }
  } catch {
    // API error — return what we have or null
    return null;
  }

  return { merged, opened, reviewsGiven, awaitingReview };
}

export function parseGitHubData(data: GitHubSection): {
  yesterdayItems: string[];
  todayItems: string[];
  stalePRs: PullRequest[];
} {
  const yesterdayItems: string[] = [];
  const todayItems: string[] = [];

  for (const pr of data.merged) {
    yesterdayItems.push(`Merged PR #${pr.number}: ${pr.title}`);
  }

  for (const review of data.reviewsGiven) {
    yesterdayItems.push(`Reviewed PR #${review.prNumber}: ${review.prTitle}`);
  }

  for (const pr of data.opened) {
    yesterdayItems.push(`Opened PR #${pr.number}: ${pr.title}`);
  }

  for (const pr of data.awaitingReview) {
    todayItems.push(`PR #${pr.number} awaiting review: ${pr.title}`);
  }

  // Stale PRs: open > 3 days with no review
  const threeDaysAgo = Date.now() - 3 * 24 * 60 * 60 * 1000;
  const stalePRs = data.awaitingReview.filter(
    (pr) => new Date(pr.createdAt).getTime() < threeDaysAgo,
  );

  return { yesterdayItems, todayItems, stalePRs };
}
