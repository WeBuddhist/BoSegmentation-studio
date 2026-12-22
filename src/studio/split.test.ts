import { describe, expect, it } from 'vitest'
import { loadDocument, type Studio } from './index'
import { enc, PROSE_1, PROSE_2, VERSE, VERSE_LINE_1, VERSE_LINE_2 } from './fixtures'

function load(text: string): Studio {
  const r = loadDocument(enc(text), 'doc.txt')
  if (!r.ok) throw new Error('load failed')
  return r.studio
}
const texts = (s: Studio) => s.segments.map((x) => x.text)

describe('Syllable edges', () => {
  it('lie after each tsheg, plus the start and end of the Segment', () => {
    const s = load('ཀ་ཁ་ག་')
    expect(s.syllableEdges(0)).toEqual([0, 2, 4, 6])
  })

  it('treat a run of shad-type marks as one edge after the last mark', () => {
    const s = load('ཀ་།།༎ཁ་')
    expect(s.syllableEdges(0)).toEqual([0, 5, 7])
  })

  it('are after ༄ and ༅', () => {
    const s = load('༄༅ཀ་')
    expect(s.syllableEdges(0)).toEqual([0, 2, 4])
  })

  it('move to the end of any spaces that follow, never inside the run', () => {
    const s = load('ཀ།   ཁ་')
    expect(s.syllableEdges(0)).toEqual([0, 5, 7])
  })

  it('in non-Tibetan text are only after runs of whitespace', () => {
    const s = load('ab cd  ef')
    expect(s.syllableEdges(0)).toEqual([0, 3, 7, 9])
  })

  it('include the end of a line break that follows a mark', () => {
    const s = load(VERSE)
    expect(s.syllableEdges(0)).toContain(VERSE_LINE_1.length + 1)
    expect(s.syllableEdges(0)).not.toContain(VERSE_LINE_1.length)
  })
})

describe('snapping', () => {
  it('moves a position to the nearest edge', () => {
    const s = load('ཀ་ཁ་ག་') // edges 0 2 4 6
    expect(s.snap(0, 1)).toBe(2) // tie between 0 and 2 goes later
    expect(s.snap(0, 3)).toBe(4)
    expect(s.snap(0, 5)).toBe(6)
    expect(s.snap(0, 2)).toBe(2)
  })

  it('sends ties to the later edge and otherwise the closer one', () => {
    const s = load('ཀ།    ཁ་') // edges 0 6 8; positions 2..5 are inside spaces
    expect(s.snap(0, 2)).toBe(0)
    expect(s.snap(0, 3)).toBe(6) // tie 3 vs 3 -> later
    expect(s.snap(0, 4)).toBe(6)
    expect(s.snap(0, 7)).toBe(8) // tie 6 vs 8 -> later
  })

  it('works for non-Tibetan text', () => {
    const s = load('hello world')
    expect(s.snap(0, 2)).toBe(0)
    expect(s.snap(0, 4)).toBe(6)
    expect(s.snap(0, 9)).toBe(11)
  })

  it('clamps positions outside the Segment', () => {
    const s = load('ཀ་ཁ་')
    expect(s.snap(0, -5)).toBe(0)
    expect(s.snap(0, 99)).toBe(4)
  })
})

describe('stepping between Syllable edges', () => {
  it('goes to the next or previous edge, from an edge or from inside a Syllable', () => {
    const s = load('བཀྲ་ཤིས།  བདེ་') // edges 0 4 10 14
    expect(s.syllableEdges(0)).toEqual([0, 4, 10, 14])
    expect(s.adjacentEdge(0, 0, 1)).toBe(4)
    expect(s.adjacentEdge(0, 4, 1)).toBe(10)
    expect(s.adjacentEdge(0, 5, 1)).toBe(10)
    expect(s.adjacentEdge(0, 10, -1)).toBe(4)
    expect(s.adjacentEdge(0, 5, -1)).toBe(4)
  })

  it('stays at the start and end of the Segment', () => {
    const s = load('ཀ་ཁ་')
    expect(s.adjacentEdge(0, 0, -1)).toBe(0)
    expect(s.adjacentEdge(0, 4, 1)).toBe(4)
  })
})

describe('counting Syllables', () => {
  it.each([
    ['ཀ་ཁ་ག་', 3],
    ['ཀ་ཁ་ག', 3],
    ['ང་།  །ཁྱེད་', 2],
    ['༄༅། །ཀ་', 1],
    ['ཨོཾ་མ་ཎི་པདྨེ་ཧཱུྃ།', 5],
    ['ཀ\nཁ', 2],
    ['ཀ༌ཁ', 2],
    ['༡༢ abc', 0],
  ])('%j has %i', (text, n) => {
    expect(load(text).syllableCount(0)).toBe(n)
  })
})

describe('Split', () => {
  it('divides a Segment into two at a Syllable edge', () => {
    const s = load(`ཀ་ཁ་ག་\n\n${PROSE_2}`).split(0, 2)
    expect(texts(s)).toEqual(['ཀ་', 'ཁ་ག་', PROSE_2])
  })

  it('snaps the position and never trusts the caller', () => {
    const s = load('ཀ་ཁ་ག་').split(0, 3)
    expect(texts(s)).toEqual(['ཀ་ཁ་', 'ག་'])
  })

  it('keeps spaces after a shad with the first Segment', () => {
    const s = load(PROSE_1).split(0, 'བཀྲ་ཤིས་བདེ་ལེགས།'.length + 1)
    expect(texts(s)).toEqual(['བཀྲ་ཤིས་བདེ་ལེགས།  ', '།ཁྱེད་ཀྱི་མིང་ལ་ཅི་ཟེར།'])
  })

  it('never lands inside a run of spaces', () => {
    const s = load('ཀ།   ཁ་').split(0, 3)
    expect(texts(s)).toEqual(['ཀ།   ', 'ཁ་'])
  })

  it('turns a line break at the split point into the Boundary', () => {
    const s = load(VERSE).split(0, VERSE_LINE_1.length)
    expect(texts(s)).toEqual([VERSE_LINE_1, VERSE_LINE_2])
  })

  it('removes line breaks but keeps spaces just before the split point', () => {
    const s = load('ཀ།  \n  ཁ་').split(0, 4)
    expect(texts(s)).toEqual(['ཀ།    ', 'ཁ་'])
  })

  it('does nothing at the start or end of a Segment', () => {
    const s = load('ཀ་ཁ་')
    expect(s.split(0, 0)).toBe(s)
    expect(s.split(0, 4)).toBe(s)
    expect(s.split(0, 1000)).toBe(s)
    expect(s.split(0, -1)).toBe(s)
  })

  it('does nothing for a position that snaps to an edge of the Segment', () => {
    const s = load('ཀ་ཁ་')
    expect(s.split(0, 3)).toBe(s) // snaps to the end
  })

  it('does nothing for a Segment that does not exist', () => {
    const s = load('ཀ་ཁ་')
    expect(s.split(5, 2)).toBe(s)
  })

  it('does not change the original Studio and exports one Segment per block', () => {
    const s = load('ཀ་ཁ་')
    const t = s.split(0, 2)
    expect(texts(s)).toEqual(['ཀ་ཁ་'])
    expect(t.export().text).toBe('ཀ་\n\nཁ་\n')
  })

  it('can be applied repeatedly, to later Segments too', () => {
    const s = load('ཀ་ཁ་ག་\n\nང་ཅ་').split(1, 2).split(0, 2)
    expect(texts(s)).toEqual(['ཀ་', 'ཁ་ག་', 'ང་', 'ཅ་'])
  })
})
