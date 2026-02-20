import { LinearClient } from '@linear/sdk';
import type { TicketItem, TicketsSection } from '../types/output.js';

export async function getLinearData(options: { since?: string } = {}): Promise<TicketsSection | null> {
  const apiKey = process.env.LINEAR_API_KEY;
  if (!apiKey) return null;

  const client = new LinearClient({ apiKey });
  const since = options.since ?? new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  const sinceDate = new Date(since);

  try {
    const me = await client.viewer;
    const assignedIssues = await me.assignedIssues({
      orderBy: 'updatedAt' as any,
      first: 50,
      filter: {
        updatedAt: { gte: sinceDate },
      },
    });

    const closed: TicketItem[] = [];
    const moved: TicketItem[] = [];
    const inProgress: TicketItem[] = [];
    const blocked: TicketItem[] = [];

    for (const issue of assignedIssues.nodes) {
      const state = await issue.state;
      const stateName = state?.name ?? 'Unknown';
      const stateType = state?.type ?? '';

      const ticket: TicketItem = {
        id: issue.identifier,
        title: issue.title,
        url: issue.url,
        status: stateName,
        action: 'moved',
        source: 'linear',
        updatedAt: issue.updatedAt.toISOString(),
      };

      if (stateType === 'completed' || stateType === 'canceled') {
        ticket.action = 'closed';
        closed.push(ticket);
      } else if (stateType === 'started') {
        ticket.action = 'in-progress';
        inProgress.push(ticket);
      } else if (stateName.toLowerCase().includes('block')) {
        ticket.action = 'blocked';
        blocked.push(ticket);
      } else if (stateName.toLowerCase().includes('review')) {
        ticket.action = 'in-review';
        inProgress.push(ticket);
      } else {
        ticket.action = 'moved';
        moved.push(ticket);
      }
    }

    return { closed, moved, inProgress, blocked };
  } catch {
    return null;
  }
}

export function parseLinearData(data: TicketsSection): {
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
