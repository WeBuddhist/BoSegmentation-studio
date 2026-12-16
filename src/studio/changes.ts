import type { Segment } from './index'

/** Added and removed Boundaries, and the (current) Segments they touch. */
export interface Changes {
  /** Boundaries in the current Segmentation but not the original, as non-whitespace counts. */
  readonly added: readonly number[]
  /** Boundaries in the original Segmentation but not the current one. */
  readonly removed: readonly number[]
  /** Indexes of current Segments that are changed, ascending. */
  readonly segments: readonly number[]
}

const nonWhitespace = (text: string) => text.replace(/\s/g, '').length

/** Each Boundary is identified by how many non-whitespace characters come before it. */
function boundaries(segments: readonly Segment[]): number[] {
  const out: number[] = []
  let count = 0
  for (let i = 0; i < segments.length - 1; i++) {
    count += nonWhitespace(segments[i].text)
    out.push(count)
  }
  return out
}

export function computeChanges(original: readonly Segment[], current: readonly Segment[]): Changes {
  const was = boundaries(original)
  const now = boundaries(current)
  const wasSet = new Set(was)
  const nowSet = new Set(now)
  const added = now.filter((b) => !wasSet.has(b))
  const removed = was.filter((b) => !nowSet.has(b))
  const addedSet = new Set(added)
  // `removed` is ascending: is there one strictly between start and end?
  const removedBetween = (start: number, end: number) => {
    let lo = 0
    let hi = removed.length
    while (lo < hi) {
      const mid = (lo + hi) >> 1
      if (removed[mid] > start) hi = mid
      else lo = mid + 1
    }
    return lo < removed.length && removed[lo] < end
  }
  const total = current.reduce((n, s) => n + nonWhitespace(s.text), 0)
  const segments: number[] = []
  current.forEach((_, i) => {
    const start = i === 0 ? 0 : now[i - 1]
    const end = i === current.length - 1 ? total : now[i]
    const touched =
      (i > 0 && addedSet.has(start)) || (i < current.length - 1 && addedSet.has(end)) || removedBetween(start, end)
    if (touched) segments.push(i)
  })
  return { added, removed, segments }
}
