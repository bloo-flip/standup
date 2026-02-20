import { describe, it, expect } from 'vitest';
import { parseJiraResponse, parseJiraData } from './jira.js';

const makeIssue = (key: string, summary: string, statusName: string, categoryKey: string) => ({
  key,
  fields: {
    summary,
    status: { name: statusName, statusCategory: { key: categoryKey } },
    updated: new Date().toISOString(),
  },
});

describe('parseJiraResponse', () => {
  it('returns empty sections for no issues', () => {
    const result = parseJiraResponse({ issues: [] }, 'https://jira.example.com');
    expect(result.closed).toHaveLength(0);
    expect(result.moved).toHaveLength(0);
    expect(result.inProgress).toHaveLength(0);
    expect(result.blocked).toHaveLength(0);
  });

  it('categorizes done issues as closed', () => {
    const result = parseJiraResponse({
      issues: [makeIssue('PROJ-1', 'Fix login', 'Done', 'done')],
    }, 'https://jira.example.com');
    expect(result.closed).toHaveLength(1);
    expect(result.closed[0].id).toBe('PROJ-1');
    expect(result.closed[0].action).toBe('closed');
    expect(result.closed[0].source).toBe('jira');
  });

  it('categorizes in-progress issues', () => {
    const result = parseJiraResponse({
      issues: [makeIssue('PROJ-2', 'Build API', 'In Progress', 'indeterminate')],
    }, 'https://jira.example.com');
    expect(result.inProgress).toHaveLength(1);
    expect(result.inProgress[0].action).toBe('in-progress');
  });

  it('categorizes blocked issues', () => {
    const result = parseJiraResponse({
      issues: [makeIssue('PROJ-3', 'Waiting on design', 'Blocked', 'indeterminate')],
    }, 'https://jira.example.com');
    expect(result.blocked).toHaveLength(1);
    expect(result.blocked[0].action).toBe('blocked');
  });

  it('categorizes other issues as moved', () => {
    const result = parseJiraResponse({
      issues: [makeIssue('PROJ-4', 'New task', 'To Do', 'new')],
    }, 'https://jira.example.com');
    expect(result.moved).toHaveLength(1);
    expect(result.moved[0].action).toBe('moved');
  });

  it('generates correct URLs', () => {
    const result = parseJiraResponse({
      issues: [makeIssue('PROJ-5', 'Test', 'Done', 'done')],
    }, 'https://jira.example.com/');
    expect(result.closed[0].url).toBe('https://jira.example.com/browse/PROJ-5');
  });

  it('handles multiple issues across categories', () => {
    const result = parseJiraResponse({
      issues: [
        makeIssue('PROJ-1', 'Done task', 'Done', 'done'),
        makeIssue('PROJ-2', 'Active task', 'In Progress', 'indeterminate'),
        makeIssue('PROJ-3', 'Blocked task', 'Blocked', 'indeterminate'),
        makeIssue('PROJ-4', 'New task', 'Open', 'new'),
      ],
    }, 'https://jira.example.com');
    expect(result.closed).toHaveLength(1);
    expect(result.inProgress).toHaveLength(1);
    expect(result.blocked).toHaveLength(1);
    expect(result.moved).toHaveLength(1);
  });
});

describe('parseJiraData', () => {
  it('includes closed tickets in yesterday items', () => {
    const data = parseJiraResponse({
      issues: [makeIssue('PROJ-1', 'Fix bug', 'Done', 'done')],
    }, 'https://jira.example.com');
    const result = parseJiraData(data);
    expect(result.yesterdayItems).toHaveLength(1);
    expect(result.yesterdayItems[0]).toContain('Closed PROJ-1');
  });

  it('includes in-progress tickets in today items', () => {
    const data = parseJiraResponse({
      issues: [makeIssue('PROJ-2', 'Build feature', 'In Progress', 'indeterminate')],
    }, 'https://jira.example.com');
    const result = parseJiraData(data);
    expect(result.todayItems).toHaveLength(1);
    expect(result.todayItems[0]).toContain('PROJ-2');
  });

  it('returns blocked tickets', () => {
    const data = parseJiraResponse({
      issues: [makeIssue('PROJ-3', 'Stuck', 'Blocked', 'indeterminate')],
    }, 'https://jira.example.com');
    const result = parseJiraData(data);
    expect(result.blockedTickets).toHaveLength(1);
    expect(result.blockedTickets[0].id).toBe('PROJ-3');
  });
});
