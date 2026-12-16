import type { Segment } from './index'

export type MergeMode = 'inline' | 'newline'

export interface MergeCommand {
  readonly type: 'merge'
  /** Index of the Segment the Boundary follows. */
  readonly index: number
  readonly mode: MergeMode
}

/** True when a Boundary follows Segment `index` and a Segment follows it. */
export function mergeExists(segments: readonly Segment[], index: number): boolean {
  return Number.isInteger(index) && index >= 0 && index < segments.length - 1
}

function joinNotes(a?: string, b?: string): string | undefined {
  if (a && b) return `${a}\n${b}`
  return a || b || undefined
}

export function applyMerge(segments: readonly Segment[], { index, mode }: MergeCommand): readonly Segment[] {
  if (!mergeExists(segments, index)) return segments
  const [a, b] = [segments[index], segments[index + 1]]
  const note = joinNotes(a.note, b.note)
  const merged: Segment = { text: a.text + (mode === 'newline' ? '\n' : '') + b.text, ...(note ? { note } : {}) }
  return [...segments.slice(0, index), merged, ...segments.slice(index + 2)]
}
