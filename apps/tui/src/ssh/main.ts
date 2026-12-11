#!/usr/bin/env -S node --experimental-ffi
import { loadConfig } from "../config";
import { loadContent } from "../content/sanity";
import { assertSupportedRuntime } from "../runtime-check";
import { startSshServer } from "./server";

async function main(): Promise<void> {
  assertSupportedRuntime("SSH server");
  const config = loadConfig();
  const content = await loadContent();
  const server = await startSshServer(config, content);

  let shuttingDown = false;
  const shutdown = async () => {
    if (shuttingDown) return;
    shuttingDown = true;
    console.log("[tui] shutting down…");
    await server.close();
    process.exit(0);
  };
  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
