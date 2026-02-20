# standup — Implementation Roadmap

---

## Principles

- **Zero-config first.** Every sprint must produce something that works without setup.
- **CLI polish is non-negotiable.** Output formatting, help text, error messages, and loading states are first-class work — not afterthoughts.
- **Test before ship.** Each sprint ends with passing tests and a manual smoke test checklist.
- **Incremental value.** Each sprint delivers a usable improvement a developer could run today.

---

## Sprint 0 — Project Scaffold

**Goal:** Bootable CLI that prints a placeholder message. CI runs. Linting passes.

- [ ] `npm init` with correct metadata (`standup-cli`, bin entry, MIT license)
- [ ] TypeScript config (`tsconfig.json` — strict mode, ESM output)
- [ ] Install core dev dependencies: `typescript`, `tsx`, `vitest`, `eslint`, `prettier`
- [ ] Install CLI framework: `commander` for arg parsing
- [ ] Install output libraries: `chalk` for color, `ora` for spinners
- [ ] Create entry point `src/cli.ts` with a `standup` command that prints `"standup v0.1.0"`
- [ ] Add `bin` field in `package.json` pointing to compiled output
- [ ] Add npm scripts: `dev`, `build`, `test`, `lint`
- [ ] Create `.gitignore` (node_modules, dist)
- [ ] Create initial `README.md` with install and usage stub
- [ ] Write first test: CLI boots without error and exits 0
- [ ] Verify: `npx tsx src/cli.ts` prints version, exits clean

**Deliverable:** A developer can clone, install, and run `standup` with no errors.

---

## Sprint 1 — Local Git: Yesterday's Commits

**Goal:** `standup` reads the local git log and prints a human-readable "what I did yesterday" section.

- [ ] Create `src/sources/git-log.ts` — extract commits authored by current user in last 24h
  - Use `child_process.execSync` to call `git log --author=... --since=... --format=...`
  - Parse into structured array: `{ hash, message, date, branch }`
- [ ] Create `src/formatters/text.ts` — render commit list as clean terminal output
  - Section header: `Yesterday`
  - Bulleted list of commit messages, de-duplicated, grouped by branch
  - Timestamps in relative format ("2 hours ago")
- [ ] Handle edge cases:
  - Not inside a git repo → clear error message, exit 1
  - No commits in window → `"No commits found in the last 24 hours."`
  - Merge commits → filter out by default
- [ ] Wire into `src/cli.ts` as the default command behavior
- [ ] Add `--since` flag to override the default 24h window
- [ ] Add `--author` flag to override auto-detected git user
- [ ] Tests:
  - Unit: `git-log.ts` parses sample git log output correctly
  - Unit: formatter produces expected string for known input
  - Integration: CLI runs in a temp git repo with seeded commits, output matches snapshot
- [ ] Verify: run `standup` in this repo, see real commit history

**Deliverable:** Running `standup` in any git repo shows yesterday's commits, cleanly formatted.

---

## Sprint 2 — Local Git: Today's Context

**Goal:** Add "what I'm working on today" inferred from branches and working tree state.

- [ ] Create `src/sources/git-branch.ts` — detect current branch name
- [ ] Create `src/sources/git-status.ts` — detect staged/unstaged/untracked changes
  - Parse `git status --porcelain` output
  - Summarize: N files staged, M files modified, K untracked
- [ ] Extend `src/formatters/text.ts`:
  - Section header: `Today`
  - Current branch displayed prominently (e.g., `On branch: feat/user-auth`)
  - Working tree summary beneath it
- [ ] Handle edge cases:
  - Detached HEAD → show commit hash instead of branch name
  - Clean working tree → `"Working tree is clean."`
- [ ] Tests:
  - Unit: branch parser, status parser
  - Integration: CLI in temp repo with staged files shows correct output
- [ ] Verify: run `standup` and see both Yesterday + Today sections

**Deliverable:** Two-section output — yesterday's work and today's context.

---

## Sprint 3 — Blockers Detection

**Goal:** Add a "Blockers" section that flags stale branches, old PRs, and other signals.

- [ ] Create `src/sources/git-stale.ts` — detect local branches with no commits in 7+ days
- [ ] Create `src/analysis/blockers.ts` — heuristic engine:
  - Branch older than N days with no recent commits → "Stale branch"
  - Uncommitted changes older than 1 day (via file mtime) → "Unfinished work"
  - (Placeholder for future: failing CI, old open PRs)
- [ ] Extend `src/formatters/text.ts`:
  - Section header: `Blockers`
  - Each blocker as a yellow warning line with icon
  - If no blockers: `"No blockers detected."` (green)
- [ ] Tests:
  - Unit: blocker heuristics with mock data
  - Integration: CLI with a stale branch shows blocker warning
- [ ] Verify: full three-section output in terminal

**Deliverable:** Complete three-section standup: Yesterday, Today, Blockers.

---

## Sprint 4 — CLI Polish & UX

**Goal:** Make the CLI output beautiful, the help text exemplary, and the error handling bulletproof.

