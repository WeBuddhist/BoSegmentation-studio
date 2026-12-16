import { describe, expect, it } from 'vitest'
import { loadDocument, type Studio } from './index'
import { enc, PROSE_1, PROSE_2, VERSE } from './fixtures'

function load(text: string): Studio {
  const r = loadDocument(enc(text), 'doc.txt')
  if (!r.ok) throw new Error('load failed')
  return r.studio
}
const texts = (s: Studio) => s.segments.map((x) => x.text)

describe('undo and redo of a Split', () => {
  const doc = `${PROSE_1}\n\n${PROSE_2}`
  const split = (s: Studio) => s.split(0, 'བཀྲ་ཤིས་'.length)

  it('undo gives back exactly the Segments before, whitespace included', () => {
    const before = load(doc)
    const after = split(before)
    expect(texts(after)).not.toEqual(texts(before))
    const { studio, at } = after.undo()
    expect(studio.segments).toEqual(before.segments)
    expect(at).toBe(0)
  })

  it('redo reapplies the Split and reports the new second Segment', () => {
    const after = split(load(doc))
    const { studio, at } = after.undo().studio.redo()
    expect(studio.segments).toEqual(after.segments)
    expect(at).toBe(1)
  })
})

describe('undo and redo of a Merge', () => {
  it.each(['mergeInline', 'mergeAsNewLine'] as const)('%s is exactly reversible', (m) => {
    const before = load(`${PROSE_1}  \n\n${VERSE}\n\n${PROSE_2}`)
    const after = before[m](1)
    const undone = after.undo()
    expect(undone.studio.segments).toEqual(before.segments)
    expect(undone.at).toBe(1)
    const redone = undone.studio.redo()
    expect(redone.studio.segments).toEqual(after.segments)
    expect(redone.at).toBe(1)
  })
})

describe('availability', () => {
  it('can undo / can redo follow the history', () => {
    const s0 = load(`${PROSE_1}\n\n${PROSE_2}`)
    expect([s0.canUndo, s0.canRedo]).toEqual([false, false])
    const s1 = s0.mergeInline(0)
    expect([s1.canUndo, s1.canRedo]).toEqual([true, false])
    const s2 = s1.undo().studio
    expect([s2.canUndo, s2.canRedo]).toEqual([false, true])
  })

  it('undo and redo with nothing to do return the same Studio and no location', () => {
    const s = load(`${PROSE_1}\n\n${PROSE_2}`)
    expect(s.undo()).toEqual({ studio: s, at: null })
    expect(s.redo()).toEqual({ studio: s, at: null })
  })

  it('undo steps back one command at a time, redo forward again', () => {
    const s3 = load(`${PROSE_1}\n\n${PROSE_2}\n\n${VERSE}`).mergeInline(0).mergeInline(0)
    expect(s3.segments.length).toBe(1)
    const u1 = s3.undo().studio
    expect(u1.segments.length).toBe(2)
    expect(u1.undo().studio.segments.length).toBe(3)
    expect(u1.redo().studio.segments).toEqual(s3.segments)
  })
})

describe('a new edit after undo', () => {
  it('clears redo', () => {
    const undone = load(`${PROSE_1}\n\n${PROSE_2}\n\n${VERSE}`).mergeInline(0).undo().studio
    expect(undone.canRedo).toBe(true)
    const edited = undone.mergeAsNewLine(1)
    expect(edited.canRedo).toBe(false)
    expect(edited.redo().studio).toBe(edited)
  })

  it('a no-op edit leaves redo available', () => {
    const undone = load(`${PROSE_1}\n\n${PROSE_2}`).mergeInline(0).undo().studio
    expect(undone.mergeInline(5).canRedo).toBe(true)
  })
})

describe('property: random Split, Merge, undo and redo sequences', () => {
  const strip = (s: string) => s.replace(/\s/g, '')
  const SOURCE = `${PROSE_1}\n\n${VERSE}\n\n${PROSE_2}\n\n${PROSE_1}  \n\n${PROSE_2}`

  function rng(seed: number) {
    return () => {
      seed = (seed * 1664525 + 1013904223) >>> 0
      return seed / 2 ** 32
    }
  }

  it('keeps the non-whitespace characters of the Export, and undo-all restores the upload', () => {
    const original = load(SOURCE)
    const expected = strip(original.export().text)
    for (let seed = 1; seed <= 200; seed++) {
      const rand = rng(seed)
      let s = original
      for (let step = 0; step < 40; step++) {
        const n = s.segments.length
        const r = rand()
        if (r < 0.3) {
          const i = Math.floor(rand() * n)
          s = s.split(i, Math.floor(rand() * (s.segments[i].text.length + 1)))
        } else if (r < 0.5) s = s.mergeInline(Math.floor(rand() * n))
        else if (r < 0.7) s = s.mergeAsNewLine(Math.floor(rand() * n))
        else if (r < 0.88) s = s.undo().studio
        else s = s.redo().studio
        expect(strip(s.export().text)).toBe(expected)
      }
      while (s.canUndo) s = s.undo().studio
      expect(s.segments).toEqual(original.segments)
    }
  })
})
