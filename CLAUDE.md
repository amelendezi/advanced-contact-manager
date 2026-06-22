# Advanced Contact Manager

Contact manager app with backend API.

> Scaffolded with `forge` on 2026-06-22 · archetype: **Static HTML (single file)** · workflow: **{{WORKFLOW_LABEL}}**

## Working agreement (read this first)

This file is the source of truth for how this project is built and changed. Before starting any task:

- Prefer the **smallest change** that satisfies the request. Don't add dependencies, build steps, or abstractions that aren't needed yet.
- **Match what's already here.** When unsure, look at neighbouring files before inventing a new pattern.
- Keep the project **runnable at every step**. If a change spans several files, sequence it so the tree is never broken longer than necessary.
- Say **what** changed and **why** (in commit messages and summaries), not just how.
- If a request conflicts with the rules below, stop and flag it rather than quietly working around them.

## Archetype: Static HTML + backend (expanded in SPEC-001)

Originally scaffolded as a single-file Static HTML app. As of **SPEC-001** (approved
expansion), the project is full-stack: the frontend stays a self-contained `index.html`,
but it now talks over a REST API to a Node/Express service backed by PostgreSQL, all run
via Docker Compose.

```
index.html            Frontend — single file, inline CSS/JS, fetch() to /api
server/               Backend API
  server.js           Express app: REST routes + serves index.html (same origin)
  db.js               pg connection pool + CREATE TABLE IF NOT EXISTS on boot
  package.json        deps: express, pg
  Dockerfile          node:20-alpine image (build context = repo root)
docker-compose.yml    db (postgres:16-alpine) + api services
.env.example          config template — copy to .env (git-ignored)
specifications/       /specify HTML specs
```

### Running it
```bash
cp .env.example .env          # optional — defaults work out of the box
docker compose up --build     # app at http://localhost:3000
docker compose down           # stop (DB data persists in the db_data volume)
```
Override `API_PORT` / `POSTGRES_*` in `.env` if the defaults clash. The API serves
`index.html` itself, so everything is same-origin — no CORS to configure.

### REST API
`GET /api/contacts` · `POST /api/contacts` · `PUT /api/contacts/:id` · `DELETE /api/contacts/:id`
(contact = `{ name, email }`; email is unique).

### Rules for Claude
- **Frontend:** keep everything in `index.html` with inline CSS/JS. Vanilla HTML/CSS/JS,
  **no bundler, no package manager, no frontend framework, no runtime CDN deps** unless I ask.
- **Backend:** keep the dependency surface tiny (currently just `express` + `pg`). Don't add
  an ORM, a migration framework, or new services without asking. Parameterized SQL only.
- **Docker:** pin base image tags — **never `latest`**. Don't commit a real `.env`.
- Prefer the smallest change; this is a small CRUD app, not a platform.

# SDD — Spec-Driven Development

## Framework: single `main`, PR-based (remote-backed)
One long-lived branch:
- **`main`** — always stable / releasable. Nothing is committed or merged here directly; everything arrives through a reviewed pull request.

Every change happens on a short-lived branch off `main`:
- `feature/<slug>` for spec-driven features (created by `/specify`)
- `fix/<slug>` for fixes
- `chore/<slug>` for maintenance

### The loop
1. **Specify:** `/specify <slug>` cuts a `feature/<slug>` branch from `main`, scaffolds the spec under `specs/<slug>/` as the first commit, pushes the branch, and opens a **draft** pull request into `main`.
2. **Build:** commit in small logical units using Conventional Commits (`feat:`, `fix:`, `refactor:`, `docs:`, `chore:`). Push as you go — each push updates the open PR.
3. **Finish:** when the spec/feature is complete and the PR is approved, merge it into `main` with a **merge commit** (`--no-ff` equivalent — preserves the individual commits), then delete the branch.
4. **Release:** when I ask, tag the current `main` `vX.Y.Z` and push the tag. No promotion step — `main` is the only long-lived branch.

