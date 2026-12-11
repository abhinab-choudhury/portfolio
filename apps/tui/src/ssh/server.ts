import { createServer, logging } from "@opentui/ssh";
import type { Config } from "../config";
import type { PortfolioContent } from "../content/types";
import { mountApp } from "../ui/mount";

export async function startSshServer(
  config: Config,
  content: PortfolioContent,
) {
  const server = createServer({
    hostKey: { path: config.hostKeyPath },
    auth: "open",
    idleTimeout: config.idleTimeoutMs,
    maxTimeout: config.maxTimeoutMs,
    limits: {
      session: {
        perConnection: 1,
        global: config.maxSessions,
      },
    },
    startupBanner: false,
  })
    .use(logging())
    .serve((session) => {
      const root = mountApp(session.renderer, content, () => session.end());
      session.onClose(() => root.unmount());
    });

  const info = await server.listen(config.port, config.host);
  console.log(`[tui] SSH portfolio listening on ${info.host}:${info.port}`);
  console.log(`[tui] Host-key fingerprints: ${info.fingerprints.join(", ")}`);
  console.log(`[tui] Try: ssh -p ${info.port} localhost`);
  return server;
}
