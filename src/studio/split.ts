/**
 * Syllable edges, snapping and the Split command (tickets 02).
 * Positions are UTF-16 offsets into a Segment's text.
 */
import type { Segment } from './index'

export interface SplitCommand {
  readonly type: 'split'
  /** Index of the Segment (at the time the command is replayed). */
  readonly segment: number
  /** Already snapped to a Syllable edge strictly inside the Segment. */
  readonly offset: number
}

/** tsheg, then shad-type marks, ༄ and ༅. */
const TERMINATORS = new Set(['་', '།', '༎', '༏', '༐', '༑', '༔', '༄', '༅'])
const isSpace = (ch: string) => /\s/.test(ch)

/** All allowed split positions, ascending, always including 0 and text.length. */
export function syllableEdges(text: string): number[] {
  const edges = new Set<number>([0, text.length])
  let i = 0
  while (i < text.length) {
    if (isSpace(text[i])) {
      while (i < text.length && isSpace(text[i])) i++
      edges.add(i)
    } else if (TERMINATORS.has(text[i])) {
      while (i < text.length && TERMINATORS.has(text[i])) i++
      while (i < text.length && isSpace(text[i])) i++
      edges.add(i)
    } else {
      i++
    }
  }
  return [...edges].sort((a, b) => a - b)
}

/** Nearest edge to `position`; ties go to the later edge. */
export function snap(text: string, position: number): number {
  const edges = syllableEdges(text)
  let best = edges[0]
  for (const e of edges) {
    if (Math.abs(e - position) <= Math.abs(best - position)) best = e
  }
  return best
}

/** The Syllable edge before (-1) or after (+1) `position`; stays at the Segment's start or end. */
export function adjacentEdge(text: string, position: number, direction: -1 | 1): number {
  const edges = syllableEdges(text)
  return direction === 1
    ? (edges.find((e) => e > position) ?? text.length)
    : (edges.filter((e) => e < position).pop() ?? 0)
}

/** How many Syllables `text` has: runs of Tibetan letters, so marks, digits and spaces do not count. */
export function countSyllables(text: string): number {
  return text.match(/[\u0F00\u0F40-\u0F6C][\u0F00\u0F40-\u0F6C\p{M}]*/gu)?.length ?? 0
}

/** The snapped offset a Split would use, or null if it would do nothing. */
export function splitOffset(text: string, position: number): number | null {
  const offset = snap(text, position)
  if (offset <= 0 || offset >= text.length) return null
  if (/^\s*$/.test(text.slice(0, offset))) return null
  return offset
}

export function applySplit(segments: readonly Segment[], { segment, offset }: SplitCommand): readonly Segment[] {
  const target = segments[segment]
  // Line breaks just before the split point become the Boundary; spaces stay.
  const before = target.text.slice(0, offset).replace(/\s+$/, (ws) => ws.replace(/\n/g, ''))
  const first: Segment = { ...target, text: before }
  const second: Segment = { text: target.text.slice(offset) }
  return [...segments.slice(0, segment), first, second, ...segments.slice(segment + 1)]
}