### Remotes — important
- This project **is backed by a remote** (GitHub). Pushing branches and opening PRs is part of the normal flow above.
- **Do not** push or merge **into `main`** directly — `main` only advances through a merged PR.
- **Do not** force-push, rewrite published history, add or change remotes, or merge/close a PR **without my go-ahead**.
- `/specify` is authorised to push its feature branch and open the PR. Beyond that defined flow, don't run network or destructive Git operations unless I explicitly ask.

### Rules for Claude
- Never commit or merge directly to `main`; always go through a `feature/`, `fix/`, or `chore/` branch and a PR.
- Keep `main` releasable at all times.
- One concern per branch (and per spec); keep diffs focused and the history readable.
- I review and approve — don't merge your own PR or close it without confirmation.
- Use the helper commands instead of improvising git sequences: `/specify`, `/status`, `/release`.

## Tool: Context7

Context7 is available as an MCP server (`context7`, configured in `.mcp.json`). It serves
current, version-specific documentation and code examples for libraries and frameworks.

- Use the `mcp__context7` tools whenever a task involves a third-party library, framework, SDK,
  or API — `resolve-library-id` to find the library, then `query-docs` (a.k.a. get-library-docs)
  to pull docs. Prefer this over guessing from memory; training data may be out of date.
- Good fits: API syntax, configuration, version migrations, setup steps, library-specific
  debugging. Not for: refactoring our own code, business-logic bugs, or general concepts.
- Works with no API key at a basic rate limit. For higher limits, get a free key at
  context7.com/dashboard and append `"--api-key", "YOUR_KEY"` to the args in `.mcp.json`.

## Tool: Docker

Docker is available both as the CLI and as an MCP server (`docker`, configured in `.mcp.json`).
This targets a **local Docker Desktop / daemon** — local development only.

- Use the CLI for builds and local runs: `docker build`, `docker compose up --build`,
  `docker ps`, `docker logs`, `docker exec`, `docker compose down`.
- Prefer the `mcp__docker` tools when you need to query the daemon programmatically
  (list containers/images, inspect status) rather than scraping CLI output.
- Keep images small and tags pinned: multi-stage builds, a pinned base image, and a `.dockerignore`.
  **Never use `latest`** for a base image.
- **Gated by `.claude/settings.json`:** `docker push` and `docker login` are **denied** (this is
  local-only — don't publish images), and so is `docker system prune` (it can wipe unrelated
  containers/volumes). Ask me before doing anything that touches a registry or deletes data.
- Don't add deployment, registry, or orchestration config unless I ask.

## Tool: Git

Local git operations are available (CLI only — there is no git MCP server). Use them for normal
version-control work.

- Read/inspect freely: `git status`, `git log`, `git diff`, `git show`, `git rev-parse`.
- Local history is fine: `git add`, `git commit`, `git branch`, `git switch`, `git merge`, `git tag`,
  `git restore`, `git stash`.
- **Remote operations are gated.** `git push`, `git remote add`, and `git remote set-url` are set to
  **ask** in `.claude/settings.json`, so they prompt before running. Force-push
  (`git push --force` / `-f`) is **denied**.
- Never push or add a remote unless I explicitly ask. Write clear commit messages — say **what**
  changed and **why**.

## Tool: Playwright

Playwright is available as an MCP server (`playwright`, configured in `.mcp.json`) and as the
Playwright CLI for writing and running tests.

- Use the `mcp__playwright` tools to drive a live browser: navigate, click, type, fill forms,
  take accessibility snapshots, and read page text. Prefer the accessibility **snapshot** over
  screenshots for understanding a page — it's structured and cheaper than vision.
- Use the CLI for the test suite: `npx playwright test`, `npx playwright test --ui`,
  `npx playwright show-report`. Install browsers once with `npx playwright install`.
- This is for local development and end-to-end testing — drive `localhost` and test sites only.
  Do not log into real accounts or hit production services unless I explicitly ask.
- First run downloads a browser via `npx`, which can take a moment. On Windows, if the MCP server
  fails to start under `npx`, the usual fix is to wrap the command as `cmd /c npx ...`.
