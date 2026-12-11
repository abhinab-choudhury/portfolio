#!/usr/bin/env -S node --experimental-ffi
import { createCliRenderer } from "@opentui/core";
import { loadContent } from "./content/sanity";
import { assertSupportedRuntime } from "./runtime-check";
import { mountApp } from "./ui/mount";

async function main(): Promise<void> {
  assertSupportedRuntime("portfolio-tui");
  const content = await loadContent();
  const renderer = await createCliRenderer({ exitOnCtrlC: false });

  const shutdown = () => renderer.destroy();
  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);

  mountApp(renderer, content, shutdown);
  await new Promise<void>((resolve) => renderer.once("destroy", resolve));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
