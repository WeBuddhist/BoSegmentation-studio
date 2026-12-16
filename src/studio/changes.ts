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
  const added = now.filter((b) => !was.includes(b))
  const removed = was.filter((b) => !now.includes(b))
  const total = current.reduce((n, s) => n + nonWhitespace(s.text), 0)
  const segments: number[] = []
  current.forEach((_, i) => {
    const start = i === 0 ? 0 : now[i - 1]
    const end = i === current.length - 1 ? total : now[i]
    const touched =
      (i > 0 && added.includes(start)) ||
      (i < current.length - 1 && added.includes(end)) ||
      removed.some((b) => b > start && b < end)
    if (touched) segments.push(i)
  })
  return { added, removed, segments }
}
