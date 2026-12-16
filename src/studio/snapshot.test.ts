import { describe, expect, it } from 'vitest'
import { loadDocument, restoreStudio, type Studio } from './index'
import { enc, PROSE_1, PROSE_2, VERSE } from './fixtures'

function load(text: string, name = 'doc.txt'): Studio {
  const r = loadDocument(enc(text), name)
  if (!r.ok) throw new Error('load failed')
  return r.studio
}
const roundTrip = (s: Studio): Studio => {
  const back = restoreStudio(JSON.parse(JSON.stringify(s.snapshot())))
  if (!back) throw new Error('restore failed')
  return back
}

describe('snapshot and restore', () => {
  it('restores a session that contains Note edits, with undo and redo', () => {
    const s = load(`${PROSE_1}\n\n${PROSE_2}`).setNote(0, 'check this').split(1, 8).undo().studio
    const r = roundTrip(s)
    expect(r.segments).toEqual(s.segments)
    expect(r.segments[0].note).toBe('check this')
    expect(r.canRedo).toBe(true)
  })

  it('restores the same Segments, Changes, name and format after JSON round trip', () => {
    const s = load(`${PROSE_1}\n\n${VERSE}\n\n${PROSE_2}`, 'a.md').split(0, 8).mergeAsNewLine(2)
    const r = roundTrip(s)
    expect(r.segments).toEqual(s.segments)
    expect(r.changes()).toEqual(s.changes())
    expect(r.fileName).toBe('a.md')
    expect(r.format).toBe('md')
  })

  it('keeps undo and redo working, including after undos', () => {
    let s = load(`${PROSE_1}\n\n${PROSE_2}`).split(0, 8).mergeInline(0)
    s = s.undo().studio
    const r = roundTrip(s)
    expect(r.canUndo).toBe(true)
    expect(r.canRedo).toBe(true)
    expect(r.redo().studio.segments).toEqual(s.redo().studio.segments)
    expect(r.undo().studio.segments).toEqual(s.undo().studio.segments)
    expect(r.undo().studio.undo().studio.segments).toEqual(load(`${PROSE_1}\n\n${PROSE_2}`).segments)
  })

  it('preserves Notes of the original Document', () => {
    const json = JSON.stringify([{ text: PROSE_1, note: 'check' }, { text: PROSE_2 }])
    const r = roundTrip(load(json, 'n.json').mergeAsNewLine(0))
    expect(r.segments[0].note).toBe('check')
  })

  it('returns null for missing or corrupt snapshots', () => {
    const good = JSON.parse(JSON.stringify(load(PROSE_1).snapshot()))
    for (const bad of [null, undefined, 5, 'x', {}, { ...good, commands: 'no' }, { ...good, original: { ...good.original, segments: [] } },
      { ...good, commands: [{ type: 'bogus' }] }, { ...good, commands: [{ type: 'merge', index: 9, mode: 'inline' }] }]) {
      expect(restoreStudio(bad)).toBeNull()
    }
  })
})

describe('restoring corrupt command logs', () => {
  const base = () => JSON.parse(JSON.stringify(load(`${PROSE_1}\n\n${PROSE_2}`).split(0, 8).snapshot()))
  const withCommands = (commands: unknown[], redo: unknown[] = []) => ({ ...base(), commands, redo })
  const edge = (load(`${PROSE_1}\n\n${PROSE_2}`).syllableEdges(0))[2]

  it.each([
    ['split with a non-integer segment', { type: 'split', segment: 0.5, offset: edge }],
    ['split with a segment out of range', { type: 'split', segment: 5, offset: edge }],
    ['split with a negative segment', { type: 'split', segment: -1, offset: edge }],
    ['split at offset 0', { type: 'split', segment: 0, offset: 0 }],
    ['split at the text length', { type: 'split', segment: 0, offset: PROSE_1.length }],
    ['split inside a syllable', { type: 'split', segment: 0, offset: edge + 1 }],
    ['split with a string offset', { type: 'split', segment: 0, offset: String(edge) }],
    ['merge with a non-integer index', { type: 'merge', index: 0.5, mode: 'inline' }],
    ['merge with an unknown mode', { type: 'merge', index: 0, mode: 'sideways' }],
    ['merge with a missing mode', { type: 'merge', index: 0 }],
    ['set-note with a non-integer segment', { type: 'set-note', segment: 'a', note: 'x' }],
    ['set-note with a segment out of range', { type: 'set-note', segment: 9, note: 'x' }],
    ['set-note with a non-string note', { type: 'set-note', segment: 0, note: 5 }],
    ['an unknown command', { type: 'explode' }],
  ])('returns null for %s', (_name, command) => {
    expect(restoreStudio(withCommands([command]))).toBeNull()
    expect(restoreStudio(withCommands([], [command]))).toBeNull()
  })

  it('still restores a valid log', () => {
    expect(restoreStudio(withCommands([{ type: 'split', segment: 0, offset: edge }]))).not.toBeNull()
  })
})
