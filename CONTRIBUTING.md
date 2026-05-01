# Contributing to NXT Control Room

Thank you for your interest in contributing to NXT Control Room. This document explains how to get your development environment set up and the conventions we follow.

## Prerequisites

- [Node.js](https://nodejs.org/) via [NVM](https://github.com/nvm-sh/nvm) — run `nvm use` to activate the correct version
- [NXT UI Components](https://github.com/nxtgrid/nxt-ui-components) cloned as a sibling of this project (`../nxt-ui-components`)
- A running instance of the NXT backend or local Supabase for database-connected work

## Setting Up

```sh
git clone https://github.com/nxtgrid/nxt-control-room.git
git clone https://github.com/nxtgrid/nxt-ui-components.git ../nxt-ui-components
cd nxt-control-room
nvm use
npm install
cp .env.example .env   # then fill in your values
npm run dev
```

See `.env.example` for the full list of required and optional variables, including Socket.IO, ChirpStack, and geo webhook settings.

## Development Workflow

1. **Fork** the repository and create your branch from `main`.
2. **Name your branch** using the following convention:
   - `feat/short-description` — new feature
   - `fix/short-description` — bug fix
   - `chore/short-description` — tooling, dependencies, refactoring
   - `docs/short-description` — documentation only
3. **Make your changes** and ensure the linter passes (`npm run lint`).
4. **Open a pull request** against `main` with a clear description of what changed and why.

## Code Style

This project uses [ESLint](https://eslint.org/) with the `nxt-shared` config. All staged files are linted automatically on every commit via [Husky](https://typicode.github.io/husky/) and [lint-staged](https://github.com/okonet/lint-staged).

- Run `npm run lint` to check for issues.
- Run `npm run lint:fix` to auto-fix where possible.
- The linter is configured with `--max-warnings=0` — no warnings are allowed in a commit.

If you use a GUI Git client such as [GitKraken](https://www.gitkraken.com/), set the project's Git hooks path to an absolute path rather than the default relative `./husky`.

## Commit Messages

Use clear, imperative present-tense messages:

```
feat: add bulk meter export to CSV
fix: resolve socket reconnect on page visibility change
chore: extract webhook URL to env var
docs: document ChirpStack env variables in .env.example
```

## Reporting Issues

Please open an issue and include:
- A clear description of the problem or suggestion
- Steps to reproduce (for bugs)
- Expected vs. actual behaviour
- Your Node.js version and operating system

## Questions

For questions about the project, reach out to [studio.innua@gmail.com](mailto:studio.innua@gmail.com).
