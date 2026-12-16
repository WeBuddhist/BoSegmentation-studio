/**
 * Undo and redo (ticket 04). State is a command log plus a redo list, so
 * undoing moves the last command to the redo list and replay does the rest.
 */
import type { Command, StudioState } from './index'

/** Where a change happened: the index of the Segment to scroll to and select, or null. */
export type ChangeLocation = number | null

/** Segment to show after `command` is undone (`undone`) or redone. */
export function locate(command: Command, undone: boolean): ChangeLocation {
  switch (command.type) {
    case 'split':
      // Undone: the two halves are one Segment again. Redone: the new second half.
      return undone ? command.segment : command.segment + 1
    case 'merge':
      return command.index
    case 'set-note':
      return command.segment
    default:
      return null
  }
}

export function undoState(state: StudioState): { state: StudioState; at: ChangeLocation } | null {
  const command = state.commands[state.commands.length - 1]
  if (!command) return null
  return {
    state: { ...state, commands: state.commands.slice(0, -1), redo: [...state.redo, command] },
    at: locate(command, true),
  }
}

export function redoState(state: StudioState): { state: StudioState; at: ChangeLocation } | null {
  const command = state.redo[state.redo.length - 1]
  if (!command) return null
  return {
    state: { ...state, commands: [...state.commands, command], redo: state.redo.slice(0, -1) },
    at: locate(command, false),
  }
}
