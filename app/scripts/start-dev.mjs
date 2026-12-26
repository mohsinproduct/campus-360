import os from 'node:os'
import path from 'node:path'
import { spawn } from 'node:child_process'

const addresses = Object.values(os.networkInterfaces())
  .flatMap((entries) => entries ?? [])
  .filter((entry) => entry.family === 'IPv4' && !entry.internal)
  .map((entry) => entry.address)

const hostAddress =
  addresses.find((address) => address.startsWith('192.168.')) ??
  addresses.find((address) => /^10\.|^172\.(1[6-9]|2\d|3[01])\./.test(address)) ??
  addresses[0]

const viewerUrl =
  process.env.EXPO_PUBLIC_VIEWER_URL ??
  (hostAddress ? `http://${hostAddress}:5173` : 'http://127.0.0.1:5173')

console.log(`360 viewer URL: ${viewerUrl}`)

const expoCommand = path.join(
  process.cwd(),
  'node_modules',
  '.bin',
  process.platform === 'win32' ? 'expo.cmd' : 'expo',
)

const expo = spawn(expoCommand, ['start', ...process.argv.slice(2)], {
  env: { ...process.env, EXPO_PUBLIC_VIEWER_URL: viewerUrl },
  shell: process.platform === 'win32',
  stdio: 'inherit',
})

expo.on('exit', (code, signal) => {
  if (signal) process.kill(process.pid, signal)
  else process.exit(code ?? 1)
})
