import { describe, expect, it } from 'vitest'
import { loadDocument, Studio, type Segment } from './index'
import { enc, PROSE_1, PROSE_2, VERSE, VERSE_LINE_1, VERSE_LINE_2 } from './fixtures'

function load(text: string): Studio {
  const r = loadDocument(enc(text), 'doc.txt')
  if (!r.ok) throw new Error('load failed')
  return r.studio
}
function withSegments(segments: Segment[]): Studio {
  return new Studio({ original: { fileName: 'd.txt', format: 'txt', segments }, commands: [], redo: [] })
}
const texts = (s: Studio) => s.segments.map((x) => x.text)

describe('Merge inline', () => {
  it('joins two Segments directly with nothing added', () => {
    const s = load(`${PROSE_1}\n\n${PROSE_2}\n\n${VERSE}`).mergeInline(0)
    expect(texts(s)).toEqual([PROSE_1 + PROSE_2, VERSE])
  })

  it('keeps the spaces that end the first Segment', () => {
    const s = load(`${PROSE_1}  \n\n${PROSE_2}`).mergeInline(0)
    expect(texts(s)).toEqual([`${PROSE_1}  ${PROSE_2}`])
  })

  it('joins verse Segments without touching their Lines', () => {
    const s = load(`${VERSE}\n\n${VERSE}`).mergeInline(0)
    expect(texts(s)).toEqual([`${VERSE}${VERSE_LINE_1}\n${VERSE_LINE_2}`])
  })
})

describe('Merge as new Line', () => {
  it('joins with one line break so the second Segment becomes a new Line', () => {
    const s = load(`${VERSE_LINE_1}\n\n${VERSE_LINE_2}`).mergeAsNewLine(0)
    expect(texts(s)).toEqual([VERSE])
  })

  it('works on verse Segments and a middle Boundary', () => {
    const s = load(`${PROSE_1}\n\n${VERSE}\n\n${PROSE_2}`).mergeAsNewLine(1)
    expect(texts(s)).toEqual([PROSE_1, `${VERSE}\n${PROSE_2}`])
  })

  it('exports the merged Segment as one block', () => {
    const s = load(`${VERSE_LINE_1}\n\n${VERSE_LINE_2}`).mergeAsNewLine(0)
    expect(s.export().text).toBe(`${VERSE}\n`)
  })
})

describe('Merges that do nothing', () => {
  it('return the same Studio and add no command', () => {
    const s = load(`${PROSE_1}\n\n${PROSE_2}`)
    for (const i of [-1, 1, 2, 0.5, NaN]) {
      for (const merged of [s.mergeInline(i), s.mergeAsNewLine(i)]) {
        expect(merged).toBe(s)
        expect(merged.state.commands).toHaveLength(0)
      }
    }
  })

  it('does nothing on a single Segment', () => {
    const s = load(PROSE_1)
    expect(s.mergeInline(0)).toBe(s)
  })

  it('records a command only for a real Merge', () => {
    const s = load(`${PROSE_1}\n\n${PROSE_2}`).mergeInline(0)
    expect(s.state.commands).toHaveLength(1)
    expect(s.state.redo).toHaveLength(0)
  })
})

describe('Notes on Merge', () => {
  it('keeps the only Note', () => {
    expect(withSegments([{ text: 'a', note: 'n' }, { text: 'b' }]).mergeInline(0).segments).toEqual([{ text: 'ab', note: 'n' }])
    expect(withSegments([{ text: 'a' }, { text: 'b', note: 'm' }]).mergeAsNewLine(0).segments).toEqual([{ text: 'a\nb', note: 'm' }])
  })

  it('joins two Notes in order with one line break', () => {
    const s = withSegments([{ text: 'a', note: 'n1' }, { text: 'b', note: 'n2' }]).mergeInline(0)
    expect(s.segments).toEqual([{ text: 'ab', note: 'n1\nn2' }])
  })

  it('leaves no note field when neither Segment has one', () => {
    expect('note' in withSegments([{ text: 'a' }, { text: 'b' }]).mergeInline(0).segments[0]).toBe(false)
  })
})
