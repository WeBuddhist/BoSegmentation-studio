/** JSON Documents: a list of { text, note? } entries (ticket 08). */
import type { Segment } from './index'

export type JsonParse = { ok: true; segments: Segment[] } | { ok: false; kind: 'invalid-json' | 'empty'; detail: string }

const bad = (detail: string): JsonParse => ({ ok: false, kind: 'invalid-json', detail })
const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)

/** Parse and validate; the first entry at fault is named (1-based). */
export function parseJsonSegments(raw: string): JsonParse {
  let data: unknown
  try {
    data = JSON.parse(raw)
  } catch {
    return bad('it is not valid JSON')
  }
  if (!Array.isArray(data)) return bad('it must be a list of { "text", "note" } entries')
  if (data.length === 0) return { ok: false, kind: 'empty', detail: '' }
  const segments: Segment[] = []
  for (let i = 0; i < data.length; i++) {
    const e: unknown = data[i]
    const at = `entry ${i + 1}`
    if (!isObject(e)) return bad(`${at} is not an object`)
    for (const key of Object.keys(e)) {
      if (key !== 'text' && key !== 'note') return bad(`${at} has an unsupported field "${key}"`)
    }
    if (typeof e.text !== 'string') return bad(`${at} needs a string "text"`)
    if (/^\s*$/.test(e.text)) return bad(`${at} needs a "text" that is not empty or only whitespace`)
    if ('note' in e && typeof e.note !== 'string') return bad(`${at} has a "note" that is not a string`)
    segments.push(e.note ? { text: e.text, note: e.note as string } : { text: e.text })
  }
  return { ok: true, segments }
}

export function serializeJsonSegments(segments: readonly Segment[]): string {
  const entries = segments.map((s) => (s.note ? { text: s.text, note: s.note } : { text: s.text }))
  return JSON.stringify(entries, null, 2) + '\n'
}
