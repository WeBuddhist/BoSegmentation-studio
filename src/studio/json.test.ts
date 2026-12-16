import { describe, expect, it } from 'vitest'
import { loadDocument, type LoadError, type Studio } from './index'
import { enc, PROSE_1, PROSE_2, VERSE_LINE_1, VERSE_LINE_2 } from './fixtures'

/** Shaped like the pipeline's segments.json. */
const PIPELINE = [
  { text: PROSE_1, note: 'check the shad' },
  { text: `${VERSE_LINE_1}\n${VERSE_LINE_2}` },
  { text: PROSE_2, note: '' },
]
const json = (v: unknown) => JSON.stringify(v, null, 2) + '\n'

function load(content: string, name = 'segments.json'): Studio {
  const r = loadDocument(enc(content), name)
  if (!r.ok) throw new Error('load failed: ' + r.error.message)
  return r.studio
}
function fail(content: string, name = 'segments.json'): LoadError {
  const r = loadDocument(enc(content), name)
  if (r.ok) throw new Error('expected load to fail')
  return r.error
}

describe('loading a JSON Document', () => {
  it('loads each entry as a Segment with its Note; an empty note means none', () => {
    const s = load(json(PIPELINE))
    expect(s.format).toBe('json')
    expect(s.segments).toEqual([
      { text: PROSE_1, note: 'check the shad' },
      { text: `${VERSE_LINE_1}\n${VERSE_LINE_2}` },
      { text: PROSE_2 },
    ])
    expect(s.segments[2]).not.toHaveProperty('note')
  })

  it('picks JSON by extension, case-insensitively', () => {
    expect(load(json(PIPELINE), 'X.JSON').format).toBe('json')
  })

  it('shows the empty-file message for an empty list', () => {
    const e = fail('[]\n')
    expect(e.kind).toBe('empty')
    expect(e.message).toBe(fail('', 'a.txt').message.replace('a.txt', 'segments.json'))
  })

  it.each([
    ['not valid JSON', '{oops', /not valid JSON/],
    ['not a list', '{"text":"x"}', /list/],
    ['an entry that is not an object', json([{ text: 'a' }, 'b']), /entry 2/],
    ['an entry that is null', json([null]), /entry 1/],
    ['an entry that is a list', json([{ text: 'a' }, { text: 'b' }, []]), /entry 3/],
    ['missing text', json([{ text: 'a' }, { note: 'n' }]), /entry 2.*text/],
    ['non-string text', json([{ text: 'a' }, { text: 5 }]), /entry 2.*text/],
    ['empty text', json([{ text: 'a' }, { text: 'b' }, { text: '' }]), /entry 3.*text/],
    ['whitespace-only text', json([{ text: 'a' }, { text: 'b' }, { text: ' \n\t ' }]), /entry 3.*text.*whitespace/],
    ['non-string note', json([{ text: 'a', note: 1 }]), /entry 1.*note/],
    ['null note', json([{ text: 'a', note: null }]), /entry 1.*note/],
    ['an id field', json([{ text: 'a' }, { text: 'b', id: 7 }]), /entry 2.*"id"/],
    ['a flags field', json([{ text: 'a', flags: [] }]), /entry 1.*"flags"/],
    ['a labels field', json([{ text: 'a' }, { text: 'b' }, { text: 'c', labels: {} }]), /entry 3.*"labels"/],
  ])('rejects %s, naming the first entry at fault', (_n, content, re) => {
    const e = fail(content)
    expect(e.kind).toBe('invalid-json')
    expect(e.message).toMatch(re)
  })

  it('names the first of several faulty entries', () => {
    expect(fail(json([{ text: 'a' }, { text: '' }, { text: 3 }])).message).toMatch(/entry 2/)
  })

  it('strips a BOM and rejects invalid UTF-8 like text files', () => {
    expect(load('﻿' + json(PIPELINE)).segments).toHaveLength(3)
    expect(loadDocument(new Uint8Array([0xff, 0xfe, 0x41]), 'a.json')).toMatchObject({ ok: false, error: { kind: 'invalid-utf8' } })
  })
})

describe('Notes through Split and Merge', () => {
  const s = () => load(json([{ text: `${PROSE_2} ${PROSE_2}`, note: 'n1' }, { text: PROSE_1, note: 'n2' }, { text: PROSE_2 }]))

  it('keeps the Note on the first Segment of a Split', () => {
    const sp = s().split(0, PROSE_2.length + 1)
    expect(sp.segments.map((x) => x.note)).toEqual(['n1', undefined, 'n2', undefined])
    expect(sp.segments[1]).not.toHaveProperty('note')
  })

  it('keeps a single Note on Merge and joins two with one line break', () => {
    const m = s().mergeInline(0)
    expect(m.segments[0].note).toBe('n1\nn2')
    const m2 = s().mergeAsNewLine(1)
    expect(m2.segments[1].note).toBe('n2')
    expect(s().mergeInline(1).segments[1].note).toBe('n2')
  })
})

describe('exporting JSON', () => {
  it('writes { text } plus note only when present, 2-space, non-ASCII as-is, final LF, named _corrected.json', () => {
    const out = load(json(PIPELINE)).export()
    expect(out.fileName).toBe('segments_corrected.json')
    expect(out.text).toBe(
      '[\n' +
        `  {\n    "text": ${JSON.stringify(PROSE_1)},\n    "note": "check the shad"\n  },\n` +
        `  {\n    "text": ${JSON.stringify(`${VERSE_LINE_1}\n${VERSE_LINE_2}`)}\n  },\n` +
        `  {\n    "text": ${JSON.stringify(PROSE_2)}\n  }\n` +
        ']\n',
    )
    expect(out.text).toContain(PROSE_1)
    expect(out.notesOmitted).toBe(0)
  })

  it('round-trips: reload gives the same Segments and Notes', () => {
    const s = load(json(PIPELINE)).mergeAsNewLine(0)
    const again = load(s.export().text, s.export().fileName)
    expect(again.segments).toEqual(s.segments)
  })

  it('joined text equals the uploaded text when no Boundary changed', () => {
    const s = load(json(PIPELINE))
    const joined = (x: Studio) => x.segments.map((g) => g.text).join('\n\n')
    expect(joined(load(s.export().text))).toBe(joined(s))
  })

  it('can export a JSON Document as .txt and .md, counting the Notes left out', () => {
    const s = load(json(PIPELINE))
    const txt = s.export('txt')
    expect(txt.fileName).toBe('segments_corrected.txt')
    expect(txt.text).toBe(`${PROSE_1}\n\n${VERSE_LINE_1}\n${VERSE_LINE_2}\n\n${PROSE_2}\n`)
    expect(txt.notesOmitted).toBe(1)
    expect(s.export('md').notesOmitted).toBe(1)
  })

  it('exports a text Document as .json without notes, and notesOmitted is 0 for it', () => {
    const t = load(`${PROSE_1}\n\n${PROSE_2}\n`, 'a.txt')
    expect(JSON.parse(t.export('json').text)).toEqual([{ text: PROSE_1 }, { text: PROSE_2 }])
    expect(t.export('json').fileName).toBe('a_corrected.json')
  })

  it('counts Notes after Merges (two Notes merged count once)', () => {
    expect(load(json([{ text: 'a', note: 'x' }, { text: 'b', note: 'y' }])).mergeInline(0).export('txt').notesOmitted).toBe(1)
  })
})
