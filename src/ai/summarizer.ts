import OpenAI from 'openai';
import type { YesterdaySection, TodayContext, BlockersSection, GitHubSection, TicketsSection } from '../types/output.js';

export interface AiConfig {
  provider?: 'openai';
  model?: string;
  api_key_env?: string;
}

export interface SummarizeOptions {
  ai?: AiConfig;
  customPrompt?: string;
}

const DEFAULT_MODEL = 'gpt-4o-mini';
const DEFAULT_API_KEY_ENV = 'OPENAI_API_KEY';

const DEFAULT_PROMPT = `You are a concise standup assistant. Given the following developer activity data, write a natural-language standup update in 3-5 bullet points. Be specific, mention ticket/PR numbers when available, and keep each bullet under 15 words. Output only the bullet points, no preamble.`;

export function buildStandupContext(
  yesterday: YesterdaySection,
  today: TodayContext,
  blockers: BlockersSection,
  github?: GitHubSection | null,
  tickets?: TicketsSection | null,
): string {
  const parts: string[] = [];

  parts.push('## Yesterday');
  if (yesterday.commits.length === 0) {
    parts.push('No commits.');
  } else {
    for (const c of yesterday.commits) {
      parts.push(`- ${c.message} (${c.branch})`);
    }
  }

  if (github) {
    if (github.merged.length > 0) {
      parts.push('Merged PRs:');
      for (const pr of github.merged) parts.push(`- PR #${pr.number}: ${pr.title}`);
    }
    if (github.reviewsGiven.length > 0) {
      parts.push('Reviews given:');
      for (const r of github.reviewsGiven) parts.push(`- PR #${r.prNumber}: ${r.prTitle}`);
    }
    if (github.opened.length > 0) {
      parts.push('Opened PRs:');
      for (const pr of github.opened) parts.push(`- PR #${pr.number}: ${pr.title}`);
    }
  }

  if (tickets) {
    if (tickets.closed.length > 0) {
      parts.push('Closed tickets:');
      for (const t of tickets.closed) parts.push(`- ${t.id}: ${t.title}`);
    }
    if (tickets.moved.length > 0) {
      parts.push('Moved tickets:');
      for (const t of tickets.moved) parts.push(`- ${t.id} → ${t.status}: ${t.title}`);
    }
  }

  parts.push('## Today');
  parts.push(`Branch: ${today.branch.name}`);
  if (!today.workingTree.isClean) {
    parts.push(`${today.workingTree.modified} modified, ${today.workingTree.staged} staged, ${today.workingTree.untracked} untracked`);
  }

  if (github && github.awaitingReview.length > 0) {
    parts.push('PRs awaiting review:');
    for (const pr of github.awaitingReview) parts.push(`- PR #${pr.number}: ${pr.title}`);
  }

  if (tickets && tickets.inProgress.length > 0) {
    parts.push('In progress:');
    for (const t of tickets.inProgress) parts.push(`- ${t.id}: ${t.title}`);
  }

  if (blockers.hasBlockers) {
    parts.push('## Blockers');
    for (const b of blockers.blockers) parts.push(`- ${b.message}`);
  }

  return parts.join('\n');
}

export function getApiKey(config?: AiConfig): string | null {
  const envVar = config?.api_key_env ?? DEFAULT_API_KEY_ENV;
  return process.env[envVar] ?? null;
}

export async function summarize(
  yesterday: YesterdaySection,
  today: TodayContext,
  blockers: BlockersSection,
  options: SummarizeOptions = {},
  github?: GitHubSection | null,
  tickets?: TicketsSection | null,
): Promise<string | null> {
  const apiKey = getApiKey(options.ai);
  if (!apiKey) return null;

  const model = options.ai?.model ?? DEFAULT_MODEL;
  const systemPrompt = options.customPrompt ?? DEFAULT_PROMPT;
  const context = buildStandupContext(yesterday, today, blockers, github, tickets);

  const client = new OpenAI({ apiKey });

  try {
    const response = await client.chat.completions.create({
      model,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: context },
      ],
      temperature: 0.3,
      max_tokens: 300,
    });

    return response.choices[0]?.message?.content?.trim() ?? null;
  } catch {
    return null;
  }
}
