# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.1.0] - 2026-02-20

### Added

- **Git log parsing** — Yesterday section with commits grouped by branch
- **Git status** — Today section with branch info and working tree status
- **Blockers detection** — Stale branches, uncommitted work, stale PRs, blocked tickets
- **CLI polish** — Spinner, colored output, `--verbose`, `--quiet`, `--no-color`
- **Output formats** — Text (default), JSON (`--json`), Markdown (`--format markdown`)
- **Configuration** — `.standuprc` file with `standup init` command
- **Weekend-aware** — `since: last-working-day` skips weekends
- **GitHub integration** — Merged/opened PRs, reviews given, PRs awaiting review
- **Linear integration** — Closed/moved/in-progress/blocked tickets
- **Jira integration** — Issues via JQL with status categorization
- **Multi-repo support** — `--repos` flag and `repos` config for aggregation
- **AI summarization** — `--ai` flag with OpenAI, configurable model and prompt
- **Automation hooks** — `--exec`, `--webhook`, `--dry-run` for CI/automation
- **Graceful degradation** — All integrations silently skip when credentials are missing
