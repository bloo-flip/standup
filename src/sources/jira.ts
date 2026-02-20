import type { TicketItem, TicketsSection } from '../types/output.js';

export interface JiraConfig {
  token?: string;
  url?: string;
  email?: string;
  since?: string;
}

interface JiraIssue {
  key: string;
  fields: {
    summary: string;
    status: { name: string; statusCategory: { key: string } };
    updated: string;
  };
}

interface JiraSearchResponse {
  issues: JiraIssue[];
}

export async function getJiraData(config: JiraConfig = {}): Promise<TicketsSection | null> {
  const token = config.token ?? process.env.JIRA_TOKEN;
  const url = config.url ?? process.env.JIRA_URL;
  const email = config.email ?? process.env.JIRA_EMAIL;

  if (!token || !url || !email) return null;

  const since = config.since ?? new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  const sinceFormatted = since.slice(0, 10); // YYYY-MM-DD for JQL

  const jql = `assignee = currentUser() AND updated >= "${sinceFormatted}" ORDER BY updated DESC`;
  const searchUrl = `${url.replace(/\/$/, '')}/rest/api/3/search?jql=${encodeURIComponent(jql)}&maxResults=50&fields=summary,status,updated`;

  try {
    const auth = Buffer.from(`${email}:${token}`).toString('base64');
    const response = await fetch(searchUrl, {
      headers: {
        'Authorization': `Basic ${auth}`,
        'Accept': 'application/json',
      },
    });

    if (!response.ok) return null;

    const data = (await response.json()) as JiraSearchResponse;
    return parseJiraResponse(data, url);
  } catch {
    return null;
  }
}

export function parseJiraResponse(data: JiraSearchResponse, baseUrl: string): TicketsSection {
  const closed: TicketItem[] = [];
  const moved: TicketItem[] = [];
  const inProgress: TicketItem[] = [];
  const blocked: TicketItem[] = [];

  for (const issue of data.issues) {
    const categoryKey = issue.fields.status.statusCategory.key;
    const statusName = issue.fields.status.name;

    const ticket: TicketItem = {
      id: issue.key,
      title: issue.fields.summary,
      url: `${baseUrl.replace(/\/$/, '')}/browse/${issue.key}`,
      status: statusName,
      action: 'moved',
      source: 'jira',
      updatedAt: issue.fields.updated,
    };

    if (categoryKey === 'done') {
      ticket.action = 'closed';
      closed.push(ticket);
    } else if (categoryKey === 'indeterminate' && statusName.toLowerCase().includes('block')) {
      ticket.action = 'blocked';
      blocked.push(ticket);
    } else if (categoryKey === 'indeterminate') {
      ticket.action = 'in-progress';
      inProgress.push(ticket);
    } else {
      ticket.action = 'moved';
      moved.push(ticket);
    }
  }

  return { closed, moved, inProgress, blocked };
}

export function parseJiraData(data: TicketsSection): {
  yesterdayItems: string[];
  todayItems: string[];
  blockedTickets: TicketItem[];
} {
  const yesterdayItems: string[] = [];
  const todayItems: string[] = [];

  for (const ticket of data.closed) {
    yesterdayItems.push(`Closed ${ticket.id}: ${ticket.title}`);
  }
  for (const ticket of data.moved) {
    yesterdayItems.push(`${ticket.id} → ${ticket.status}: ${ticket.title}`);
  }
  for (const ticket of data.inProgress) {
    todayItems.push(`${ticket.id} (${ticket.status}): ${ticket.title}`);
  }

  return { yesterdayItems, todayItems, blockedTickets: data.blocked };
}
