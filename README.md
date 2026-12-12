# Portfolio Website

> Abhinab Choudhury

A personal portfolio monorepo: a Sanity-backed website, a Sanity Studio, and a
terminal.shop-style SSH portfolio TUI — all reading the same Sanity content
through shared packages.

## Stack

- **Monorepo:** [Turborepo](https://turborepo.com) + [pnpm workspaces](https://pnpm.io/workspaces)
- **Web app** (`apps/web`): React 19 + TypeScript + Vite + Tailwind CSS 4, powered by `@sanity/client`, React Router, and TanStack Query
- **Studio** (`apps/studio`): Sanity CMS content studio (schema types: `socialLink`, `project`, `recentBlog`, `openSource`, `experience`)
- **TUI app** (`apps/tui`): SSH portfolio (`ssh -p 23234 localhost`) built with OpenTUI (`@opentui/react` + `@opentui/ssh`) on Node 26 — see [its README](./apps/tui/README.md) and the [chapter-wise build/deploy guide](./apps/tui/docs/GUIDE.md)
- **Shared API** (`packages/api`, `@repo/api`): Sanity types + GROQ queries used by both web and TUI
- **Shared icons** (`packages/icons`, `@repo/icons`): 2-letter social tokens (`[gh]`, `[in]`, …) for the TUI and brand SVG components (`@repo/icons/react`) for the web, plus company initials
- **Shared config** (`packages/typescript-config`): TypeScript presets used across the workspace
- **Tooling:** oxlint (no ESLint), Prettier, Husky pre-commit hooks, GitHub Actions

## Project structure

```
.
├── apps/
│   ├── web/       # Public portfolio site (React + Vite + Tailwind, reads from Sanity)
│   ├── studio/    # Sanity Studio (CMS for editing site content)
│   ├── tui/       # SSH terminal portfolio (OpenTUI, Node >= 26.4)
│   └── mcp/       # Python 3.12 placeholder scaffold only (main.py prints a
│                  # greeting; no dependencies, not wired into pnpm/Turbo)
├── packages/
│   ├── api/                # @repo/api — shared Sanity types + GROQ queries
│   ├── icons/              # @repo/icons — TUI tokens + web brand SVGs (/react)
│   └── typescript-config/  # Shared TS config presets
├── scripts/                # GitHub-contributions sync + project-path tests
├── .github/workflows/      # Hourly "Sync GitHub contributions" workflow
├── pnpm-workspace.yaml     # Registers apps/* and packages/*
├── turbo.json              # Task orchestration (build, dev, lint, typegen, ...)
└── package.json            # Root scripts, pinned to pnpm@9.0.0
```

Web routes: `/` (home), `/blogs`, `/project/:projectName`, and a `*` 404 page
(`apps/web/src/main.tsx`).

## Prerequisites

| Tool              | Version                                          | Notes                                                                                                                                       |
| ----------------- | ------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------- |
| Node.js           | >= 18 (web/studio); **>= 26.4 (TUI)**            | `nvm use 26` for the TUI (see `apps/tui/.nvmrc`; OpenTUI needs native FFI). There is no root `.nvmrc`.                                      |
| pnpm              | 9.x (`pnpm@9.0.0` pinned in root `package.json`) | Enable via Corepack (`corepack enable`) or `npm i -g pnpm@9.0.0`. Do not use npm/yarn — workspace resolution and the lockfile require pnpm. |
| Git               | any                                              | Also runs the Husky hooks after `pnpm install`.                                                                                             |
| Docker (optional) | any                                              | Only for the TUI production deployment (`apps/tui/deployment/`).                                                                            |
| Python (optional) | 3.12 (`.python-version`)                         | Only for the placeholder `apps/mcp/` scaffold; nothing else needs it.                                                                       |

## Getting started

### 0. (First time) Create a Sanity project

The web app, Studio, and TUI all read their content from one Sanity dataset.
Create a project (free tier is enough) at <https://www.sanity.io/manage>,
create/confirm a dataset (default: `production`), and note the **project ID**.
If you are reusing this repo's existing project, just copy the values from
that project's `.env` files.

> The dataset is read **without a token** by both the web app and the TUI
> (public CDN client), so it must be public-readable. A write token is only
> needed by the GitHub-contributions sync (see
> [Automatic GitHub contributions](#automatic-github-contributions)).

### 1. Install dependencies

```bash
git clone <this-repo-url> && cd portfolio
pnpm install   # also installs Husky hooks ("prepare" script)
```

### 2. Configure environment variables

```bash
cp apps/web/.env.example apps/web/.env        # Web client
cp apps/studio/.env.example apps/studio/.env  # Sanity studio (see note below)
cp apps/tui/.env.example apps/tui/.env        # TUI server (optional in dev: falls back to apps/web/.env values)
```

Then fill in the values — full reference in
[Environment variables](#environment-variables) below. All three apps must
point at the **same** Sanity project and dataset.

> ⚠️ `apps/studio/.env.example` only contains the two `SANITY_STUDIO_*`
> variables used by the Studio config. The Sanity **CLI** (`pnpm typegen`,
> `pnpm studio:deploy`) reads a second pair, `SANITY_PROJECT_ID` /
> `SANITY_DATASET`, from `apps/studio/sanity.cli.ts`. Add those two lines to
> `apps/studio/.env` yourself, with the same values.

### 3. Run

```bash
pnpm dev   # web + studio + TUI SSH server (TUI part needs Node 26)
```

Defaults: web on <http://localhost:5173>, studio on <http://localhost:3333>,
TUI SSH on `127.0.0.1:23234` (connect with `ssh -p 23234 localhost`). Run
`pnpm web` / `pnpm studio` / `pnpm tui` to start a single app.

## Environment variables

All `.env` files are gitignored (root `.gitignore` covers `.env` at any
depth, plus `apps/tui/.gitignore` covers `.env`/`.local/`) — never commit
real values.

### `apps/web/.env` — web client

Read via `import.meta.env` in `apps/web/src/lib/sanity.ts` (and by the
build-time prerender script). The `VITE_` prefix is required: Vite only
exposes `VITE_`-prefixed variables to client code, and they are **baked in at
build time** — changing them requires a rebuild/redeploy.

| Variable                  | Required | Example / default | Description                          |
| ------------------------- | -------- | ----------------- | ------------------------------------ |
| `VITE_SANITY_PROJECT_ID`  | yes      | `your_project_id` | Sanity project ID for the web client |
| `VITE_SANITY_DATASET`     | yes      | `production`      | Sanity dataset                       |
| `VITE_SANITY_API_VERSION` | yes      | `2024-01-01`      | Sanity API version                   |

### `apps/studio/.env` — Sanity Studio + CLI

| Variable                   | Required         | Example / default                  | Used by                                                            |
| -------------------------- | ---------------- | ---------------------------------- | ------------------------------------------------------------------ |
| `SANITY_STUDIO_PROJECT_ID` | yes              | `""` in example                    | `apps/studio/sanity.config.ts` (Studio runtime)                    |
| `SANITY_STUDIO_DATASET`    | yes              | `"production"`                     | `apps/studio/sanity.config.ts` (Studio runtime)                    |
| `SANITY_PROJECT_ID`        | for CLI commands | _(not in `.env.example` — add it)_ | `apps/studio/sanity.cli.ts` (`pnpm typegen`, `pnpm studio:deploy`) |
| `SANITY_DATASET`           | for CLI commands | _(not in `.env.example` — add it)_ | `apps/studio/sanity.cli.ts` (`pnpm typegen`, `pnpm studio:deploy`) |

### `apps/tui/.env` — TUI server (optional in dev)

Server-side names — **no `VITE_` prefix** (see `apps/tui/src/config.ts` and
`apps/tui/src/content/sanity.ts`). In monorepo dev, an empty
`SANITY_PROJECT_ID` falls back to the values in `apps/web/.env`; if no
project ID is found at all, the TUI serves bundled fallback content and logs
`using bundled fallback content`. In Docker/production, set real values.

| Variable              | Required | Default                             | Description                                                                                  |
| --------------------- | -------- | ----------------------------------- | -------------------------------------------------------------------------------------------- |
| `SANITY_PROJECT_ID`   | in prod  | _(falls back to web `.env` in dev)_ | Same Sanity project as web                                                                   |
| `SANITY_DATASET`      | no       | `production`                        | Sanity dataset                                                                               |
| `SANITY_API_VERSION`  | no       | `2024-01-01`                        | Sanity API version                                                                           |
| `SSH_LISTEN_ADDR`     | no       | `127.0.0.1:23234`                   | SSH listener host:port                                                                       |
| `SSH_HOST_KEY_PATH`   | no       | `.local/ssh_host_ed25519_key`       | SSH host key (generate once per machine — see [Terminal portfolio](#terminal-portfolio-tui)) |
| `SSH_IDLE_TIMEOUT_MS` | no       | `600000` (10 min)                   | Per-session idle timeout                                                                     |
| `SSH_MAX_TIMEOUT_MS`  | no       | `1800000` (30 min)                  | Per-session max timeout                                                                      |
| `SSH_MAX_SESSIONS`    | no       | `50`                                | Max concurrent SSH sessions                                                                  |

Invalid/non-numeric `SSH_*_MS` / `SSH_MAX_SESSIONS` values fall back to the
defaults above. For Docker, `apps/tui/deployment/docker-compose.yml`
overrides `SSH_LISTEN_ADDR`/`SSH_HOST_KEY_PATH` itself and reads the rest
from `apps/tui/.env` via `env_file`.

### GitHub Actions (sync workflow only)

Not `.env` files — repository secrets/variables. See
[One-time activation](#one-time-activation) below.

| Name                            | Kind     | Description                                                                   |
| ------------------------------- | -------- | ----------------------------------------------------------------------------- |
| `SANITY_WRITE_TOKEN`            | secret   | Sanity API token with **Editor** access to the dataset                        |
| `SANITY_PROJECT_ID`             | variable | Same project ID used by the website                                           |
| `SANITY_DATASET`                | variable | Same dataset (defaults to `production`)                                       |
| `CONTRIBUTIONS_GITHUB_USERNAME` | variable | GitHub login to sync (defaults to the repository owner)                       |
| `GITHUB_TOKEN`                  | provided | Set automatically by GitHub Actions (`secrets.GITHUB_TOKEN`); no setup needed |

## Commands

Run from the repo root (Turbo pipelines; `--filter=<name>` matches the
workspace `name` in its `package.json`, not the directory):

| Command              | Description                                                   |
| -------------------- | ------------------------------------------------------------- |
| `pnpm dev`           | Run web, studio, and the TUI SSH server (Node 26)             |
| `pnpm web`           | Run only the web app (`--filter=web`)                         |
| `pnpm studio`        | Run only the studio (`--filter=studio`)                       |
| `pnpm tui`           | Run the terminal TUI locally (`--filter=tui`)                 |
| `pnpm tui:ssh`       | Run the TUI SSH server on `127.0.0.1:23234`                   |
| `pnpm build`         | Build all workspaces                                          |
| `pnpm web:build`     | Build only the web app (incl. prerender — see Deployment)     |
| `pnpm studio:build`  | Build only the studio                                         |
| `pnpm tui:build`     | Build the TUI                                                 |
| `pnpm lint`          | Lint all workspaces (oxlint)                                  |
| `pnpm check-types`   | Type-check all workspaces                                     |
| `pnpm format`        | Format `**/*.{ts,tsx,md}` with Prettier                       |
| `pnpm typegen`       | Extract studio schema + regenerate `apps/web/sanity.types.ts` |
| `pnpm studio:deploy` | Deploy the Sanity studio (`sanity deploy`)                    |
| `pnpm tui:test`      | Test the TUI (key adapter, model, rows)                       |

Per-app extras not exposed at the root: `apps/web` has `preview`
(`vite preview`); `apps/studio` has `start` and `deploy-graphql`;
`apps/tui` has `dev:local`, `dev:ssh`, `start:local`, and `start:ssh`
(built output; requires `--experimental-ffi`, handled by the scripts).

There is no root `pnpm test` — tests are the TUI suite (`pnpm tui:test`) and
the two dependency-free script tests at the bottom of
[Verifying your setup](#verifying-your-setup).

## Verifying your setup

```bash
pnpm install
pnpm check-types
pnpm lint
pnpm build
pnpm tui:test                                                   # Node 26 shell required
node --test scripts/sync-contributions.test.mjs
node --test scripts/project-path.test.mjs
```

If all of these pass and `pnpm dev` starts web + studio (+ TUI under
Node 26), the project is ready to work on. Note `pnpm build` for the web app
also runs a prerender step that fetches project data from Sanity — without
valid `VITE_SANITY_*` values it warns and builds with static routes only
instead of failing.

After editing Sanity schemas in `apps/studio/schemaTypes/`, run
`pnpm typegen` to regenerate `apps/web/sanity.types.ts` (it scans
`apps/web/src/**/*.{ts,tsx}` for queries).

See [agent-setup.md](./agent-setup.md) for a detailed guide aimed at AI
coding agents, including Sanity MCP/agent-toolkit setup and a
fork/rebrand checklist.

## Terminal portfolio (TUI)

`apps/tui` serves the same portfolio over SSH, terminal.shop-style:
`ssh -p 23234 localhost` (or `ssh ssh.yourdomain.com` once deployed) opens a
keyboard-driven TUI — Home (hero + socials), Open Source, Experience,
Projects, Blog — with no install or account for visitors. Content is the
same Sanity dataset as the website, loaded via `@repo/api` at startup.

```bash
nvm use 26                       # required: Node >= 26.4 for OpenTUI FFI
mkdir -p apps/tui/.local && chmod 700 apps/tui/.local
ssh-keygen -t ed25519 -N '' -f apps/tui/.local/ssh_host_ed25519_key   # once per machine

pnpm tui:ssh                     # terminal 1: SSH server on 127.0.0.1:23234
ssh -p 23234 localhost           # terminal 2: connect like a visitor
pnpm tui                         # or run the same UI in your local terminal
```

Keys: `1–5`/`Tab`/`←→` switch screen · `j/k`/`↑↓` move · `Enter` expands
details · `y` copies the selected link to your clipboard · `q` quits.
Full build-to-deployment walkthrough (Docker + VPS): [apps/tui/docs/GUIDE.md](./apps/tui/docs/GUIDE.md).

## Deployment

### Web (`apps/web`)

Static build (`pnpm web:build`): `tsc -b && vite build`, then
`apps/web/scripts/prerender.mjs` copies `dist/index.html` to `/blogs` and
each project page (rewriting title/description/canonical/OG/Twitter tags)
and generates `dist/sitemap.xml`. Set the three `VITE_SANITY_*` variables in
your host's dashboard **before** building — they are baked into the bundle.

- **Vercel:** `apps/web/vercel.json` already rewrites all routes to
  `index.html` and sets cache/security headers.
- **Other static hosts:** `apps/web/public/_redirects` covers hosts that
  support that convention; otherwise the host must serve `index.html` for
  `/project` and `/project/*` so direct links and reloads work.
- ⚠️ If you fork this site, change the hardcoded `SITE_URL`
  (`https://www.abhinab.tech`) in `apps/web/scripts/prerender.mjs` — it
  drives the canonical/OG URLs and the sitemap.

### Studio (`apps/studio`)

```bash
pnpm studio:deploy   # requires SANITY_PROJECT_ID / SANITY_DATASET (see env table)
```

### TUI (`apps/tui`)

Docker on a VPS (compose file in `apps/tui/deployment/`, build context =
repo root): generate the SSH host key once on the machine, publish its
fingerprint, back the key up, and point an `ssh.<domain>` DNS record at the
box. Step-by-step: [apps/tui/docs/GUIDE.md](./apps/tui/docs/GUIDE.md)
Ch. 14–15.

## Automatic GitHub contributions

The `Sync GitHub contributions` GitHub Actions workflow imports public authored PRs
into the existing Sanity `openSource` collection hourly. The website reads this
content at runtime and refreshes it every minute; no per-PR deployment is needed.
Merged records appear automatically when contributed to repositories owned by
someone else. Currently working PRs (status `open` or `in_progress`, including
drafts) also appear, badged Open/WIP. Closed PRs stay hidden unless you set
**Visibility override** to Always show in Studio.

### One-time activation

1. In this GitHub repository's **Settings → Secrets and variables → Actions**, add:
   - Secret `SANITY_WRITE_TOKEN`: a Sanity API token with Editor access to the target dataset.
   - Variable `SANITY_PROJECT_ID`: the same project ID used by the website.
   - Variable `SANITY_DATASET`: the same dataset used by the website (defaults to `production`).
   - Optional variable `CONTRIBUTIONS_GITHUB_USERNAME`: your GitHub login (defaults to the repository owner).
2. Merge the workflow into the default branch and deploy the web app and Studio once.
3. Under **Actions → Sync GitHub contributions**, choose **Run workflow** for the initial import.
   Later runs use GitHub's built-in token; no personal GitHub token is required.

In Studio, **Show** is the master switch. **Visibility override** can force a public
PR to show or hide; Automatic uses the rules above. **Pin to top** sorts a contribution
first within the existing organization/project grouping and adds a Featured label.
Publish your edits for them to appear. Sync preserves your title, description,
visibility and pin choices. `Latest GitHub title` holds the upstream title separately.
Existing manually entered contributions retain their visibility and are matched by
exact PR URL on import. Draft-only matches are updated without being published.

The sync reads every page before writing. An API failure leaves existing content
available and fails the workflow for investigation. Successfully imported records
that disappear from the public GitHub results are hidden on the next successful
sync (even with Always show); their old metadata remains in Sanity. Use a dataset
appropriate for public portfolio content. Schedules may be delayed by GitHub, and
scheduled workflows in inactive public repositories can be disabled by GitHub.
Sanity CDN caching can add a short delay. Avoid running concurrent manual copies of
the sync; workflow runs are serialized to prevent duplicate imports.

Run the dependency-free sync tests with:

```sh
node --test scripts/sync-contributions.test.mjs
```

API references: [GitHub pagination](https://docs.github.com/en/graphql/guides/using-pagination-in-the-graphql-api)
and [Sanity mutations](https://www.sanity.io/docs/http-reference/mutation).

### Portfolio project pages and experience logos

- Home shows four projects; **More projects** opens `/project`. Project titles and
  **Details** open individual project pages.
- In Studio → Project, generate **Project URL** from the title for a readable
  `/project/my-project` link. Existing records without a slug use a title-and-ID
  fallback; those fallback links continue to work after a slug is added.
- **Project details (Markdown)** accepts headings, lists, links, fenced code blocks,
  and GitHub-style tables. Raw HTML is ignored. Publish edits to display them.
- In Studio → Experience, upload **Company logo**. Missing or failed images fall
  back to company initials.
- Deploy the updated Studio and web app. The web app includes Vercel rewrites and
  a `public/_redirects` file for hosts supporting that convention. Other hosts
  must serve `index.html` for `/project` and `/project/*` so direct links and reloads work.
- Run route URL checks with `node --test scripts/project-path.test.mjs`.

## Development conventions

- **Package manager:** always pnpm (pinned `pnpm@9.0.0`); never commit `.env` files.
- **Pre-commit (Husky):** `.husky/pre-commit` runs
  `turbo run lint check-types test` for `web`, `tui`, `@repo/api`, and
  `@repo/icons`. If a commit is blocked, fix the failure rather than
  `--no-verify`.
- **Lint/format:** oxlint (`.oxlintrc.json` at the root, plus
  `apps/web/.oxlintrc.json`); Prettier config lives in `apps/studio/package.json`
  (no semicolons, single quotes, print width 100, no bracket spacing). Run
  `pnpm format` before finishing.
- **TypeScript:** extend presets from `@repo/typescript-config`; don't
  duplicate configs per app. (Web/TUI/packages use TS ~6.0.2, the studio
  uses ^5.8 — intentional.)
- **Content:** Sanity types/queries belong in `@repo/api`; social-icon tokens
  and company initials belong in `@repo/icons` (add a platform in both
  `social-icon.ts` and the `/react` SVG components so web and TUI update
  together).
- **PRs:** use `.github/pull_request_template.md`; issue forms are in
  `.github/ISSUE_TEMPLATE/`.

## Troubleshooting

| Symptom                                                                      | Likely cause / fix                                                                                                                                                                                                                                                         |
| ---------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `native FFI is not available for this runtime`, or the TUI exits immediately | Started under Node < 26.4. Fix: `nvm use 26` (see `apps/tui/.nvmrc`), then re-run. The entry points pre-check and exit with an explicit message.                                                                                                                           |
| Web app boots but shows no content / studio fails to load                    | `.env` missing or project ID wrong. Copy the `.env.example` files (step 2 above) and make sure all apps use the same project ID/dataset.                                                                                                                                   |
| `pnpm typegen` / `pnpm studio:deploy` fails on missing project ID            | The CLI pair `SANITY_PROJECT_ID` / `SANITY_DATASET` is not in `apps/studio/.env.example` — add it manually (same values as `SANITY_STUDIO_*`).                                                                                                                             |
| TUI shows placeholder/fallback content                                       | Sanity env missing/invalid: check `apps/tui/.env`, then the `apps/web/.env` fallback. The log line `using bundled fallback content` / `using fallback` is the tell.                                                                                                        |
| `ssh: REMOTE HOST IDENTIFICATION HAS CHANGED`                                | The host key in `apps/tui/.local/` was regenerated. Verify the new fingerprint (`ssh-keygen -lf apps/tui/.local/ssh_host_ed25519_key`), then run `ssh-keygen -f ~/.ssh/known_hosts -R '[localhost]:23234'` on the client. Never regenerate the key silently in production. |
| Port `23234` already in use                                                  | A previous `pnpm tui:ssh` is still running (`fuser -k 23234/tcp` to clear it in dev). Same idea for `5173`/`3333`.                                                                                                                                                         |
| Install errors / peer-worktree issues                                        | Wrong package manager or pnpm major. Use pnpm 9.x only (`corepack enable` or `npm i -g pnpm@9.0.0`), delete `node_modules`, and reinstall.                                                                                                                                 |
| Stale cached build/lint results                                              | Turbo cache: delete the relevant `.turbo` directories (or the repo-root `.turbo`) and re-run. `dev`/`typegen`/`test` tasks are uncached.                                                                                                                                   |
| Production site doesn't pick up new env values                               | `VITE_*` variables are baked in at build time — set them in the host dashboard and **rebuild/redeploy**.                                                                                                                                                                   |
