// A self-accepting module that is never edited. Each evaluation allocates a
// payload its module scope holds.
globalThis.__modEvaluations = (globalThis.__modEvaluations ?? 0) + 1

export const payload = Array.from({ length: 100_000 }, (_, i) => ({ i }))

if (import.meta.hot) {
  import.meta.hot.accept(() => {})
}
