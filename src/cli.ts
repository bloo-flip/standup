#!/usr/bin/env node

import { createRequire } from 'node:module';
import { Command } from 'commander';
import chalk from 'chalk';
import ora from 'ora';
import { isGitInstalled, isGitRepo } from './utils/git.js';
import { getGitLog } from './sources/git-log.js';
import { getCurrentBranch } from './sources/git-branch.js';
import { getWorkingTreeStatus } from './sources/git-status.js';
import { getStaleBranches } from './sources/git-stale.js';
import { analyzeBlockers } from './analysis/blockers.js';
import { getGitHubData, parseGitHubData } from './sources/github.js';
import { aggregateRepos } from './core/aggregator.js';
import { getLinearData, parseLinearData } from './sources/linear.js';
import { getJiraData, parseJiraData } from './sources/jira.js';
import { formatStandup } from './formatters/text.js';
import { formatJson } from './formatters/json.js';
import { formatMarkdown } from './formatters/markdown.js';
import { loadConfig } from './config/loader.js';
import { summarize, getApiKey } from './ai/summarizer.js';
import { initConfig } from './config/init.js';
import { execHook, dryRunExec } from './hooks/exec.js';
import { webhookHook, dryRunWebhook } from './hooks/webhook.js';
import { resolveSince } from './config/since.js';

const require = createRequire(import.meta.url);
const pkg = require('../package.json') as { version: string };

export interface CliOptions {
  since?: string;
  author?: string;
  noColor?: boolean;
  quiet?: boolean;
  verbose?: boolean;
  json?: boolean;
  format?: 'text' | 'json' | 'markdown';
  github?: boolean;
  linear?: boolean;
  jira?: boolean;
  repos?: string;
  ai?: boolean;
  aiPrompt?: string;
  exec?: string;
  webhook?: string;
  dryRun?: boolean;
}

function error(msg: string, hint?: string): never {
  console.error(`\n  ${chalk.red('✖')} ${chalk.red.bold('Error:')} ${msg}`);
  if (hint) {
    console.error(`  ${chalk.dim('→')} ${chalk.dim(hint)}\n`);
  } else {
    console.error('');
  }
  process.exit(1);
}

const program = new Command();

program
  .name('standup')
  .description('Generate a ready-to-paste standup summary from your git history, branches, and integrations.')
  .version(pkg.version, '-v, --version', 'Display the current version')
  .option('--since <timeframe>', 'time window for commits (default: "24 hours ago")')
  .option('--author <name>', 'override the git author name')
  .option('--no-color', 'disable colored output')
  .option('--quiet', 'suppress chrome, print only the summary text')
  .option('--verbose', 'show expanded output with commit hashes and timestamps')
  .option('--json', 'output as JSON (shorthand for --format json)')
  .option('--format <type>', 'output format: text, json, or markdown (default: text)')
  .option('--no-github', 'skip GitHub integration')
  .option('--no-linear', 'skip Linear integration')
  .option('--no-jira', 'skip Jira integration')
  .option('--repos <paths>', 'comma-separated repo paths for multi-repo mode')
  .option('--ai', 'enable AI summarization (requires OPENAI_API_KEY)')
  .option('--ai-prompt <prompt>', 'custom prompt for AI summarization')
  .option('--exec <command>', 'pipe output to a shell command')
  .option('--webhook <url>', 'POST output as JSON to a URL')
  .option('--dry-run', 'show what hooks would do without executing')
  .addHelpText('after', `
  ${chalk.bold('Examples:')}

    ${chalk.dim('$')} standup                        ${chalk.dim('# default: last 24 hours')}
    ${chalk.dim('$')} standup --since "2 days ago"    ${chalk.dim('# custom time window')}
    ${chalk.dim('$')} standup --quiet                 ${chalk.dim('# minimal output for piping')}
    ${chalk.dim('$')} standup --verbose               ${chalk.dim('# expanded with hashes & times')}
    ${chalk.dim('$')} standup --json                  ${chalk.dim('# structured JSON for scripts')}
    ${chalk.dim('$')} standup --format markdown       ${chalk.dim('# paste into GitHub/Notion')}
  `);

program
  .command('init')
  .description('Create a .standuprc config file in the current directory')
  .action(() => {
    const result = initConfig();
    if (result.created) {
      console.log(`  ${chalk.green('✓')} Created ${chalk.bold(result.path)}`);
    } else {
      console.log(`  ${chalk.yellow('⚠')} Config already exists at ${chalk.bold(result.path)}`);
    }
  });

