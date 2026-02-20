#!/usr/bin/env node

import { createRequire } from 'node:module';
import { Command } from 'commander';
import { isGitInstalled, isGitRepo } from './utils/git.js';
import { getGitLog } from './sources/git-log.js';
import { getCurrentBranch } from './sources/git-branch.js';
import { getWorkingTreeStatus } from './sources/git-status.js';
import { getStaleBranches } from './sources/git-stale.js';
import { analyzeBlockers } from './analysis/blockers.js';
import { formatStandup } from './formatters/text.js';

const require = createRequire(import.meta.url);
const pkg = require('../package.json') as { version: string };

const program = new Command();

program
  .name('standup')
  .description('Generate a ready-to-paste standup summary from your git history, branches, and integrations.')
  .version(pkg.version, '-v, --version', 'Display the current version')
  .option('--since <timeframe>', 'Time window for commits (e.g. "24 hours ago", "2 days ago")')
  .option('--author <name>', 'Override the git author name');

program.action((options: { since?: string; author?: string }) => {
  if (!isGitInstalled()) {
    console.error('Error: git is not installed.\nInstall git: https://git-scm.com');
    process.exit(1);
  }

  if (!isGitRepo()) {
    console.error('Error: Not a git repository.\nRun this command inside a git repository.');
    process.exit(1);
  }

  const yesterday = getGitLog({
    since: options.since,
    author: options.author,
  });

  const branch = getCurrentBranch();
  const workingTree = getWorkingTreeStatus();
  const today = { branch, workingTree };

  const staleBranches = getStaleBranches();
  const blockers = analyzeBlockers({ staleBranches, workingTree });

  const output = formatStandup(yesterday, today, blockers);
  console.log(output);
});

program.parse();
