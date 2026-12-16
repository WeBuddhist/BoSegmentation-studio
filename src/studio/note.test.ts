import { describe, expect, it } from 'vitest'
import { loadDocument, type Studio } from './index'
import { enc, PROSE_1, PROSE_2 } from './fixtures'

function load(text: string, name = 'doc.txt'): Studio {
  const r = loadDocument(enc(text), name)
  if (!r.ok) throw new Error('load failed')
  return r.studio
}
const two = () => load(`${PROSE_1}\n\n${PROSE_2}`)

describe('Set Note', () => {
  it('sets a Note on a Segment', () => {
    const s = two().setNote(1, 'check spelling')
    expect(s.segments[1].note).toBe('check spelling')
    expect(s.segments[0].note).toBeUndefined()
  })

  it('works for .md Documents', () => {
    expect(load(`${PROSE_1}`, 'a.md').setNote(0, 'x').segments[0].note).toBe('x')
  })

  it('changes an existing Note', () => {
    expect(two().setNote(0, 'a').setNote(0, 'b').segments[0].note).toBe('b')
  })

  it('keeps multi-line text exactly', () => {
    expect(two().setNote(0, 'a\n b\n').segments[0].note).toBe('a\n b\n')
  })

  it('removes the Note when given an empty string', () => {
    const s = two().setNote(0, 'a').setNote(0, '')
    expect(s.segments[0]).toEqual({ text: PROSE_1 })
    expect('note' in s.segments[0]).toBe(false)
  })

  it('does nothing when the value is unchanged', () => {
    const s = two().setNote(0, 'a')
    expect(s.setNote(0, 'a')).toBe(s)
    expect(two().setNote(0, '')).toEqual(two())
    const t = two()
    expect(t.setNote(0, '')).toBe(t)
    expect(t.setNote(5, 'x')).toBe(t)
    expect(t.setNote(-1, 'x')).toBe(t)
  })

  it('is cleared back to no history when nothing changed', () => {
    const t = two()
    expect(t.setNote(0, '').state.commands).toHaveLength(0)
  })
})

describe('Note undo and redo', () => {
  it('undoes and redoes exactly, pointing at the Segment', () => {
    const s = two().setNote(1, 'a').setNote(1, 'b')
    const u1 = s.undo()
    expect(u1.studio.segments[1].note).toBe('a')
    expect(u1.at).toBe(1)
    const u2 = u1.studio.undo()
    expect(u2.studio.segments[1]).toEqual({ text: PROSE_2 })
    expect('note' in u2.studio.segments[1]).toBe(false)
    const r = u2.studio.redo().studio.redo()
    expect(r.studio.segments[1].note).toBe('b')
  })

  it('undoes a cleared Note back to the previous text', () => {
    const s = two().setNote(0, 'keep me').setNote(0, '')
    expect(s.undo().studio.segments[0].note).toBe('keep me')
  })

  it('a new Note edit clears redo', () => {
    const s = two().setNote(0, 'a').undo().studio.setNote(0, 'c')
    expect(s.canRedo).toBe(false)
  })
})

describe('Notes and Export', () => {
  it('a cleared Note has no note field in json', () => {
    const s = load('[{"text":"abc"}]', 'a.json').setNote(0, 'n').setNote(0, '')
    expect(JSON.parse(s.export('json').text)).toEqual([{ text: 'abc' }])
  })

  it('a set Note is exported to json and counted as omitted in txt', () => {
    const s = two().setNote(0, 'n')
    expect(JSON.parse(s.export('json').text)[0].note).toBe('n')
    expect(s.export('txt').notesOmitted).toBe(1)
    expect(s.setNote(0, '').export('txt').notesOmitted).toBe(0)
  })
})

describe('Notes and Changes', () => {
  it('Note edits do not change Changes', () => {
    const base = two()
    const s = base.setNote(0, 'a').setNote(1, 'b')
    expect(s.changes()).toEqual(base.changes())
    expect(s.changes().segments).toEqual([])
  })

  it('a Note does not hide a real change', () => {
    const s = two().setNote(0, 'a').mergeInline(0)
    expect(s.changes().removed).toHaveLength(1)
  })
})
