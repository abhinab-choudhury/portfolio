/**
 * SSH smoke test: connect to a running server with the ssh2 *client*,
 * request a PTY, press "2" then "q", and assert the screen changed.
 * Usage: node scripts/ssh-smoke.mjs [port]   (server must already be running)
 */
import ssh2pkg from 'ssh2'

const { Client } = ssh2pkg
const port = Number(process.argv[2] ?? 23234)
const conn = new Client()
let output = ''

conn
  .on('ready', () => {
    conn.shell({ term: 'xterm-256color' }, (err, stream) => {
      if (err) throw err
      stream.on('data', (d) => { output += d.toString() })
      stream.on('close', () => {
        const okHome = /Abhinab/.test(output)
        const okOpenSource = /Open Source/.test(output)
        const okProjects = /Projects/.test(output)
        console.log(`home screen rendered: ${okHome}`)
        console.log(`open source screen after "2": ${okOpenSource}`)
        console.log(`projects reachable after "4": ${okProjects}`)
        if (okHome && okOpenSource && okProjects) {
          console.log('SSH SMOKE TEST PASSED')
          process.exit(0)
        }
        console.log('SSH SMOKE TEST FAILED')
        process.exit(1)
      })
      setTimeout(() => stream.write('2'), 300)
      setTimeout(() => stream.write('4'), 700)
      setTimeout(() => stream.write('q'), 1100)
    })
  })
  .on('error', (err) => { console.error('connect failed:', err.message); process.exit(1) })
  .connect({ host: '127.0.0.1', port, username: 'visitor' })

setTimeout(() => { console.error('timed out'); process.exit(1) }, 10_000)
