import { describe, it, expect } from 'vitest';
import { parseLinearData } from './linear.js';
import type { TicketsSection, TicketItem } from '../types/output.js';

const makeTicket = (overrides: Partial<TicketItem> = {}): TicketItem => ({
  id: 'ENG-1',
  title: 'Test ticket',
  url: 'https://linear.app/team/issue/ENG-1',
  status: 'In Progress',
  action: 'in-progress',
  source: 'linear',
  updatedAt: new Date().toISOString(),
  ...overrides,
});

describe('parseLinearData', () => {
  it('returns empty arrays for no activity', () => {
    const data: TicketsSection = { closed: [], moved: [], inProgress: [], blocked: [] };
    const result = parseLinearData(data);
    expect(result.yesterdayItems).toHaveLength(0);
    expect(result.todayItems).toHaveLength(0);
    expect(result.blockedTickets).toHaveLength(0);
  });

  it('includes closed tickets in yesterday items', () => {
    const data: TicketsSection = {
      closed: [makeTicket({ id: 'ENG-10', title: 'Fix auth', action: 'closed', status: 'Done' })],
      moved: [],
      inProgress: [],
      blocked: [],
    };
    const result = parseLinearData(data);
    expect(result.yesterdayItems).toHaveLength(1);
    expect(result.yesterdayItems[0]).toContain('Closed ENG-10');
    expect(result.yesterdayItems[0]).toContain('Fix auth');
  });

  it('includes moved tickets in yesterday items', () => {
    const data: TicketsSection = {
      closed: [],
      moved: [makeTicket({ id: 'ENG-20', title: 'Refactor API', action: 'moved', status: 'In Review' })],
      inProgress: [],
      blocked: [],
    };
    const result = parseLinearData(data);
    expect(result.yesterdayItems).toHaveLength(1);
    expect(result.yesterdayItems[0]).toContain('ENG-20');
    expect(result.yesterdayItems[0]).toContain('In Review');
  });

  it('includes in-progress tickets in today items', () => {
    const data: TicketsSection = {
      closed: [],
      moved: [],
      inProgress: [makeTicket({ id: 'ENG-30', title: 'Build dashboard', status: 'In Progress' })],
      blocked: [],
    };
    const result = parseLinearData(data);
    expect(result.todayItems).toHaveLength(1);
    expect(result.todayItems[0]).toContain('ENG-30');
    expect(result.todayItems[0]).toContain('In Progress');
  });

  it('returns blocked tickets', () => {
    const data: TicketsSection = {
      closed: [],
      moved: [],
      inProgress: [],
      blocked: [makeTicket({ id: 'ENG-40', title: 'Blocked task', action: 'blocked' })],
    };
    const result = parseLinearData(data);
    expect(result.blockedTickets).toHaveLength(1);
    expect(result.blockedTickets[0].id).toBe('ENG-40');
  });

  it('combines all activity types', () => {
    const data: TicketsSection = {
      closed: [makeTicket({ id: 'ENG-1', action: 'closed' })],
      moved: [makeTicket({ id: 'ENG-2', action: 'moved' })],
      inProgress: [makeTicket({ id: 'ENG-3', action: 'in-progress' })],
      blocked: [makeTicket({ id: 'ENG-4', action: 'blocked' })],
    };
    const result = parseLinearData(data);
    expect(result.yesterdayItems).toHaveLength(2);
    expect(result.todayItems).toHaveLength(1);
    expect(result.blockedTickets).toHaveLength(1);
  });
});