- [ ] Design output layout:
  - Consistent section dividers (subtle lines, not noisy)
  - Color palette: white for content, dim for metadata, yellow for warnings, green for clean states
  - Proper alignment and indentation
  - Compact mode (default) vs verbose mode (`--verbose`)
- [ ] Implement `--help` with clear, example-driven usage text
  - Show real example output in help
  - Group flags logically (Output, Filters, Sources)
- [ ] Implement `--version` pulling from `package.json`
- [ ] Loading state: spinner while gathering data (via `ora`)
- [ ] Error handling overhaul:
  - Every error has a human-readable message and a suggested fix
  - `git not installed` → "Install git: https://git-scm.com"
  - `not a git repo` → "Run this command inside a git repository."
  - No stack traces in production mode
- [ ] Add `--no-color` flag for piping to files
- [ ] Add `--quiet` flag that suppresses everything except the summary text
- [ ] Tests:
  - Snapshot tests for formatted output
  - Error message tests for each failure mode
- [ ] Verify: screenshot the output, confirm it looks professional

**Deliverable:** A CLI that feels polished enough to show in a demo.

---

## Sprint 5 — JSON Output & Structured Data

**Goal:** `standup --json` outputs machine-readable structured data for AI and automation consumption.

- [ ] Define output schema in `src/types/output.ts`:
  ```ts
  interface StandupOutput {
    version: string
    generated_at: string
    author: string
    yesterday: CommitSummary[]
    today: TodayContext
    blockers: Blocker[]
  }
  ```
- [ ] Create `src/formatters/json.ts` — serialize to clean JSON
- [ ] Add `--json` flag to CLI
- [ ] Add `--format` flag accepting `text` | `json` | `markdown`
- [ ] Create `src/formatters/markdown.ts` — output as Markdown (for pasting into GitHub/Notion)
- [ ] Ensure JSON output is stable (sorted keys, consistent field names) for diffing
- [ ] Tests:
  - JSON output validates against schema
  - Markdown output renders correctly
  - `--json` flag suppresses spinner and color
- [ ] Verify: pipe `standup --json` into `jq`, confirm it parses clean

**Deliverable:** Three output formats — text, JSON, markdown — selectable via flag.

---

## Sprint 6 — Configuration File

**Goal:** Support a `.standuprc` config file for per-project and per-user defaults.

- [ ] Define config schema:
  ```yaml
  # .standuprc (YAML or JSON)
  since: "last-working-day"   # or "24h", "48h", etc.
  format: text
  author: auto
  exclude_branches:
    - main
    - develop
  verbose: false
  ```
- [ ] Create `src/config/loader.ts`:
  - Search order: `.standuprc` in cwd → `~/.standuprc` → defaults
  - Support YAML and JSON formats
  - CLI flags override config file values
- [ ] Install `cosmiconfig` for config file discovery
- [ ] Add `standup init` subcommand that generates a `.standuprc` with comments
- [ ] Add "since last working day" logic (skip weekends/holidays)
- [ ] Tests:
  - Config loading priority
  - CLI flags override config
  - `standup init` creates valid config
- [ ] Verify: create `.standuprc`, confirm behavior changes

**Deliverable:** Configurable defaults without losing zero-config simplicity.

---

## Sprint 7 — GitHub Integration

**Goal:** Pull PR data from GitHub to enrich the standup with review and merge activity.

- [ ] Create `src/sources/github.ts`:
  - Authenticate via `GITHUB_TOKEN` env var or `gh` CLI auth
  - Fetch PRs authored by user (opened, merged, review-requested) in time window
  - Fetch PR reviews given by user
- [ ] Install `octokit` (GitHub REST/GraphQL client)
- [ ] Extend output sections:
  - Yesterday: include merged PRs, reviews completed
  - Today: include open PRs awaiting review
  - Blockers: PRs open > 3 days with no review
- [ ] Add `--no-github` flag to skip integration
- [ ] Graceful degradation: if no token, skip GitHub silently (log in verbose mode)
- [ ] Tests:
  - Mock GitHub API responses
  - Output includes PR data when available
  - Graceful fallback when token missing
- [ ] Update README with GitHub setup instructions
- [ ] Verify: run with `GITHUB_TOKEN` set, see PR data in output

**Deliverable:** GitHub-enriched standups for developers using GitHub.

---

## Sprint 8 — Linear / Jira Integration

**Goal:** Pull ticket data from Linear or Jira to show issue activity.

- [ ] Create `src/sources/linear.ts`:
  - Auth via `LINEAR_API_KEY` env var
  - Fetch issues assigned to user, moved/commented/closed in window
- [ ] Create `src/sources/jira.ts`:
  - Auth via `JIRA_TOKEN` + `JIRA_URL` env vars
  - Fetch issues via JQL for current user in time window
- [ ] Extend output:
  - Yesterday: tickets closed or moved
  - Today: tickets in progress
  - Blockers: tickets stuck in review or blocked status
- [ ] Add config options to enable/disable each source
- [ ] Tests:
  - Mock API responses for both services
  - Output renders ticket data correctly
