// Usage: node --expose-gc repro.mjs <vite-841|vite-838> [cycles]
//
// Edits `src/dep.js` N times. Each edit has no HMR boundary, so the SSR
// module runner does a full reload and evaluates `src/mod.js` again. After
// each reload it prints how many accept callbacks the runner's HMR client
// holds for `src/mod.js`, and the heap after GC.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { setTimeout as sleep } from 'node:timers/promises'

const alias = process.argv[2] ?? 'vite-841'
const cycles = Number(process.argv[3] ?? 20)
const { createServer, version } = await import(alias)

const root = path.dirname(fileURLToPath(import.meta.url))
const dep = path.join(root, 'src/dep.js')
fs.writeFileSync(dep, 'export const value = 0\n')

const server = await createServer({
  root,
  configFile: false,
  logLevel: 'silent',
  appType: 'custom',
  server: { middlewareMode: true },
})
const runner = server.environments.ssr.runner

const value = async () => (await runner.import('/src/entry.js')).value
const heapMb = () => {
  globalThis.gc()
  globalThis.gc()
  return (process.memoryUsage().heapUsed / 1024 / 1024).toFixed(1)
}
const callbacks = () => {
  const entry = [...runner.hmrClient.hotModulesMap].find(([id]) =>
    id.endsWith('/src/mod.js'),
  )
  return entry ? entry[1].callbacks.length : 0
}
const row = (cycle) =>
  console.log(
    `${String(cycle).padStart(5)}  ${String(globalThis.__modEvaluations).padStart(11)}  ${String(callbacks()).padStart(16)}  ${heapMb().padStart(7)}`,
  )

console.log(`vite ${version}, node ${process.version}`)
console.log('cycle  evaluations  accept callbacks  heap MB')
await value()
// let the file watcher start before the first edit
await sleep(500)
row(0)

try {
  for (let cycle = 1; cycle <= cycles; cycle++) {
    fs.writeFileSync(dep, `export const value = ${cycle}\n`)
    const deadline = Date.now() + 10_000
    while ((await value()) !== cycle) {
      if (Date.now() > deadline) {
        throw new Error(`the full reload of cycle ${cycle} did not happen`)
      }
      await sleep(20)
    }
    row(cycle)
  }
} finally {
  fs.writeFileSync(dep, 'export const value = 0\n')
  await server.close()
}
