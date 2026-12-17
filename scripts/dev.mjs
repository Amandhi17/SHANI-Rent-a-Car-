// `npm run dev` starts BOTH parts of the project in one terminal:
//   • the API server (server/, port 5000) — restarts by itself when server files change
//   • the website (Vite, port 5173)
// Press Ctrl+C once to stop both.
import { spawn } from 'node:child_process'
import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const serverDir = path.join(root, 'server')
const vite = path.join(root, 'node_modules', 'vite', 'bin', 'vite.js')

if (!existsSync(path.join(serverDir, 'node_modules'))) {
  console.error('\n  The server packages are not installed yet. Run this once, then try again:\n    cd server && npm install && cd ..\n')
  process.exit(1)
}

const children = [
  spawn(process.execPath, ['--watch', 'src/index.js'], { cwd: serverDir, stdio: 'inherit' }),
  spawn(process.execPath, [vite, ...process.argv.slice(2)], { cwd: root, stdio: 'inherit' }),
]

let stopping = false
function stopAll(code = 0) {
  if (stopping) return
  stopping = true
  for (const c of children) if (c.exitCode === null) c.kill()
  setTimeout(() => process.exit(code), 300)
}

for (const c of children) c.on('exit', (code) => stopAll(code ?? 0))
process.on('SIGINT', () => stopAll(0))
process.on('SIGTERM', () => stopAll(0))
