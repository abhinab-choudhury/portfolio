# Build a terminal.shop-style SSH Portfolio TUI in TypeScript — Complete Guide

> Companion app: [`apps/tui`](../) in this repo. Every snippet below is the real
> code in that folder; file paths are given so you can follow along.
> Target experience: a visitor runs **`ssh tui.yourdomain.com`** and lands in a
> full-screen keyboard-driven portfolio — no install, no account — exactly like
> [terminal.shop](https://terminal.shop) selling coffee, except yours shows
> projects, experience, blog posts and contact links.
>
> **Engine update (OpenTUI):** the UI engine is now **OpenTUI**
> (`@opentui/react` + `@opentui/ssh`, Node 26 runtime). Chapters 6, 8, 9 and 11
> describe the original hand-rolled ANSI/ssh2 engine; they are kept as the
> conceptual background, and **Appendix D** maps every replaced piece to its
> OpenTUI equivalent in the current code (`src/ui/App.tsx`,
> `src/tui/key-event.ts`, `src/ssh/server.ts`). The Model (Ch 7), content
> layer (Ch 5) and deployment chapters (14–16) describe the current code,
> with the Node/glibc runtime notes in Ch 14 / Appendix D.

## Contents

- [Ch 0 — What you are building](#ch-0--what-you-are-building)
- [Ch 1 — Go (existing) vs TypeScript (new): the honest decision](#ch-1--go-existing-vs-typescript-new-the-honest-decision)
- [Ch 2 — Terminal concepts you must know](#ch-2--terminal-concepts-you-must-know)
- [Ch 3 — Repo setup](#ch-3--repo-setup)
- [Ch 4 — Configuration & environment](#ch-4--configuration--environment)
- [Ch 5 — Content layer: live Sanity data](#ch-5--content-layer-live-sanity-data)
- [Ch 6 — Reading the keyboard](#ch-6--reading-the-keyboard-keys-ts)
- [Ch 7 — The Model: state & navigation](#ch-7--the-model-state--navigation-model-ts)
- [Ch 8 — The View: rendering a frame](#ch-8--the-view-rendering-a-frame-render-ts)
- [Ch 9 — Sessions: one UI, two transports](#ch-9--sessions-one-ui-two-transports-session-ts)
- [Ch 10 — Running it locally first](#ch-10--running-it-locally-first)
- [Ch 11 — The SSH server](#ch-11--the-ssh-server-server-ts)
- [Ch 12 — Testing](#ch-12--testing)
- [Ch 13 — Building in the monorepo](#ch-13--building-in-the-monorepo)
- [Ch 14 — Packaging with Docker](#ch-14--packaging-with-docker)
- [Ch 15 — Deploying on a VPS, step by step](#ch-15--deploying-on-a-vps-step-by-step)
- [Ch 16 — Production hardening checklist](#ch-16--production-hardening-checklist)
- [Ch 17 — Troubleshooting](#ch-17--troubleshooting)
- [Ch 18 — Roadmap: from portfolio to terminal.shop](#ch-18--roadmap-from-portfolio-to-terminalshop)
- [Appendix A — File map](#appendix-a--file-map) · [B — Glossary](#appendix-b--glossary) · [C — Command cheat sheet](#appendix-c--command-cheat-sheet)

---

## Ch 0 — What you are building

```
                        YOUR VPS                              VISITOR'S MACHINE
 ┌──────────────────────────────────────────┐        ┌──────────────────────────────┐
 │  Docker container: portfolio-tui         │        │  OpenSSH / PuTTY / Windows   │
 │  ┌────────────────────────────────────┐  │  SSH   │  Terminal — just `ssh`       │
 │  │ ssh2 Server (Ch 11)                │◄─┼────────┤  ssh tui.yourdomain.com      │
 │  │  · none auth, no shell, no exec    │  │  TCP   │                              │
 │  │  · one TuiSession per connection   │  │  22/    │  sends: keystrokes,          │
 │  │       │                            │  │  23234 │         terminal size        │
 │  │       ▼  Readable/Writable streams │  │        │  receives: ANSI screen       │
 │  │  TuiSession ── Model ── View       │  │        │         frames               │
 │  │  (Ch 7–9, shared with local mode)  │  │        └──────────────────────────────┘
 │  └────────────────────────────────────┘  │
 │        ▲ loads once at startup           │
 │  Sanity (same dataset as apps/web)       │
 └──────────────────────────────────────────┘
```

Three ideas carry the whole project:

1. **The server renders everything.** The visitor's machine only sends
   keystrokes and draws ANSI text. That is why it works anywhere `ssh` works.
2. **One app, two transports.** Local terminal and SSH channel are both just
   byte streams, so the identical UI runs in both (Ch 9–11).
3. **State lives per session.** Each connection gets its own `Model`
   instance; two visitors never affect each other.

An earlier Go/Wish scaffold (`apps/ssh-server`) was removed from this repo;
this TypeScript app is now the only SSH portfolio, in the same language and
toolchain (pnpm + Turborepo) as the rest of your repo. (The Go scaffold
remains in git history if ever needed.)

---

## Ch 1 — Why TypeScript + OpenTUI: the decision record

|                      | Go/Wish + Bubble Tea (former `apps/ssh-server`, removed)               | TypeScript — `apps/tui` (this guide)                                                               |
| -------------------- | ---------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| SSH server library   | **Wish** (Charm) — batteries included, one-liner Bubble Tea middleware | **`@opentui/ssh`** — per-session `CliRenderer`, auth/timeouts/limits built in (Appendix D)         |
| TUI framework        | **Bubble Tea** MVU model, mature                                       | **OpenTUI + React** JSX flex layout; pure `model.ts` state machine kept (Ch 7)                     |
| Data                 | JSON file via `internal/infra/data`                                    | **Live Sanity** via shared `@repo/api` package (same GROQ as `apps/web`)                           |
| Shared code with web | None — separate language/toolchain                                     | Same TS/pnpm/Turborepo workspace as `web`/`studio`                                                 |
| Single binary        | `go build` → one static binary                                         | Node 26 runtime needed; Docker image instead (Ch 14)                                               |
| Risk                 | Less Go experience → slower debugging                                  | OpenTUI needs Node ≥26.4 + `--experimental-ffi`; native lib is platform/libc-specific (Appendix D) |

**Why not Ink (React for terminals)?** Ink assumes a real local TTY: it reads
`process.stdin`, listens to the local window size, and wants raw mode on your
own terminal. Over SSH each visitor's "stdin/stdout/resize" arrives through a
different channel object. Ink _can_ be pointed at custom streams, but resize
events and multiple concurrent sessions become fragile hacks. For a
server-rendered, multi-session SSH app, a small hand-rolled renderer over
streams is the reliable shape — and it teaches you exactly what Bubble Tea
does under the hood.

**When to revisit Go:** if you outgrow this (thousands of concurrent
sessions, need Wish middleware, want the single binary), the removed Go
scaffold is recoverable from git history. The _design_ (Model/View/session,
content provider, host-key discipline) transfers 1:1.

---

## Ch 2 — Terminal concepts you must know

| Concept              | Meaning                                                                                                                              | Where you meet it                                                                                                 |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------- |
| **TTY / PTY**        | A pseudo-terminal: the fake terminal SSH creates per connection. The client sends keystrokes + size; the server writes screen bytes. | SSH `pty` request (`server.ts:44`)                                                                                |
| **Raw mode**         | Terminal stops echoing keys and line-buffering, so `q` arrives instantly instead of after Enter.                                     | Local: `stdin.setRawMode(true)` (`cli.ts`). Over SSH the _client_ terminal is put in raw mode by OpenSSH for you. |
| **ANSI escapes**     | Control sequences like `\x1b[2J` (clear). Colors are `\x1b[36m` cyan … `\x1b[0m` reset.                                              | `src/tui/ansi.ts`                                                                                                 |
| **Alternate screen** | `\x1b[?1049h` switches to a blank buffer so the TUI doesn't pollute scrollback; `l` restores it on exit.                             | `session.ts` start/dispose                                                                                        |
| **Hide/show cursor** | `\x1b[?25l` / `h`. TUIs hide the cursor and draw their own `›` marker.                                                               | `session.ts`                                                                                                      |
| **Resize**           | Local: `stdout.on('resize')`. SSH: the client sends `window-change` with new cols/rows. Both funnel into `session.resize(w,h)`.      | `cli.ts`, `server.ts:75`                                                                                          |
| **Key encodings**    | ArrowUp = bytes `ESC [ A`. Tab = `\t`, Enter = `\r`, Ctrl+C = `\x03`.                                                                | `src/tui/keys.ts` (Ch 6)                                                                                          |

> **Rule of the whole app:** never print a styled string into a width
> calculation. Truncate/wrap _plain_ text first, style afterwards — ANSI codes
> have zero visible width but non-zero `.length`, and mixing them up is the
> #1 beginner TUI bug (see `ansi.ts` helpers).

---

## Ch 3 — Repo setup

`apps/tui` is a new pnpm-workspace app next to `web` and `studio`. Root
`pnpm-workspace.yaml` already globs `apps/*`, so no workspace edit is needed.
Root scripts were added for convenience:

```jsonc
// package.json (root)
"tui":        "turbo run dev --filter=tui",
"tui:build":  "turbo run build --filter=tui",
"tui:ssh":    "turbo run start:ssh --filter=tui"
```

`apps/tui/package.json` essentials:

```jsonc
{
  "name": "tui",
  "private": true,
  "type": "module",
  "bin": { "portfolio-tui": "./dist/cli.js" },
  "scripts": {
    "build": "tsc -p tsconfig.json",
    "dev:local": "tsx src/cli.ts",
    "dev:ssh": "tsx src/ssh/main.ts",
    "start:ssh": "node --experimental-ffi dist/ssh/main.js",
    "test": "tsc -p tsconfig.json && node --test \"dist/**/*.test.js\"",
    "lint": "oxlint src",
    "check-types": "tsc -p tsconfig.json --noEmit",
  },
  "dependencies": {
    "@opentui/core": "^0.9.17",
    "@opentui/react": "^0.9.17",
    "@opentui/ssh": "^0.9.17",
    "@sanity/client": "^7.25.0",
    "react": "^19.2.7",
  },
}
```

Runtime: **Node ≥ 26.4** with `--experimental-ffi` (select it via
`nvm use 26`). OpenTUI's renderer is a native library loaded through FFI,
so older Node versions cannot run it — the scripts already pass the flag,
and the Docker image uses `node:26-bookworm-slim` (Ch 14). Everything is
driven through pnpm (`pnpm --filter tui …` / root `pnpm tui*`); dev runs TS
source via `tsx`. JSX compiles through `@opentui/react`
(`jsxImportSource`), so the tsconfig sets `moduleResolution: "bundler"` +
`jsx: "react-jsx"`.

`tsconfig.json` extends your shared preset but targets Node (no DOM),
`NodeNext` modules, output to `dist/`:

```jsonc
{
  "extends": "@repo/typescript-config/base.json",
  "compilerOptions": {
    "lib": ["ES2022"],
    "types": ["node"],
    "module": "NodeNext",
    "moduleResolution": "NodeNext",
    "outDir": "dist",
    "rootDir": "src",
    "declaration": false,
  },
}
```

Install (from repo root): `pnpm install --filter tui`

> **ssh2 native-build warning is OK.** On install you may see
> `Failed to build optional crypto binding … Done`. ssh2 ships a pure-JS
> fallback; this only costs a little CPU per connection. The Docker build
> passes `--ignore-scripts` for the same reason (musl/Alpine has no prebuilds).

---

## Ch 4 — Configuration & environment

All config is environment variables, parsed once in `src/config.ts`:

| Variable              | Default                       | Purpose                                                            |
| --------------------- | ----------------------------- | ------------------------------------------------------------------ |
| `SANITY_PROJECT_ID`   | — (fallback content)          | Sanity project, **same value** as web's `VITE_SANITY_PROJECT_ID`   |
| `SANITY_DATASET`      | `production`                  | dataset name                                                       |
| `SANITY_API_VERSION`  | `2024-01-01`                  | API version date                                                   |
| `SSH_LISTEN_ADDR`     | `127.0.0.1:23234`             | bind `host:port`. Loopback-only for dev; `0.0.0.0:23234` in Docker |
| `SSH_HOST_KEY_PATH`   | `.local/ssh_host_ed25519_key` | server identity key (Ch 11)                                        |
| `SSH_IDLE_TIMEOUT_MS` | `600000` (10 min)             | drop silent sessions                                               |
| `SSH_MAX_TIMEOUT_MS`  | `1800000` (30 min)            | hard cap per session                                               |
| `SSH_MAX_SESSIONS`    | `50`                          | concurrent connection cap                                          |

Note the naming trap: the web app uses `VITE_*`-prefixed names because Vite
inlines them into browser code. The TUI is server-side, so it uses the plain
names. Copy the _values_ from `apps/web/.env`, not the names. Template:
[`apps/tui/.env.example`](../.env.example). `.env` and `.local/` are gitignored
— never commit either.

Generate the SSH host key once per machine (your laptop ≠ your VPS):

```sh
cd apps/tui
mkdir -p .local && chmod 700 .local
ssh-keygen -t ed25519 -N '' -f .local/ssh_host_ed25519_key
ssh-keygen -lf .local/ssh_host_ed25519_key.pub   # fingerprint — publish this (Ch 15)
```

---

## Ch 5 — Content layer: live Sanity data

`src/content/sanity.ts` uses the shared `@repo/api` package's GROQ projections (also used by `apps/web` via its thin `lib/queries.ts` binding)
(`apps/web/src/lib/queries.ts`): projects, experience, recent blogs, social
links — trimmed to what a terminal can show. Load **once at startup**, with a
5-second timeout and a bundled fallback so the server always boots:

```ts
export async function loadContent(
  env = process.env,
): Promise<PortfolioContent> {
  const projectId = env.SANITY_PROJECT_ID;
  if (!projectId) return fallbackContent; // dev with no .env
  const client = createClient({ projectId, dataset, apiVersion, useCdn: true });
  try {
    /* Promise.race([Promise.all([...4 queries]), 5s timeout]) */
  } catch {
    return fallbackContent;
  } // Sanity down ≠ TUI down
}
```

Trade-offs to know:

- **Loaded once** = zero per-visitor latency, but content changes need a
  restart (`docker compose restart`) until you add a refresh timer/cache
  (roadmap, Ch 18). Fine for a portfolio; wrong for news.
- **Fallback content** (`src/content/fallback.ts`) is deliberately labelled
  "Example Project … Sanity is not configured". If visitors see it in
  production, your env vars didn't reach the container (Ch 17).
- The `show == true` filter is respected, so Studio is the single source of
  truth — publish in Studio, restart TUI, done. No duplicate JSON to maintain.

---

## Ch 6 — Reading the keyboard (`keys.ts`)

Terminals don't send "ArrowUp"; they send three bytes. `parseKeys()` is the
only module that knows the encodings and turns a raw chunk into named keys:

```ts
const SEQUENCES: Record<string, Key> = {
  "\x1b[A": { type: "up" },
  "\x1b[B": { type: "down" },
  "\x1b[C": { type: "right" },
  "\x1b[D": { type: "left" },
  "\x1b[5~": { type: "pageup" },
  "\x1b[6~": { type: "pagedown" },
  "\x1b[Z": { type: "shift-tab" },
  "\t": { type: "tab" },
  "\r": { type: "enter" },
  "\x03": { type: "ctrl-c" },
  "\x7f": { type: "backspace" },
};
```

Parser details that matter:

1. **A chunk can hold many keys** (key repeat, paste). Loop until exhausted —
   don't assume one keypress per `data` event.
2. **Longest match first** (`\x1b[6~` before `\x1b[` …). Order matters.
3. **A bare `\x1b`** (no following bytes) is the Esc key, not an error.
4. Everything else printable becomes `{ type: 'char', char }`; unrecognised
   control bytes become `{ type: 'unknown' }` and are ignored downstream.

This layer is unit-tested directly (`keys.test.ts`, Ch 12) — no terminal
needed to verify it.

### Key map (the whole UX contract)

| Keys                                         | Action                                                |
| -------------------------------------------- | ----------------------------------------------------- |
| `←`/`→`, `Tab`/`Shift+Tab`, `h`/`l`, `1`–`5` | switch screen (Home/Projects/Experience/Blog/Contact) |
| `↑`/`↓`, `k`/`j`, `PgUp`/`PgDn`              | move selection (wraps)                                |
| `g` / `G`                                    | first / last row                                      |
| `Enter`                                      | expand/collapse selected row's details                |
| `Esc`                                        | back to Home                                          |
| `q`, `Ctrl+C`, `Ctrl+D`                      | quit (restores terminal!)                             |

---

## Ch 7 — The Model: state & navigation (`model.ts`)

Borrow Bubble Tea's MVU shape, minus the framework:

```
        key event          ┌─────────┐
   ───────────────────────►│ update  │──► next Model (mutated copy semantics)
                           │ (pure-ish)│
   Model ─────────────────►│ render  │──► string frame ──► terminal
        content (fixed)    └─────────┘
```

```ts
export interface Model {
  screen: ScreenId; // 'home' | 'projects' | ...
  selected: Record<ScreenId, number>; // cursor per screen — remembered!
  expanded: boolean; // Enter toggled detail block
  width: number;
  height: number; // last known terminal size
  quit: boolean;
}
export function update(model, key, content): Model {
  /* switch on key.type */
}
```

Design points:

- **Selection is per-screen**, so leaving Projects at row 7 and coming back
  keeps you at row 7. `expanded` resets on any navigation so it never leaks
  across rows.
- **Wrap-around movement** via `((cur + delta) % len + len) % len` — pressing
  `k` on the first row lands on the last. `G` sets the last index directly
  (a huge delta through modulo would wrap to a wrong row).
- **Quit is data, not `process.exit`.** `update` sets `model.quit = true`;
  the session layer reacts by restoring the terminal (Ch 9). The model must
  never touch streams — that separation is what makes it unit-testable.

---

## Ch 8 — The View: rendering a frame (`render.ts`)

`render(model, content): string` is a pure function: same inputs, same frame.
Responsibilities, in order:

1. **Too small?** Under 60×18 show "Terminal too small … Press q" instead of
   garbling. (A phone-sized terminal genuinely cannot show tabs + list.)
2. **Header:** `1 Home   2 Projects   …` with the active tab bold-green.
   Numbered tabs teach the `1`–`5` shortcuts for free.
3. **Body:** home screen is prose; list screens map content → rows
   (`title` + optional `detail[]` lines shown only for the _selected_ row
   when `expanded`).
4. **Windowing:** when rows exceed the screen height, slice a window that
   keeps the selected row visible and shows `⋯ N more below (j / ↓)`.
   Naïve "print all rows" breaks the moment you have 30 projects.
5. **Footer:** the permanent one-line help reminder.
6. **Pad to full height** and join with `\r\n` (raw mode: `\n` alone doesn't
   return the carriage — another classic bug).

Text helpers in `ansi.ts`: `truncate`, `pad`, `wrapText` all operate on
_plain_ text; styling (`bold`, `cyan`, `dim`, …) is applied after measuring.
Keep that order religiously.

---

## Ch 9 — Sessions: one UI, two transports (`session.ts`)

```ts
export class TuiSession {
  constructor(opts: {
    input: Readable;
    output: Writable;
    content;
    width;
    height;
    onExit?;
  });
  start(); // alt-screen + hide cursor + first frame; wire 'data'
  resize(w, h); // store size, redraw
  dispose(); // show cursor + exit alt-screen, resolve `done`
  readonly done; // Promise<number> — local CLI awaits this
}
```

The trick of the whole design: a local `process.stdin/stdout` pair and an SSH
channel both satisfy `Readable`/`Writable`. The session code never learns
which one it has. `dispose()` is idempotent and always restores the cursor
and the visitor's original screen — quitting a badly-behaved TUI that leaves
the terminal broken is the fastest way to lose a visitor.

Data flow per keypress: `input 'data'` → `parseKeys` → `update` (per key)
→ `render` → `output.write(moveHome + frame)`. Re-rendering the full frame
each keypress is fine at portfolio scale (a few KB); diffing is a later
optimisation (Ch 18).

---

## Ch 10 — Running it locally first

`src/cli.ts` is the local transport: verify TTY, `setRawMode(true)`, forward
`stdout` resize events, translate SIGINT/SIGTERM into a clean `dispose()`.

```sh
cd apps/tui
pnpm dev:local        # tsx src/cli.ts — no build step needed in dev
# navigate: 2 → Projects, j/k, Enter to expand, q to quit
```

Checkpoint: quitting returns your shell prompt exactly as it was (no eaten
lines, cursor visible). If that works locally, SSH (next chapters) is "the
same bytes, delivered by ssh2".

---

## Ch 11 — The SSH server (`server.ts`)

Entry: `src/ssh/main.ts` — load config → verify host key exists → load content
once → `createSshServer(...)` → listen → graceful SIGINT/SIGTERM shutdown.

### 11.1 The connection lifecycle

```
client                server (ssh2)                     your code
  │  TCP connect         │
  │─────────────────────►│  'authentication' event
  │  auth: "none"        │──accept only method==='none'──► anyone may enter
  │  session channel     │  'session' ──accept()──► channel (Session)
  │  pty-req (size,term) │  'pty' ──acceptPty()──► remember cols/rows
  │  shell request       │  'shell' ──acceptShell()──► stream (duplex)
  │                      │     └─► new TuiSession(stream, stream, size…)
  │  keystrokes ────────►│  stream 'data' ──► session (idle timer re-armed)
  │  window-change ─────►│  'window-change' ──► session.resize(cols, rows)
  │  q / disconnect      │  stream 'close' ──► session.dispose(), counters--
```

### 11.2 The security posture (the important part)

Enable **only** what a portfolio needs, reject everything else _explicitly_:

```ts
channel.on("pty", (acceptPty, _rej, info) => {
  pty = info;
  acceptPty();
});
channel.on("exec", (_a, reject) => reject?.()); // ssh host 'rm …' → refused
channel.on("sftp", (_a, reject) => reject?.()); // no file transfer
channel.on("env", (_a, reject) => reject?.()); // no env injection
channel.on("shell", (acceptShell) => {
  /* start TuiSession … */
});
```

Visitors get the application, never an OS shell. Combined with `none` auth
(not your password, not your keys) the blast radius of a compromise is "someone
saw the portfolio" — provided you also run it in Docker as a non-root,
read-only container (Ch 14).

### 11.3 The two ssh2 gotchas that already bit this codebase

1. **No-TTY clients.** `ssh host 'command'` (exec) or a pipe without `-tt`
   arrives with no `pty` event. Handle it: accept the shell, write
   "needs a terminal…", close. Don't crash, don't hang.
2. **`reject` can be `undefined`.** When the client sends a request with
   `wantReply=false` (OpenSSH does this for `env`), ssh2 passes no reject
   callback. Calling it throws `reject is not a function`, the connection
   dies with `Bad packet length`, and you debug for an hour. Always
   `reject?.()`. (Verified fixed — see Ch 12/Ch 17.)
3. **CJS named imports.** ssh2 is CommonJS; Node's ESM loader may not detect
   its named exports (`Server is not exported`). Destructure from the default
   import instead: `import pkg from 'ssh2'; const { Server } = pkg`
   (types can still be named type-only imports).

### 11.4 Limits

Per session: **idle timeout** (10 min, reset on any keystroke) and **max
timeout** (30 min hard cap) — both `setTimeout`s cleared on close. Globally:
`SSH_MAX_SESSIONS` counter decremented on every close path. Without these, a
forgotten `ssh` tab or a trivial script holds a session (and memory) forever.

Test it:

```sh
mkdir -p .local && chmod 700 .local
ssh-keygen -t ed25519 -N '' -f .local/ssh_host_ed25519_key   # once
pnpm dev:ssh            # tsx src/ssh/main.ts  →  listening on 127.0.0.1:23234
# second terminal:
ssh -p 23234 localhost  # first connect: verify fingerprint matches ssh-keygen -lf output
```

---

## Ch 12 — Testing

Three layers, cheapest first. All were run against this exact code:

```sh
pnpm --filter tui build && pnpm --filter tui test     # 11 tests, node:test
pnpm --filter tui lint && pnpm --filter tui check-types
```

1. **Unit** (`src/tui/keys.test.ts`, `model.test.ts` — compiled, then run via
   `node --test "dist/**/*.test.js"`): every key encoding, navigation
   wrap-around, quit semantics, expand rules, tiny-terminal hint. Pure
   functions in, pure assertions out — no TTY required.
2. **SSH smoke** (`scripts/ssh-smoke.mjs`, uses the ssh2 _client_): connects,
   requests a PTY, sends `2` then `q`, asserts home and projects frames
   appeared. Catches transport wiring without a human terminal.

   ```sh
   node scripts/ssh-smoke.mjs 23234    # → SSH SMOKE TEST PASSED
   ```

3. **Real OpenSSH client + abuse cases** (manual, but scriptable):

   ```sh
   ssh -tt -p 23234 localhost                       # interactive: navigate, q
   ssh -p 23234 localhost id                        # → "exec request failed on channel 0" ✔
   ssh -p 23234 localhost < /dev/null               # cycles through home screen (fallback)
   ```

   Two simultaneous `ssh` sessions should navigate independently (per-session
   Model, Ch 9); resizing either terminal reflows only that session.

---

## Ch 13 — Building in the monorepo

```sh
pnpm --filter tui build          # tsc → apps/tui/dist/{cli,ssh/main,tui/*,content/*}
pnpm --filter tui check-types    # tsc --noEmit
pnpm --filter tui lint           # oxlint (same linter as the rest of the repo)
node apps/tui/dist/ssh/main.js   # run built output exactly as production will
```

Turbo depends on nothing upstream for this app (`^build` is a no-op), and
`dist/**` is already declared as a build output in root `turbo.json`, so
`pnpm tui:build` slots into the normal `pnpm build` pipeline. Output is plain
ESM JavaScript — no bundler — because the app is small and Node 24 runs it
directly. (`cli.ts` keeps its `#!/usr/bin/env node` shebang becoming
`dist/cli.js` for the optional `npx`-style local install in Ch 18.)

---

## Ch 14 — Packaging with Docker

[`deployment/Dockerfile`](../deployment/Dockerfile) — note the build context
is the **repo root** (pnpm workspace), not `apps/tui`:

```dockerfile
FROM node:22-alpine AS build
WORKDIR /repo
RUN corepack enable
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/tui/package.json apps/tui/package.json
COPY packages/typescript-config packages/typescript-config
RUN pnpm install --filter tui --frozen-lockfile --ignore-scripts
COPY apps/tui/package.json apps/tui/tsconfig.json apps/tui/
COPY apps/tui/src apps/tui/src
RUN pnpm --filter tui build \
 && pnpm --filter tui deploy --prod --ignore-scripts /out/tui   # prod-only tree

FROM node:22-alpine AS runtime
WORKDIR /app
COPY --from=build /out/tui ./
USER 1000:1000                      # built-in unprivileged `node` user
ENV SSH_HOST_KEY_PATH=/var/lib/tui/ssh_host_ed25519_key
EXPOSE 23234
ENTRYPOINT ["node", "dist/ssh/main.js"]
```

Why these choices:

- **`pnpm deploy --prod`** extracts a standalone `node_modules` containing
  only `ssh2` + `@sanity/client` — the runtime image doesn't drag the whole
  workspace along. `--ignore-scripts` skips ssh2's optional native build
  (pure-JS fallback is fine, Ch 3).
- **Non-root + read-only + `cap_drop: ALL`** (in compose): the long-lived
  public process should be unable to write anywhere except its mounted
  (read-only!) host-key volume. The key is only _read_ at startup.
- **Healthcheck** = TCP connect to the SSH port (there is no `/health` HTTP
  endpoint to curl in an SSH-only service).
- `Dockerfile.dockerignore` beside the Dockerfile keeps `.local/`, `.env`
  and `dist/` out of the build context/history.

Build & try locally:

```sh
docker build -f apps/tui/deployment/Dockerfile -t portfolio-tui .
# compose (repo-root-relative paths are already in the file):
cd apps/tui && docker compose -f deployment/docker-compose.yml up --build -d
ssh -p 23234 localhost
```

---

## Ch 15 — Deploying on a VPS, step by step

Prereqs: a small Linux VPS (1 GB RAM is plenty), Docker Engine + Compose,
a domain with DNS you control.

1. **Get the code & secrets there, separately.**
   ```sh
   git clone <your-repo> portfolio && cd portfolio/apps/tui
   cp .env.example .env        # fill SANITY_* values from apps/web/.env (same project)
   ```
2. **Generate the production host key on the VPS** (never copy your laptop's):
   ```sh
   mkdir -p .local && chmod 700 .local
   ssh-keygen -t ed25519 -N '' -f .local/ssh_host_ed25519_key
   chown -R 1000:1000 .local && chmod 600 .local/ssh_host_ed25519_key
   ssh-keygen -lf .local/ssh_host_ed25519_key.pub     # ← publish this fingerprint
   ```
   **Back this key up** somewhere safe. It _is_ your server identity; losing
   it means every visitor sees a host-key warning (and rightly so).
3. **Start loopback-only first.** Compose ships with
   `"127.0.0.1:23234:23234"` — reachable only from the VPS itself:
   ```sh
   docker compose -f deployment/docker-compose.yml up --build -d
   ssh -p 23234 localhost        # from the VPS: must show the TUI
   ```
4. **Open the firewall for the app port only:** `ufw allow 23234/tcp`
   (and your provider's cloud firewall panel, if any). Then test from home:
   `ssh -p 23234 <vps-ip>`.
5. **Nice-to-have: a memorable name.** Add a DNS `A` record
   `ssh.yourdomain.com → <vps-ip>` (**DNS-only, no proxy** — Cloudflare-style
   HTTP proxies cannot forward raw SSH). Visitors then run
   `ssh ssh.yourdomain.com`. Optionally publish the fingerprint on your web
   portfolio so paranoid visitors can verify it.
6. **Optional: put the TUI on port 22** so it's just `ssh tui.yourdomain.com`.
   ⚠️ **Only after** moving your admin SSH to another port/interface and
   verifying a _second_ admin connection works. Locking yourself out of a VPS
   is a rite of passage you may skip: in `sshd_config` set `Port 2222`, test,
   then change compose to `"22:23234"`. If in doubt, stay on 23234 forever —
   a port number in the command is a fine price for safety.
7. **Operate it:**
   ```sh
   docker compose -f deployment/docker-compose.yml ps
   docker compose -f deployment/docker-compose.yml logs -f --tail=100 portfolio-tui
   docker compose -f deployment/docker-compose.yml restart portfolio-tui   # after publishing in Sanity
   ```
   A restart drops live sessions (host key persists, identity intact).

**Updating / rollback:** `git pull` → `docker compose up --build -d`. Keep the
previous image (`docker images` shows `portfolio-tui:latest` replaced — tag
before updating: `docker tag portfolio-tui:latest portfolio-tui:previous`)
to roll back by re-tagging and restarting.

---

## Ch 16 — Production hardening checklist

Done in code/compose already: none-auth + no shell/exec/sftp/env · per-session
idle & max timeouts · max-session cap · non-root read-only container · log
rotation (`max-size 10m × 3`) · host key read-only mount.

Do before inviting the internet:

- [ ] Per-IP connection rate limiting (e.g. `fail2ban` on the SSH port, or a
      firewall `connlimit` rule) — `SSH_MAX_SESSIONS` caps totals, not abuse.
- [ ] Handshake timeout on the TCP listener so half-open connections can't pile up.
- [ ] External uptime check: a cron/monit job that really runs
      `ssh -p … localhost true`-style probe… note `true` is an _exec_ and will
      be rejected by design — probe with the smoke script or a TCP connect.
- [ ] Host-key backup + a restore rehearsal (restore = same fingerprint).
- [ ] Patch cadence: `docker compose pull` for base images + rebuild monthly;
      `pnpm update` for `ssh2`/`@sanity/client` deliberately, with tests.
- [ ] Confirm the Sanity dataset is public-read (it already is — the web app
      reads it unauthenticated) and contains nothing you wouldn't show in a terminal.
- [ ] Decide your abuse story: logs contain IPs/timestamps by default in
      Docker; note retention in your privacy mindset, keep rotation on.

---

## Ch 17 — Troubleshooting

| Symptom                                                                    | Cause & fix                                                                                                                                                                                                                                                                                  |
| -------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Failed to initialize OpenTUI render library: native FFI is not available` | Running under Node <26.4 (or Node 26 without `--experimental-ffi` for built output). Fix: `nvm use 26`, run via pnpm scripts (`pnpm tui:ssh` dev / `pnpm --filter tui start:ssh` built). The server now checks the version at startup and prints this clearly instead of failing on connect. |
| `Server is not exported by ssh2` at startup                                | CJS/ESM named-import issue — use default-import destructure (Ch 11.3).                                                                                                                                                                                                                       |
| `connection error: reject is not a function` + `Bad packet length`         | A request arrived with `wantReply=false`; you called an undefined `reject`. Use `reject?.()` (Ch 11.3).                                                                                                                                                                                      |
| Real clients connect then instantly close; test client works               | Same as above — OpenSSH sends `env` requests the ssh2 test client doesn't.                                                                                                                                                                                                                   |
| `exec request failed on channel 0` for `ssh host somecommand`              | **Working as designed.** Only interactive `shell` sessions are accepted.                                                                                                                                                                                                                     |
| "This portfolio needs a terminal…"                                         | Client connected without a PTY. From a real terminal `ssh -tt …` fixes it.                                                                                                                                                                                                                   |
| Visitors see "Example Project" placeholder                                 | `SANITY_PROJECT_ID` missing in the container env. Check `apps/tui/.env` → compose `env_file` → `docker compose config`.                                                                                                                                                                      |
| `Host key not found at …`                                                  | You started outside `apps/tui`, or the volume/key path differs. Set `SSH_HOST_KEY_PATH` absolutely (Docker sets `/var/lib/tui/…`).                                                                                                                                                           |
| `REMOTE HOST IDENTIFICATION HAS CHANGED!`                                  | Host key regenerated or restored wrongly. Verify fingerprint against your published one; only then `ssh-keygen -R '[host]:23234'` on the _client_.                                                                                                                                           |
| `Permission denied` reading key in Docker                                  | `.local` ownership ≠ uid 1000 or key mode ≠ 600. Ch 15 step 2.                                                                                                                                                                                                                               |
| Garbled layout / overlapping text                                          | Terminal smaller than 60×18 (now guarded), or you styled text before truncating (Ch 2 rule).                                                                                                                                                                                                 |
| Colors missing                                                             | Client `TERM` dumb/unknown; the TUI doesn't negotiate color depth. Fine — layout still works.                                                                                                                                                                                                |
| Works locally, `connection refused` on VPS                                 | Compose still loopback-bound, firewall, or the container died (`docker compose logs`). In that order.                                                                                                                                                                                        |
| Content stale after editing Sanity                                         | By design (load-once, Ch 5): `docker compose restart portfolio-tui`.                                                                                                                                                                                                                         |
| `pnpm install` shows ssh2 native build failure                             | Optional binding; pure-JS fallback engages. Ignore unless under heavy load.                                                                                                                                                                                                                  |

---

## Ch 18 — Roadmap: from portfolio to terminal.shop

terminal.shop is a _store_: accounts, cart, checkout over SSH. Steal its UX
ideas, not its scope:

1. **Refresh content on a timer** (re-run `loadContent()` hourly, swap the
   object sessions read) — removes the restart-after-publish step.
2. **OSC 52 link copying:** emit `\x1b]52;c;<base64>\a` on Enter over a
   project to copy its GitHub URL to the visitor's clipboard (works in most
   modern terminals; degrade silently where unsupported).
3. **A "Hire me" checkout parody:** a final screen mimicking the shop flow —
   pick a slot, `buy` → prints your calendar/mailto link. Memorable, on-brand.
4. **Search/filter (`/`)** on the projects screen using the same key parser.
5. **npx distribution:** `dist/cli.js` already has a shebang; publish the app
   to npm (`private` → real name, `files: ["dist"]`) so anyone can run
   `npx portfolio-tui` locally with zero SSH. Same UI, third transport.
6. **The Go question, revisited:** if concurrent sessions or Wish middleware
   ever matter, the removed Go scaffold is in git history — the content
   layer and UX contract carry over unchanged.

---

## Appendix A — File map

```
apps/tui/
├── package.json                  # deps (@opentui/*, react, @sanity/client), bin
├── tsconfig.json                 # bundler resolution + @opentui/react JSX
├── .env.example                  # every env var, documented (Ch 4)
├── src/
│   ├── config.ts                 # env → Config (addrs, timeouts, caps)
│   ├── cli.ts                    # local entry: createCliRenderer + mount   Ch 10
│   ├── content/
│   │   ├── types.ts              # PortfolioContent shapes
│   │   ├── sanity.ts             # live GROQ load + fallback           Ch 5
│   │   └── fallback.ts           # bundled sample content
│   ├── tui/
│   │   ├── model.ts              # state + update() (unchanged)        Ch 7
│   │   ├── key-event.ts          # OpenTUI KeyEvent → model Key        Ch 6/D
│   │   ├── key-event.test.ts     # adapter tests (node:test)            Ch 12
│   │   └── model.test.ts         # navigation + rows tests             Ch 12
│   ├── ui/
│   │   ├── App.tsx               # React/OpenTUI components (the View) Ch 8/D
│   │   ├── mount.tsx             # createRoot(renderer) helper
│   │   └── rows.ts               # content → row models + wrapText
│   └── ssh/
│       ├── server.ts             # @opentui/ssh createServer           Ch 11/D
│       └── main.ts               # startup, graceful shutdown
├── scripts/ssh-smoke.mjs         # ssh2-client end-to-end test         Ch 12
├── deployment/
│   ├── Dockerfile                # root-context build, pnpm deploy     Ch 14
│   ├── Dockerfile.dockerignore
│   └── docker-compose.yml        # hardened runtime, host-key volume   Ch 14–15
└── docs/GUIDE.md                 # ← this file
```

## Appendix B — Glossary

- **PTY** pseudo-terminal — the virtual terminal SSH allocates per connection.
- **MVU** Model–Update–View (Bubble Tea / Elm architecture): state, a pure
  transition function on events, and a pure render function.
- **GROQ** Sanity's query language (the queries in Ch 5).
- **`none` auth** — SSH authentication method where the client presents no
  credentials and the server accepts; identity comes from the host key only.
- **Host key / fingerprint** — the server's SSH identity key, and its short
  hash (`ssh-keygen -lf`). Visitors verify the fingerprint on first connect.

## Appendix C — Command cheat sheet

```sh
# develop
cd apps/tui && pnpm dev:local            # local TUI (tsx), no build
pnpm dev:ssh                             # SSH server via tsx
pnpm test                                # build + node --test (14 tests)
node scripts/ssh-smoke.mjs 23234         # SSH end-to-end check

# connect (the product!)
ssh -p 23234 localhost
ssh ssh.yourdomain.com                   # once DNS + port 22 (careful!) are set

# production
docker compose -f deployment/docker-compose.yml up --build -d
docker compose -f deployment/docker-compose.yml logs -f --tail=100
docker compose -f deployment/docker-compose.yml restart portfolio-tui   # after Sanity edits

# host key
ssh-keygen -lf .local/ssh_host_ed25519_key.pub
```

---

## Appendix D — OpenTUI migration map (what replaced what)

The hand-rolled engine (former Ch 6/8/9/11) was replaced piece-for-piece:

| Before (hand-rolled)                                   | Now (OpenTUI)                                                                                                                                                             | File                                    |
| ------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------- |
| `keys.ts` raw byte parser                              | OpenTUI parses `KeyEvent`s; `fromOpenTuiKey()` maps name/modifiers to the model's `Key`                                                                                   | `src/tui/key-event.ts`                  |
| `ansi.ts` + `render.ts` frame strings                  | Declarative JSX: `<box>`/`<text>` flex layout, `fg` styling, Yoga handles wrapping/resize; `rows.ts` builds row data                                                      | `src/ui/App.tsx`, `src/ui/rows.ts`      |
| `session.ts` stream loop + alt-screen mgmt             | `CliRenderer` owns terminal, alt-screen, diffing, resize; React state via `useReducer` + `useKeyboard`                                                                    | `src/ui/App.tsx`                        |
| ssh2 server (auth/pty/exec rejection/timeouts by hand) | `@opentui/ssh` `createServer({auth:"open", hostKey:{path}, idleTimeout, maxTimeout, limits})` + `logging()` middleware; per-session renderer handed to React `createRoot` | `src/ssh/server.ts`, `src/ui/mount.tsx` |
| Runtime                                                | **Node ≥26.4** + `--experimental-ffi` (all commands via pnpm)                                                                                                             | `package.json`, Dockerfile              |

Rules learned during the swap (all verified working):

- **One React root per SSH session**, unmount in `session.onClose()`;
  the SSH package owns/destroys the renderer.
- **Ignore `eventType === 'release'`** from Kitty-protocol terminals or
  navigation double-fires.
- **Docker runtime must match the native package `pnpm deploy` resolved**:
  it ships the _glibc_ OpenTUI native lib, so the runtime image is
  `node:26-bookworm-slim` (Debian + `libstdc++6`, `OPENTUI_LIBC=glibc`). An Alpine
  (musl) runtime fails at first session with
  `Failed to open library … ld-linux-x86-64.so.2`.
- Host key: `{ path }` loads an existing key or generates+persists one
  (POSIX `0700`/`0600`) — pre-generating on the VPS (Ch 15) still recommended
  so the read-only mount works.

---

_Related in this repo: Sanity content/queries in
[`apps/web`](../../web/src/lib/queries.ts) · next steps per Ch 18._