program.action(async (options: CliOptions) => {
  const config = loadConfig();

  // CLI flags override config file values
  const mergedSince = options.since ?? config.since;
  const mergedAuthor = options.author ?? config.author;
  const mergedFormat = options.json ? 'json' : (options.format ?? config.format ?? 'text');
  const mergedVerbose = options.verbose ?? config.verbose ?? false;
  const mergedQuiet = options.quiet ?? config.quiet ?? false;

  if (options.noColor) {
    chalk.level = 0;
  }

  if (!isGitInstalled()) {
    error('git is not installed.', 'Install git: https://git-scm.com');
  }

  // Multi-repo: from --repos flag or config.repos
  const repoPaths = options.repos
    ? options.repos.split(',').map((p: string) => p.trim())
    : config.repos;

  const isMultiRepo = repoPaths && repoPaths.length > 0;

  if (!isMultiRepo && !isGitRepo()) {
    error('Not a git repository.', 'Run this command inside a git repository, or use --repos / config repos.');
  }

  const isStructured = mergedFormat === 'json' || mergedFormat === 'markdown';
  const spinner = (mergedQuiet || isStructured) ? null : ora({ text: chalk.dim('Gathering data...'), spinner: 'dots' }).start();

  let yesterday: import('./types/output.js').YesterdaySection;
  let today: import('./types/output.js').TodayContext;
  let staleBranches: import('./sources/git-stale.js').StaleBranch[];

  if (isMultiRepo) {
    const agg = aggregateRepos(repoPaths, {
      since: resolveSince(mergedSince),
      author: mergedAuthor,
    });
    yesterday = agg.yesterday;
    today = agg.today;
    staleBranches = agg.staleBranches;

    // Log errors for inaccessible repos in verbose mode
    if (mergedVerbose && agg.errors.length > 0) {
      for (const err of agg.errors) {
        console.error(chalk.dim(`  ⚠ ${err}`));
      }
    }
  } else {
    yesterday = getGitLog({
      since: resolveSince(mergedSince),
      author: mergedAuthor,
    });
    const branch = getCurrentBranch();
    const workingTree = getWorkingTreeStatus();
    today = { branch, workingTree };
    staleBranches = getStaleBranches();
  }

  // GitHub integration (async)
  const skipGitHub = options.github === false;
  let githubData: Awaited<ReturnType<typeof getGitHubData>> = null;
  let stalePRs: import('./types/output.js').PullRequest[] = [];

  if (!skipGitHub) {
    githubData = await getGitHubData({ since: resolveSince(mergedSince) });
    if (githubData) {
      const parsed = parseGitHubData(githubData);
      stalePRs = parsed.stalePRs;
    }
  }

  // Linear / Jira integration (async)
  const skipLinear = options.linear === false;
  const skipJira = options.jira === false;
  let ticketsData: import('./types/output.js').TicketsSection | null = null;
  let blockedTickets: import('./types/output.js').TicketItem[] = [];

  const sinceResolved = resolveSince(mergedSince);

  if (!skipLinear) {
    const linearData = await getLinearData({ since: sinceResolved });
    if (linearData) {
      ticketsData = linearData;
      blockedTickets = [...blockedTickets, ...linearData.blocked];
    }
  }

  if (!skipJira) {
    const jiraData = await getJiraData({ since: sinceResolved });
    if (jiraData) {
      if (ticketsData) {
        ticketsData.closed.push(...jiraData.closed);
        ticketsData.moved.push(...jiraData.moved);
        ticketsData.inProgress.push(...jiraData.inProgress);
        ticketsData.blocked.push(...jiraData.blocked);
      } else {
        ticketsData = jiraData;
      }
      blockedTickets = [...blockedTickets, ...jiraData.blocked];
    }
  }

  const blockers = analyzeBlockers({ staleBranches, workingTree: today.workingTree, stalePRs, blockedTickets });

  spinner?.stop();
  spinner?.clear();

  let output: string;
  switch (mergedFormat) {
    case 'json':
      output = formatJson(yesterday, today, blockers, githubData, ticketsData);
      break;
    case 'markdown':
      output = formatMarkdown(yesterday, today, blockers, githubData, ticketsData);
      break;
    default:
      output = formatStandup(yesterday, today, blockers, {
        quiet: mergedQuiet,
        verbose: mergedVerbose,
      }, githubData, ticketsData);
  }
  // AI summarization
  if (options.ai) {
    const aiConfig = config.ai ?? {};
    const apiKey = getApiKey(aiConfig);
    if (apiKey) {
      const aiSpinner = (mergedQuiet || isStructured) ? null : ora({ text: chalk.dim('Generating AI summary...'), spinner: 'dots' }).start();
      const summary = await summarize(yesterday, today, blockers, { ai: aiConfig, customPrompt: options.aiPrompt }, githubData, ticketsData);
      aiSpinner?.stop();
      aiSpinner?.clear();
      if (summary) {
        console.log(output);
        console.log(`\n  ${chalk.bold.magenta('AI Summary')}`);
        console.log(`  ${chalk.dim('─'.repeat(40))}`);
        for (const line of summary.split('\n')) {
          console.log(`  ${line}`);
        }
        console.log('');
        return;
      }
    } else {
      // No API key — print hint
      console.log(output);
      console.log(chalk.dim(`\n  Tip: set OPENAI_API_KEY to enable --ai summarization\n`));
      return;
    }
  }

  console.log(output);

  // Automation hooks
  const hookExec = options.exec ?? config.hooks?.exec;
  const hookWebhook = options.webhook ?? config.hooks?.webhook;
  const isDryRun = options.dryRun ?? false;

  if (hookExec) {
    if (isDryRun) {
      console.log(chalk.dim(dryRunExec(hookExec, output)));
    } else {
      const result = execHook(hookExec, output);
      if (result.success) {
        console.log(chalk.dim(`  ✓ Piped to: ${hookExec}`));
      } else {
        console.error(chalk.yellow(`  ⚠ exec hook failed: ${result.error}`));
      }
    }
  }

  if (hookWebhook) {
    if (isDryRun) {
      console.log(chalk.dim(dryRunWebhook(hookWebhook, output)));
    } else {
      const result = await webhookHook(hookWebhook, output);
      if (result.success) {
        console.log(chalk.dim(`  ✓ Posted to webhook (${result.status})`));
      } else {
        console.error(chalk.yellow(`  ⚠ webhook failed: ${result.error}`));
      }
    }
  }
});

program.parse();
