# Contributing

Thanks for your interest in contributing to `standup`!

## Development Setup

```bash
git clone https://github.com/bloo-flip/standup.git
cd standup
npm install
```

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Run the CLI via tsx (no build needed) |
| `npm test` | Run all tests with vitest |
| `npm run test:watch` | Run tests in watch mode |
| `npm run build` | Compile TypeScript to `dist/` |
| `npm run lint` | Run ESLint |
| `npm run format` | Format code with Prettier |

## Project Structure

```
src/
├── cli.ts              # CLI entry point (Commander.js)
├── types/output.ts     # Shared TypeScript interfaces
├── sources/            # Data sources (git, GitHub, Linear, Jira)
├── analysis/           # Blocker detection logic
├── formatters/         # Output formatters (text, JSON, markdown)
├── config/             # Config loading, init command, since resolver
├── core/               # Multi-repo aggregator
├── ai/                 # AI summarization
├── hooks/              # Exec and webhook automation
└── utils/              # Git utilities
```

## Testing

We use [Vitest](https://vitest.dev/) for testing. Every module has a co-located `.test.ts` file.

```bash
npm test                    # run all tests
npx vitest run src/ai/     # run tests in a specific directory
```

## Guidelines

- Write tests for new features before or alongside implementation
- Keep functions pure where possible — side effects in source/hook modules only
- All integrations must degrade gracefully (no credentials = silent skip)
- CLI flags always override config file values
- Run `npm test` before submitting a PR

## Pull Requests

1. Fork the repo and create a feature branch
2. Write tests for your changes
3. Ensure all tests pass (`npm test`)
4. Submit a PR with a clear description

## License

By contributing, you agree that your contributions will be licensed under the MIT License.
