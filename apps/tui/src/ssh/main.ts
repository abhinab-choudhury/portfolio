#!/usr/bin/env -S node --experimental-ffi
import { loadConfig } from '../config.js'
import { loadContent } from '../content/sanity.js'
import { startSshServer } from './server.js'

async function main(): Promise<void> {
  const config = loadConfig()
  const content = await loadContent()
  const server = await startSshServer(config, content)

  let shuttingDown = false
  const shutdown = async () => {
    if (shuttingDown) return
    shuttingDown = true
    console.log('[tui] shutting down…')
    await server.close()
    process.exit(0)
  }
  process.on('SIGINT', shutdown)
  process.on('SIGTERM', shutdown)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
