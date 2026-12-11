# Portfolio Website

> Abhinab Choudhury

A personal portfolio monorepo: a Sanity-backed website, a Sanity Studio, and a terminal.shop-style SSH portfolio TUI — all reading the same Sanity content through shared packages.

## Stack

- **Monorepo:** [Turborepo](https://turborepo.com) + [pnpm workspaces](https://pnpm.io/workspaces)
- **Web app** (`apps/web`): React 19 + TypeScript + Vite + Tailwind CSS, powered by `@sanity/client`
- **Studio** (`apps/studio`): Sanity CMS content studio
- **TUI app** (`apps/tui`): SSH portfolio (`ssh -p 23234 localhost`) built with OpenTUI (`@opentui/react` + `@opentui/ssh`) on Node 26 — see [its README](./apps/tui/README.md) and the [chapter-wise build/deploy guide](./apps/tui/docs/GUIDE.md)
- **Shared API** (`packages/api`, `@repo/api`): Sanity types + GROQ queries used by both web and TUI
- **Shared icons** (`packages/icons`, `@repo/icons`): 2-letter social tokens (`[gh]`, `[in]`, …) for the TUI and brand SVG components (`@repo/icons/react`) for the web, plus company initials
- **Shared config** (`packages/typescript-config`): TypeScript presets used across the workspace

## Prerequisites

- **Node.js** >= 18 for web/studio; **Node.js >= 26.4** for the TUI (`nvm use 26` — see `apps/tui/.nvmrc`; OpenTUI needs native FFI)
- **pnpm** >= 9 (this repo is pinned to `pnpm@9.0.0` in `package.json`)

## Getting Started

```bash
# 1. Install dependencies
pnpm install

# 2. Configure environment variables
cp apps/web/.env.example apps/web/.env        # Web client
cp apps/studio/.env.example apps/studio/.env  # Sanity studio
cp apps/tui/.env.example apps/tui/.env        # TUI server (optional in dev: falls back to apps/web/.env values)

# 3. Run everything (web + studio)
pnpm dev
```

| Command              | Description                                      |
| -------------------- | ------------------------------------------------ |
| `pnpm dev`           | Run web, studio, and the TUI SSH server (Node 26) |
| `pnpm web`           | Run only the web app (`--filter=web`)            |
| `pnpm studio`        | Run only the studio (`--filter=studio`)          |
| `pnpm build`         | Build all workspaces                             |
| `pnpm lint`          | Lint all workspaces (oxlint)                     |
| `pnpm check-types`   | Type-check all workspaces                        |
| `pnpm typegen`       | Generate Sanity schema types (`sanity.types.ts`) |
| `pnpm studio:deploy` | Deploy the Sanity studio                         |
| `pnpm tui`           | Run the terminal TUI locally (`--filter=tui`)    |
| `pnpm tui:ssh`       | Run the TUI SSH server on `127.0.0.1:23234`      |
| `pnpm tui:build`     | Build the TUI                                    |
| `pnpm tui:test`      | Test the TUI (key adapter, model, rows)          |

The web app runs via Vite and the studio on the Sanity dev server (defaults: web on `http://localhost:5173`, studio on `http://localhost:3333`).

## Environment Variables

| File               | Variable                   | Description                            |
| ------------------ | -------------------------- | -------------------------------------- |
| `apps/web/.env`    | `VITE_SANITY_PROJECT_ID`   | Sanity project ID for the web client   |
| `apps/web/.env`    | `VITE_SANITY_DATASET`      | Sanity dataset (e.g. `production`)     |
| `apps/web/.env`    | `VITE_SANITY_API_VERSION`  | Sanity API version (e.g. `2024-01-01`) |
| `apps/studio/.env` | `SANITY_STUDIO_PROJECT_ID` | Project ID used by the studio config   |
| `apps/studio/.env` | `SANITY_STUDIO_DATASET`    | Dataset used by the studio config      |
| `apps/studio/.env` | `SANITY_PROJECT_ID`        | Project ID used by the Sanity CLI      |
| `apps/studio/.env` | `SANITY_DATASET`           | Dataset used by the Sanity CLI         |

| `apps/tui/.env`    | `SANITY_PROJECT_ID` / `SANITY_DATASET` / `SANITY_API_VERSION` | Same Sanity project as web (no `VITE_` prefix); in monorepo dev, empty values fall back to `apps/web/.env` |
| `apps/tui/.env`    | `SSH_LISTEN_ADDR`, `SSH_HOST_KEY_PATH`, `SSH_IDLE_TIMEOUT_MS`, `SSH_MAX_TIMEOUT_MS`, `SSH_MAX_SESSIONS` | TUI SSH listener, host key, session limits (defaults in `apps/tui/.env.example`) |

All `.env` files are gitignored — never commit real values.

## Verifying Your Setup

```bash
pnpm install
pnpm check-types
pnpm lint
```

If all three pass and `pnpm dev` starts both servers, the project is ready to work on.

See [agent-setup.md](./agent-setup.md) for a detailed guide aimed at AI coding agents.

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
