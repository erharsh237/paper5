#!/usr/bin/env node
import { spawn, spawnSync } from 'node:child_process'
import { existsSync, readdirSync, rmSync } from 'node:fs'
import net from 'node:net'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const sprintOsRoot = path.resolve(__dirname, '..')
const paperclipRoot = process.env.PAPERCLIP_DIR
  ? path.resolve(process.env.PAPERCLIP_DIR)
  : path.resolve(sprintOsRoot, '..', 'paperclip')

const args = new Set(process.argv.slice(2))
const skipApp = args.has('--console-only') || args.has('--no-app')
const isWin = process.platform === 'win32'

function tryConnect(port, host) {
  return new Promise((resolve) => {
    const socket = net.connect({ port, host })
    const finish = (open) => {
      socket.removeAllListeners()
      socket.destroy()
      resolve(open)
    }
    socket.setTimeout(1000)
    socket.once('connect', () => finish(true))
    socket.once('timeout', () => finish(false))
    socket.once('error', () => finish(false))
  })
}

async function isPortListening(port) {
  const [v4, v6] = await Promise.all([
    tryConnect(port, '127.0.0.1'),
    tryConnect(port, '::1'),
  ])
  return v4 || v6
}

function findMinGitUsrBin() {
  if (!isWin) return null
  const localAppData = process.env.LOCALAPPDATA || ''
  const wingetPackages = path.join(localAppData, 'Microsoft', 'WinGet', 'Packages')
  if (!existsSync(wingetPackages)) return null
  try {
    for (const entry of readdirSync(wingetPackages)) {
      if (!entry.startsWith('Git.MinGit')) continue
      const candidate = path.join(wingetPackages, entry, 'usr', 'bin')
      if (existsSync(path.join(candidate, 'sh.exe'))) return candidate
    }
  } catch {
    // Ignore read failure and fall back to ambient PATH.
  }
  return null
}

function buildPaperclipEnv() {
  const env = { ...process.env }
  env.PAPERCLIP_UI_DEV_MIDDLEWARE ??= 'false'
  env.PAPERCLIP_ALLOWED_HOSTNAMES ??= 'papermate.paper5.co,localhost,127.0.0.1'
  env.PAPERCLIP_RUNNER_BINARY ??= path.join(
    paperclipRoot,
    'packages',
    'paperclip-runner',
    'dist',
    'bin',
    isWin ? 'paperclip-runnerd.exe' : 'paperclip-runnerd',
  )
  if (isWin) {
    const extraPath = []
    const nodeDir = path.dirname(process.execPath)
    if (nodeDir && existsSync(nodeDir)) extraPath.push(nodeDir)
    const npmGlobalBin = path.join(process.env.APPDATA || '', 'npm')
    if (existsSync(npmGlobalBin)) extraPath.push(npmGlobalBin)
    const localPnpmHome = path.join(process.env.LOCALAPPDATA || '', 'pnpm')
    if (existsSync(localPnpmHome)) extraPath.push(localPnpmHome)
    const agyBin = path.join(process.env.LOCALAPPDATA || '', 'agy', 'bin')
    if (existsSync(agyBin)) extraPath.push(agyBin)
    const minGitBin = findMinGitUsrBin()
    if (minGitBin) {
      extraPath.push(minGitBin)
      env.npm_config_script_shell ??= path.join(minGitBin, 'sh.exe')
    }
    const pathKeys = Object.keys(env).filter((k) => k.toLowerCase() === 'path')
    const existingPath = pathKeys.map((k) => env[k]).filter(Boolean).join(';')
    for (const k of pathKeys) delete env[k]
    env.PATH = [...extraPath, existingPath].filter(Boolean).join(';')
  }
  return env
}

function pipePrefixed(stream, prefix, target) {
  if (!stream) return
  let buffer = ''
  stream.on('data', (chunk) => {
    buffer += chunk.toString('utf8')
    while (buffer.includes('\n')) {
      const idx = buffer.indexOf('\n')
      const line = buffer.slice(0, idx)
      buffer = buffer.slice(idx + 1)
      target.write(`[${prefix}] ${line}\n`)
    }
  })
  stream.on('end', () => {
    if (buffer.trim()) target.write(`[${prefix}] ${buffer}\n`)
  })
}

