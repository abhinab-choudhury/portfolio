# Build context is the REPO ROOT (pnpm workspace), not this folder:
#   docker build -f apps/tui/deployment/Dockerfile -t portfolio-tui .
# OpenTUI on Node needs >=26.4 + --experimental-ffi: build with tsc, run
# with Node 26 (glibc image, matching the native package `pnpm deploy` resolves).
FROM node:22-alpine AS build
WORKDIR /repo
RUN corepack enable
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/tui/package.json apps/tui/package.json
COPY packages/typescript-config packages/typescript-config
RUN pnpm install --filter tui --frozen-lockfile
COPY apps/tui/package.json apps/tui/tsconfig.json apps/tui/
COPY apps/tui/src apps/tui/src
RUN pnpm --filter tui build \
 && pnpm --filter tui deploy --prod /out/tui

FROM node:26-bookworm-slim AS runtime
WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends libstdc++6 \
 && rm -rf /var/lib/apt/lists/*
ENV NODE_ENV=production OPENTUI_LIBC=glibc
COPY --from=build /out/tui ./
# `node` is the unprivileged user baked into the official image (uid 1000).
USER 1000:1000
EXPOSE 23234
# Host key is mounted at runtime (generate it on the VPS first, see GUIDE Ch 15).
ENV SSH_HOST_KEY_PATH=/var/lib/tui/ssh_host_ed25519_key
HEALTHCHECK --interval=30s --timeout=5s --retries=3 \
  CMD node -e "require('net').connect(23234,'127.0.0.1').on('connect',()=>process.exit(0)).on('error',()=>process.exit(1))"
ENTRYPOINT ["node", "--experimental-ffi", "dist/ssh/main.js"]
