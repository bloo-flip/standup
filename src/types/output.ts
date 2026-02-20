export interface Commit {
  hash: string;
  message: string;
  date: string;
  branch: string;
}

export interface BranchGroup {
  branch: string;
  commits: Commit[];
}

export interface YesterdaySection {
  commits: Commit[];
  grouped: BranchGroup[];
  timeWindow: {
    since: string;
    until: string;
  };
}

export interface TodayContext {
  branch: {
    name: string;
    isDetached: boolean;
    detachedHash?: string;
  };
  workingTree: {
    staged: number;
    modified: number;
    untracked: number;
    isClean: boolean;
  };
}

export type BlockerSeverity = 'warning' | 'info';

export interface Blocker {
  message: string;
  severity: BlockerSeverity;
  source: string;
}

export interface BlockersSection {
  blockers: Blocker[];
  hasBlockers: boolean;
}

export interface PullRequest {
  number: number;
  title: string;
  url: string;
  state: 'open' | 'closed' | 'merged';
  createdAt: string;
  mergedAt?: string;
  repo: string;
}

export interface PRReview {
  prNumber: number;
  prTitle: string;
  url: string;
  state: string;
  submittedAt: string;
  repo: string;
}

export interface GitHubSection {
  merged: PullRequest[];
  opened: PullRequest[];
  reviewsGiven: PRReview[];
  awaitingReview: PullRequest[];
}

export type TicketSource = 'linear' | 'jira';
export type TicketAction = 'closed' | 'moved' | 'commented' | 'in-progress' | 'blocked' | 'in-review';

export interface TicketItem {
  id: string;
  title: string;
  url: string;
  status: string;
  action: TicketAction;
  source: TicketSource;
  updatedAt: string;
}

export interface TicketsSection {
  closed: TicketItem[];
  moved: TicketItem[];
  inProgress: TicketItem[];
  blocked: TicketItem[];
}

export interface StandupData {
  version: string;
  generatedAt: string;
  author: string;
  yesterday: YesterdaySection;
  today: TodayContext;
  blockers: BlockersSection;
  github?: GitHubSection;
  tickets?: TicketsSection;
}
