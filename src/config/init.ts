import { writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const TEMPLATE = `# standup configuration
# Docs: https://github.com/bloo-flip/standup

# Time window for commits
# Options: "24h", "last-working-day", or any git-compatible timeframe
# since: "24 hours ago"

# Output format: text, json, or markdown
# format: text

# Override git author name (auto-detected by default)
# author: ""

# Branches to exclude from the Yesterday section
# exclude_branches:
#   - main
#   - develop

# Show commit hashes and timestamps by default
# verbose: false

# Suppress box chrome by default
# quiet: false

# Multi-repo support: aggregate standups across multiple repos
# repos:
#   - ~/projects/api
#   - ~/projects/frontend

# AI summarization (requires OPENAI_API_KEY env var)
# ai:
#   provider: openai
#   model: gpt-4o-mini
#   api_key_env: OPENAI_API_KEY

# Automation hooks
# hooks:
#   exec: "pbcopy"                          # pipe output to a command
#   webhook: "https://hooks.slack.com/..."   # POST output to a URL
`;

export function initConfig(cwd: string = process.cwd()): { created: boolean; path: string } {
  const filePath = join(cwd, '.standuprc');

  if (existsSync(filePath)) {
    return { created: false, path: filePath };
  }

  writeFileSync(filePath, TEMPLATE, 'utf-8');
  return { created: true, path: filePath };
}
