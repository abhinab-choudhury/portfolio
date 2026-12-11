export function assertSupportedRuntime(component: string): void {
  const [major = 0, minor = 0, patch = 0] = process.version
    .replace(/^v/, "")
    .split(".")
    .map(Number);
  const supported =
    major > 26 || (major === 26 && (minor > 4 || (minor === 4 && patch >= 0)));
  if (!supported) {
    console.error(
      `[tui] ${component} requires Node.js >= 26.4 (OpenTUI native FFI), current: ${process.version}`,
    );
    console.error(
      "[tui] Fix: nvm use 26   (see apps/tui/.nvmrc), then re-run via pnpm.",
    );
    process.exit(2);
  }
}
