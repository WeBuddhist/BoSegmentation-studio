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