- [ ] Verify: run with Linear or Jira credentials, see ticket data

**Deliverable:** Issue tracker context alongside git data.

---

## Sprint 9 — Multi-Repo Support

**Goal:** Run `standup` once and aggregate data across multiple repositories.

- [ ] Add config option:
  ```yaml
  repos:
    - ~/projects/api
    - ~/projects/frontend
    - ~/projects/shared-lib
  ```
- [ ] Create `src/core/aggregator.ts`:
  - Run git source collection across each repo path
  - Merge and de-duplicate commits
  - Group output by repo when `--verbose`, flatten when compact
- [ ] Add `--repos` flag for one-off multi-repo runs
- [ ] Handle missing/inaccessible repos gracefully
- [ ] Tests:
  - Aggregation across mock repo data
  - De-duplication logic
  - Error handling for missing repos
- [ ] Verify: configure two repos, see combined output

**Deliverable:** One standup across your entire workspace.

---

## Sprint 10 — AI Summarization

**Goal:** Optionally pass raw data through an LLM to produce a natural-language summary.

- [ ] Create `src/ai/summarizer.ts`:
  - Accept structured standup data
  - Build prompt: "Summarize this developer's day in 3 concise bullet points..."
  - Call OpenAI API (or configurable provider)
- [ ] Add `--ai` flag to enable summarization
- [ ] Add config options: `ai.provider`, `ai.model`, `ai.api_key_env`
- [ ] Fallback: if no API key, print raw output with a hint about `--ai`
- [ ] Add `--ai-prompt` flag for custom prompt override
- [ ] Tests:
  - Mock LLM response
  - Output includes AI summary when enabled
  - Graceful fallback without API key
- [ ] Verify: run with OpenAI key, see polished summary

**Deliverable:** AI-powered natural language standup summaries.

---

## Sprint 11 — Automation Hooks

**Goal:** `--exec` flag and webhook support for CI/automation use cases.

- [ ] Implement `--exec <command>` — pipe standup output to another command
- [ ] Implement `--webhook <url>` — POST JSON output to a URL
- [ ] Add config options:
  ```yaml
  hooks:
    exec: "pbcopy"                    # copy to clipboard on Mac
    webhook: "https://hooks.slack.com/..."
  ```
- [ ] Create `src/hooks/exec.ts` and `src/hooks/webhook.ts`
- [ ] Add `--dry-run` flag that shows what would be sent without sending
- [ ] Tests:
  - Exec pipes output correctly
  - Webhook sends correct payload
  - Dry-run produces expected output without side effects
- [ ] Verify: `standup --exec pbcopy` copies to clipboard

**Deliverable:** Standup output flows into any external system.

---

## Sprint 12 — Distribution & Packaging

**Goal:** Publish to npm, create Homebrew tap, finalize docs.

- [ ] Finalize `package.json` metadata (description, keywords, repository, homepage)
- [ ] Build pipeline: TypeScript → compiled JS in `dist/`
- [ ] Add `prepublishOnly` script that runs tests + build
- [ ] Publish to npm as `standup-cli`
- [ ] Create Homebrew tap repository (`homebrew-standup`)
- [ ] Write formula that installs via npm or bundles Node
- [ ] Finalize README:
  - Install instructions (npm, Homebrew)
  - Quick start with example output
  - Full flag reference
  - Configuration guide
  - Integration setup (GitHub, Linear, Jira)
- [ ] Add CHANGELOG.md
- [ ] Add CONTRIBUTING.md
- [ ] Tests: `npm pack` produces correct tarball contents
- [ ] Verify: `npm install -g standup-cli` works on a clean machine

**Deliverable:** Published, installable CLI available to the world.

---

## CLI Output Reference (Design Target)

```
$ standup

  ┌ standup ─────────────────────────────────────────┐

  Yesterday
    • Refactored auth middleware to use JWT validation
    • Fixed race condition in WebSocket reconnect logic
    • Reviewed PR #142 — add rate limiting to /api/upload

  Today
    On branch: fix/ws-heartbeat-timeout
    3 files modified · 1 file staged

  Blockers
    ⚠ PR #138 open 4 days with no review
    ✓ No other blockers

  └───────────────────────────────────────────────────┘
```

---

## Sprint Tracking

| Sprint | Name                    | Status      |
|--------|-------------------------|-------------|
| 0      | Project Scaffold        | Not Started |
| 1      | Git Log (Yesterday)     | Not Started |
| 2      | Git Status (Today)      | Not Started |
| 3      | Blockers Detection      | Not Started |
| 4      | CLI Polish & UX         | Not Started |
| 5      | JSON & Structured Data  | Not Started |
| 6      | Configuration File      | Not Started |
| 7      | GitHub Integration      | Not Started |
| 8      | Linear / Jira           | Not Started |
| 9      | Multi-Repo Support      | Not Started |
| 10     | AI Summarization        | Not Started |
| 11     | Automation Hooks        | Not Started |
| 12     | Distribution & Packaging| Not Started |
