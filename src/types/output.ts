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

export interface StandupData {
  version: string;
  generatedAt: string;
  author: string;
  yesterday: YesterdaySection;
  today: TodayContext;
  blockers: BlockersSection;
}
