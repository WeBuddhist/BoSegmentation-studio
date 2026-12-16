import { describe, expect, it } from 'vitest'
import { loadDocument, type Studio } from './index'
import { enc } from './fixtures'

function load(text: string): Studio {
  const r = loadDocument(enc(text), 'doc.txt')
  if (!r.ok) throw new Error('load failed')
  return r.studio
}

// Each Segment has 4 non-whitespace characters, so Boundaries sit at 4 and 8; a Split after the first Syllable is at 2.
const THREE = 'ཀ་ཁ་\n\nག་ང་\n\nཅ་ཆ་'

describe('Changes against the Original Segmentation', () => {
  it('reports nothing for an untouched Document', () => {
    expect(load(THREE).changes()).toEqual({ added: [], removed: [], segments: [] })
  })

  it('reports a Split as an added Boundary and marks both new Segments', () => {
    const s = load(THREE).split(0, 2)
    expect(s.changes()).toEqual({ added: [2], removed: [], segments: [0, 1] })
  })

  it('reports a Merge as a removed Boundary and marks the merged Segment', () => {
    const s = load(THREE).mergeInline(0)
    expect(s.changes()).toEqual({ added: [], removed: [4], segments: [0] })
  })

  it('identifies Boundaries by non-whitespace count, so whitespace changes do not matter', () => {
    const s = load(THREE).mergeAsNewLine(0).split(0, 4)
    expect(s.changes()).toEqual({ added: [], removed: [], segments: [] })
  })

  it('counts Merge then Split at the same place as unchanged', () => {
    const s = load(THREE).mergeInline(1).split(1, 4)
    expect(s.changes()).toEqual({ added: [], removed: [], segments: [] })
  })

  it('tracks Boundaries through earlier edits that shift Segment indexes', () => {
    const s = load(THREE).split(0, 2).mergeInline(2)
    expect(s.changes()).toEqual({ added: [2], removed: [8], segments: [0, 1, 2] })
  })
})
