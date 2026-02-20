# standup

A CLI that reads your git history, branches, and integrations to generate a ready-to-paste standup summary — instantly, from the terminal.

## Status

**Sprint 3 complete.** Full three-section standup: Yesterday (commits by branch), Today (branch + working tree), Blockers (stale branches, uncommitted work). See [IMPLEMENTATION.md](./IMPLEMENTATION.md) for the full sprint roadmap.

## Install (Development)

```bash
git clone <repo-url>
cd standup
npm install
npm run dev        # runs the CLI via tsx
npm test           # runs vitest
```

## Quick Idea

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

## Planned Tech Stack

- **Language:** TypeScript (Node.js)
- **CLI Framework:** Commander
- **Output:** Chalk, Ora
- **Testing:** Vitest
- **Distribution:** npm (`standup-cli`), Homebrew tap

## Docs

- [STANDUP.md](./STANDUP.md) — Original idea document
- [IMPLEMENTATION.md](./IMPLEMENTATION.md) — Sprint roadmap