const children = []
let stopping = false

function killTree(child) {
  if (!child?.pid || child.killed) return
  if (isWin) {
    spawnSync('taskkill', ['/PID', String(child.pid), '/T', '/F'], { stdio: 'ignore' })
  } else {
    try {
      child.kill('SIGTERM')
    } catch {
      // Ignore already exited child.
    }
  }
}

function shutdown(signal) {
  if (stopping) return
  stopping = true
  process.stdout.write(`\n[start-all] Received ${signal}; stopping launched services...\n`)
  for (const child of children) killTree(child)
  process.exit(0)
}

process.on('SIGINT', () => shutdown('SIGINT'))
process.on('SIGTERM', () => shutdown('SIGTERM'))

function cleanupStaleEmbeddedPostgres() {
  if (!isWin) return
  try {
    const out = spawnSync(
      'powershell.exe',
      [
        '-NoProfile',
        '-Command',
        "Get-CimInstance Win32_Process -Filter \"Name='postgres.exe'\" | Where-Object { $_.CommandLine -like '*embedded-postgres*' -or $_.CommandLine -like '*.paperclip*' } | Select-Object -ExpandProperty ProcessId",
      ],
      { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] },
    )
    const pids = String(out.stdout || '')
      .split(/\r?\n/)
      .map((s) => s.trim())
      .filter((s) => /^\d+$/.test(s))
    for (const pid of pids) {
      spawnSync('taskkill', ['/PID', pid, '/T', '/F'], { stdio: 'ignore' })
    }
    const lockFile = path.join(os.homedir(), '.paperclip', 'instances', 'default', 'db', 'postmaster.pid')
    if (existsSync(lockFile)) {
      try {
        rmSync(lockFile, { force: true })
      } catch {
        // Ignore if already removed.
      }
    }
    if (pids.length > 0) {
      console.log(`[papermate] cleaned up ${pids.length} orphaned embedded-postgres process(es)`)
    }
  } catch {
    // Non-fatal cleanup.
  }
}

async function ensureService({ name, port, cwd, commandLine, env, beforeStart }) {
  if (await isPortListening(port)) {
    console.log(`[${name}] already listening on http://localhost:${port}`)
    return null
  }
  if (beforeStart) await beforeStart()
  console.log(`[${name}] starting on http://localhost:${port}...`)
  const child = spawn(commandLine, {
    cwd,
    env,
    shell: true,
    stdio: ['ignore', 'pipe', 'pipe'],
  })
  pipePrefixed(child.stdout, name, process.stdout)
  pipePrefixed(child.stderr, name, process.stderr)
  child.on('exit', (code) => {
    if (!stopping) {
      console.log(`[${name}] exited with code ${code ?? 0}`)
    }
  })
  children.push(child)
  return child
}

console.log('Paper5 Unified Launcher')
console.log('-----------------------')
console.log('  Admin Console (+ PaperMate AI): http://localhost:5174')
if (!skipApp) console.log('  SprintOS Web App:               http://localhost:3000')
console.log('  PaperMate AI Engine:            http://localhost:3100')
console.log('')

if (!skipApp) {
  await ensureService({
    name: 'app',
    port: 3000,
    cwd: sprintOsRoot,
    commandLine: 'npm run dev',
    env: process.env,
  })
}

await ensureService({
  name: 'console',
  port: 5174,
  cwd: sprintOsRoot,
  commandLine: 'npm run console',
  env: process.env,
})

if (existsSync(paperclipRoot)) {
  await ensureService({
    name: 'papermate',
    port: 3100,
    cwd: paperclipRoot,
    commandLine: 'pnpm dev:once',
    env: buildPaperclipEnv(),
    beforeStart: cleanupStaleEmbeddedPostgres,
  })
} else {
  console.warn(`[papermate] directory not found at ${paperclipRoot}; set PAPERCLIP_DIR to start it.`)
}

if (children.length === 0) {
  console.log('[start-all] All services are already running.')
  process.exit(0)
}
