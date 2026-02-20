import type { YesterdaySection, TodayContext, BlockersSection, GitHubSection, TicketsSection, StandupData } from '../types/output.js';
import { createRequire } from 'node:module';
import { getGitUser } from '../utils/git.js';

const require = createRequire(import.meta.url);
const pkg = require('../../package.json') as { version: string };

export function formatJson(
  yesterday: YesterdaySection,
  today: TodayContext,
  blockers: BlockersSection,
  github?: GitHubSection | null,
  tickets?: TicketsSection | null,
): string {
  const data: StandupData = {
    version: pkg.version,
    generatedAt: new Date().toISOString(),
    author: getGitUser(),
    yesterday,
    today,
    blockers,
    ...(github ? { github } : {}),
    ...(tickets ? { tickets } : {}),
  };

  return JSON.stringify(data, null, 2);
}
