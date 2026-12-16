/**
 * Studio: the pure-TypeScript domain core of BoSegmentation Studio.
 * No browser or React dependencies. Public interface:
 *   loadDocument(bytes, fileName) -> LoadResult
 *   Studio.segments / .fileName / .format / .export(format?)
 *
 * State is the original Document plus a list of applied commands and a redo
 * list (both empty until later tickets add Split, Merge, Note edits and Undo).
 * The current Segments are the result of replaying the commands onto the
 * original, so later tickets add commands instead of reshaping state.
 */

import { applyMerge, mergeExists, type MergeCommand } from './merge'

/** Ticket 08 adds 'json'. */
export type Format = 'txt' | 'md'
export type ExportFormat = Format

/** A unit of text. `note` is optional so Segments can carry a Note later. */
export interface Segment {
  readonly text: string
  readonly note?: string
}

/** Union grows as commands are added (split, set-note, ...). */
export type Command = MergeCommand

export interface StudioState {
  readonly original: {
    readonly fileName: string
    readonly format: Format
    readonly segments: readonly Segment[]
  }
  readonly commands: readonly Command[]
  readonly redo: readonly Command[]
}

export interface LoadError {
  kind: 'invalid-utf8' | 'empty'
  message: string
}

export type LoadResult = { ok: true; studio: Studio } | { ok: false; error: LoadError }

export interface ExportResult {
  text: string
  fileName: string
  /** Notes dropped by the chosen format (always 0 until Notes exist). */
  notesOmitted: number
}

function apply(segments: readonly Segment[], command: Command): readonly Segment[] {
  switch (command.type) {
    case 'merge':
      return applyMerge(segments, command)
  }
}

export class Studio {
  readonly state: StudioState
  readonly segments: readonly Segment[]

  constructor(state: StudioState) {
    this.state = state
    this.segments = state.commands.reduce(apply, state.original.segments)
  }

  get fileName(): string {
    return this.state.original.fileName
  }

  get format(): Format {
    return this.state.original.format
  }

  /** Merge inline at the Boundary after Segment `index`; returns this if there is none. */
  mergeInline(index: number): Studio {
    return this.merge(index, 'inline')
  }

  /** Merge as new Line at the Boundary after Segment `index`; returns this if there is none. */
  mergeAsNewLine(index: number): Studio {
    return this.merge(index, 'newline')
  }

  private merge(index: number, mode: 'inline' | 'newline'): Studio {
    if (!mergeExists(this.segments, index)) return this
    return new Studio({ ...this.state, commands: [...this.state.commands, { type: 'merge', index, mode }], redo: [] })
  }

  export(format: ExportFormat = this.format): ExportResult {
    const dot = this.fileName.lastIndexOf('.')
    const base = dot > 0 ? this.fileName.slice(0, dot) : this.fileName
    return {
      text: this.segments.map((s) => s.text).join('\n\n') + '\n',
      fileName: `${base}_corrected.${format}`,
      notesOmitted: 0,
    }
  }
}

function formatOf(fileName: string): Format {
  const ext = fileName.slice(fileName.lastIndexOf('.') + 1).toLowerCase()
  return ext === 'md' ? 'md' : 'txt'
}

function parseBlankLineText(raw: string): Segment[] {
  const lines = raw.replace(/\r\n?/g, '\n').split('\n')
  const segments: Segment[] = []
  let block: string[] = []
  const flush = () => {
    if (block.length) segments.push({ text: block.join('\n') })
    block = []
  }
  for (const line of lines) {
    if (/^\s*$/.test(line)) flush()
    else block.push(line)
  }
  flush()
  return segments
}

export function loadDocument(bytes: Uint8Array, fileName: string): LoadResult {
  let text: string
  try {
    text = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes)
  } catch {
    return {
      ok: false,
      error: { kind: 'invalid-utf8', message: `"${fileName}" is not valid UTF-8, so it was not loaded.` },
    }
  }
  if (text.charCodeAt(0) === 0xfeff) text = text.slice(1)
  const segments = parseBlankLineText(text)
  if (segments.length === 0) {
    return { ok: false, error: { kind: 'empty', message: `"${fileName}" is empty: there is no text to load.` } }
  }
  return {
    ok: true,
    studio: new Studio({
      original: { fileName, format: formatOf(fileName), segments },
      commands: [],
      redo: [],
    }),
  }
}
