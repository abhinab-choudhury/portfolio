export interface Config {
  listenAddr: string;
  host: string;
  port: number;
  hostKeyPath: string;
  idleTimeoutMs: number;
  maxTimeoutMs: number;
  maxSessions: number;
}

function num(env: NodeJS.ProcessEnv, name: string, fallback: number): number {
  const v = Number(env[name]);
  return Number.isFinite(v) && v > 0 ? v : fallback;
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): Config {
  const listenAddr = env.SSH_LISTEN_ADDR ?? "127.0.0.1:23234";
  const sep = listenAddr.lastIndexOf(":");
  const host = sep > 0 ? listenAddr.slice(0, sep) : "127.0.0.1";
  const port = sep > 0 ? Number(listenAddr.slice(sep + 1)) || 23234 : 23234;
  return {
    listenAddr,
    host,
    port,
    hostKeyPath: env.SSH_HOST_KEY_PATH ?? ".local/ssh_host_ed25519_key",
    idleTimeoutMs: num(env, "SSH_IDLE_TIMEOUT_MS", 10 * 60_000),
    maxTimeoutMs: num(env, "SSH_MAX_TIMEOUT_MS", 30 * 60_000),
    maxSessions: num(env, "SSH_MAX_SESSIONS", 50),
  };
}
