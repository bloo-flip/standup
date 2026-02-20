# standup

A CLI that reads your git history, branches, and integrations to generate a ready-to-paste standup summary — instantly, from the terminal.

## Status

**Pre-development.** See [IMPLEMENTATION.md](./IMPLEMENTATION.md) for the full sprint roadmap.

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
