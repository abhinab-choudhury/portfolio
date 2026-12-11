# SSH Portfolio TUI (`apps/tui`)

A [terminal.shop](https://terminal.shop)-style portfolio served over SSH,
built with **OpenTUI** (`@opentui/react` + `@opentui/ssh`) on Node ≥26.4 (`--experimental-ffi`): visitors run **`ssh tui.yourdomain.com`** (dev:
`ssh -p 23234 localhost`) and navigate Home / Projects / Experience / Blog /
Contact with the keyboard. Content loads live from the same Sanity dataset
as `apps/web`. The identical UI also runs in a local terminal.

> **New here? Read [docs/GUIDE.md](docs/GUIDE.md)** — the full chapter-wise
> walkthrough: concepts → code → tests → Docker → VPS deployment → hardening
> → troubleshooting → roadmap. (It also documents the earlier hand-rolled
> ANSI engine this replaced, and the migration map in Appendix D.)

## Quick start

```sh
# from repo root: pnpm install --filter tui
cd apps/tui
cp .env.example .env   # fill SANITY_* from apps/web/.env (server-side names)
mkdir -p .local && chmod 700 .local
ssh-keygen -t ed25519 -N '' -f .local/ssh_host_ed25519_key

pnpm dev:local         # local terminal TUI (no SSH needed)
pnpm dev:ssh           # SSH server on 127.0.0.1:23234
# second terminal:
ssh -p 23234 localhost
```

Keys: `←/→`/`Tab`/`1–5` switch screen (Home / Open Source / Experience /
Projects / Blog — same order as the website; socials live on Home) ·
`↑/↓`/`j/k` move · `Enter` expands a row (Markdown details) · `y` copies
the row's link (GitHub / PR / socials) to your clipboard · `Esc` home ·
`q` quits. Minimal black-and-white layout, vertically centered, no panel
border; built from OpenTUI `TabSelect` + `ScrollBox` (styled scrollbar) +
`Markdown`.

## Commands

| Command                          | What                                                              |
| -------------------------------- | ----------------------------------------------------------------- |
| `pnpm dev:local`                 | Run TUI locally from source via tsx (`tsx src/cli.ts`)            |
| `pnpm dev:ssh`                   | Run SSH server from source via tsx                                |
| `pnpm build`                     | `tsc` → `dist/` (JSX via `@opentui/react`)                        |
| `pnpm start:ssh`                 | Run built SSH server (`node --experimental-ffi dist/ssh/main.js`) |
| `pnpm test`                      | Build + `node --test` (key adapter, model, rows)                  |
| `pnpm lint` / `pnpm check-types` | oxlint / strict TS                                                |

Runtime: **Node ≥26.4** with `--experimental-ffi` (OpenTUI requirement). Everything runs through pnpm — no Bun. Select it with `nvm use 26`.

## Deployment

Docker (build context = repo root) + Compose with a persistent host key —
see GUIDE Ch 14–15:

```sh
cd apps/tui
docker compose -f deployment/docker-compose.yml up --build -d
```

Security posture: `none` auth, no shell/exec/sftp/env accepted, per-session
idle/max timeouts, session cap, non-root read-only container. The SSH host
key is the server identity — generate it once per machine and back it up.

## Monorepo scripts

From the repo root (pnpm + Turborepo): `pnpm tui` (local TUI),
`pnpm tui:ssh` (SSH server), `pnpm tui:build`, `pnpm tui:test`. Turbo task
definitions (`dev:local`, `dev:ssh`, `start:ssh`, `test`) live in the root
`turbo.json`; the app deliberately has no plain `dev` script so root
`pnpm dev` doesn't launch an interactive TUI alongside web/studio. A former
Go/Wish scaffold (`apps/ssh-server`) was removed — this app is the only SSH
portfolio (see GUIDE Ch 1 / Appendix D).

## Stack

TypeScript (ESM) · **OpenTUI** (`@opentui/core` native renderer + `@opentui/react` JSX) · `@opentui/ssh` server (per-session `CliRenderer`, PTY/resize/keys handled by the package) · `@sanity/client` (live GROQ content) · Node 26 runtime. The pure state machine in `src/tui/model.ts` is unchanged from the previous hand-rolled engine.
