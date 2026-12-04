# Vite module runner: accept callbacks pile up across full reloads

A module that calls `import.meta.hot.accept()` in the SSR module runner gains one accept callback per runner full reload on Vite 8.4, and each callback keeps the module scope of the evaluation that registered it.

```sh
pnpm install
pnpm repro          # Vite 8.4.1
pnpm repro:8.3.8
```

`repro.mjs` imports `src/entry.js` through `server.environments.ssr.runner`, then edits `src/dep.js` 20 times. That edit has no HMR boundary, so the runner does a full reload and evaluates `src/mod.js` again. `src/mod.js` is never edited; it exports a 100,000-object array and calls `import.meta.hot.accept(() => {})`.

After each reload the script prints the accept callbacks held for `src/mod.js` in `runner.hmrClient.hotModulesMap` and `heapUsed` after two forced GCs.

| Vite | accept callbacks, cycle 0 → 20 | heap after GC, cycle 0 → 20 |
|---|---|---|
| 8.3.8 | 1 → 1 | 16.9 → 17.5 MB |
| 8.4.1 | 1 → 21 | 17.2 → 94.2 MB |

Measured with Node v26.10.0 on macOS (Apple silicon).
