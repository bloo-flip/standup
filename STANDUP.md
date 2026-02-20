# standup — CLI Idea Document

---

## The Problem

Every developer on every team answers the same three questions every morning: what did I do yesterday, what am I doing today, is anything blocking me. The answers already exist — they're in your git commits, your pull requests, your branch names, your Jira tickets. But nobody collects them automatically. Instead, developers mentally reconstruct their previous day from memory while half-asleep, produce a vague sentence or two, and move on. Standups become theater instead of signal.

`standup` solves this by pulling the data that already exists and turning it into a coherent, human-readable summary — instantly, from the terminal.

---

## The Goal

The primary goal is simple: run one command in your project directory and get a ready-to-paste standup summary in seconds. No configuration required to get started, no accounts, no dashboards. Just a CLI that reads what you've already done and tells you what to say about it.

The secondary goal is to make that output programmable — structured enough that it can be consumed by other tools, scripts, and AI systems rather than just read by a human.

---

## What It Does

`standup` reads from the data sources that already reflect your work:

**Local sources (zero configuration)**
- Git log — commits you authored in the last 24 hours across any repository
- Branch names — what you're actively working on right now
- Staged and unstaged changes — what you were in the middle of when you stopped

**Integrated sources (optional, configured once)**
- GitHub / GitLab / Bitbucket — pull requests you opened, reviewed, or had merged
- Linear / Jira / GitHub Issues — tickets you moved, commented on, or closed
- Slack — threads you were active in (useful for non-code work)
- Notion / Confluence — docs you created or edited

From these inputs it produces three outputs by default: what you did yesterday, what you're working on today (inferred from open branches and staged work), and a flag for anything that looks blocked (old open PRs, stale branches, failing CI).

---

## How It Should Feel

Running `standup` should feel like asking a colleague who was watching your screen all day to just tell you what you did. It should take under two seconds. The output should read like a human wrote it — not like a log dump. It should be short enough to paste directly into Slack without editing.

There is no onboarding flow. There are no required flags. If you're in a git repository, it works immediately.

---

## Language

The right language for this CLI is TypeScript running on Node.js, distributed via npm.

The reasoning: developers are the target user, and developers already have Node installed. npm means the install is a single command and updates are automatic. TypeScript gives the project maintainability as it grows. The ecosystem for git interaction, API clients, and terminal output tooling in Node is mature and well-documented.

The alternative worth considering is Go, which produces a single compiled binary with no runtime dependency and faster startup. If distribution complexity becomes a real concern — or if the tool needs to work on servers where Node isn't available — a rewrite in Go would be the right call. But for an initial build targeting developer machines, TypeScript is faster to ship and easier to contribute to.

Python is not the right choice here despite its strength in scripting. Startup time is slower, distribution via pip is messier for end users, and the target audience is more likely to have Node than Python 3 with the right dependencies available.

---

## AI and Automation Integration

This is where `standup` becomes genuinely interesting beyond its surface utility.

**As input to AI agents**

The structured JSON output of `standup` is designed to be consumed by an AI that synthesizes across a whole team. Feed one standup per engineer into a prompt and ask it to identify: what's being worked on in parallel that should be coordinated, who is blocked and needs help, whether the team's velocity matches the sprint goal. A team lead running this daily gets a five-second briefing instead of a thirty-minute meeting.

**As a building block in agentic workflows**

An AI coding agent working on your codebase needs to know what state the project is in before it starts. `standup --json` gives it that context: recent commits, open PRs, current branch, test status. This is far more reliable than asking the AI to reason from raw git output.

**As a daily context injector**

A scheduled job runs `standup --json` at 9am and injects the output into a persistent memory store or a project-level prompt prefix. Every AI interaction for the rest of the day is grounded in accurate current state. The AI knows you merged a PR yesterday, that you're currently on a bug-fix branch, and that your tests are failing — without you having to explain it.

**Automation hooks**

`standup` should expose hooks for post-processing: a `--exec` flag that pipes the output to another command, and a config option that automatically sends the result to a webhook, Slack channel, or GitHub Discussion. This makes it usable in CI environments where no human is running the command — a job spins up, summarizes the team's day, and posts it automatically.

---

## Distribution Strategy

npm is the primary distribution channel. The install should be:

```
npm install -g standup-cli
```

Homebrew tap as a secondary channel for Mac users who prefer it. No GUI, no web app, no account required at any stage.

---

## Monetization Angle (Optional Future Direction)

The CLI itself stays free and open source. The opportunity is in the team layer: a hosted service that aggregates standups across a whole engineering org, stores history, and provides an AI layer that answers questions like "what did the backend team ship last week" or "who has the most context on the payments module." That product is a CLI at its core with a thin web dashboard on top.

---

## What Makes This Different From Existing Tools

Automated standup tools exist, but they are all web-first products with dashboards, accounts, and integrations that require setup. They pull from project management tools but ignore the ground truth: the actual code. `standup` is code-first. It reads git before it reads anything else, which means it reflects reality instead of what the project management tool thinks is happening. It also lives in the terminal, which means it fits into developer workflow naturally rather than demanding a context switch to a browser.

---

## Open Questions

- How should multi-repo workspaces be handled — does the tool need to know about a monorepo vs separate repos?
- What is the right default time window — 24 hours, or "since last working day" (which handles weekends and holidays better)?
- Should it try to de-duplicate and summarize across many small commits, or preserve individual commit granularity?
- How does it handle confidential ticket titles when posting to a shared channel?
- Is there value in a "week in review" mode for end-of-week summaries?