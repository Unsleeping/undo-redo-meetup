import { describe, expect, it } from 'vitest';
import { initialBoardState } from '../domain';
import { createMoveCommand, redoCommand, runCommand, undoCommand, type CommandTimeline } from './commandHistory';

describe('command history', () => {
  it('runs explicit forward and inverse behavior', () => {
    const initial: CommandTimeline = { present: initialBoardState, past: [], future: [] };
    const command = createMoveCommand(initialBoardState, 'cmd-1', 'maya', 'curious');
    const moved = runCommand(initial, command);
    const undone = undoCommand(moved);
    const redone = redoCommand(undone);

    expect(undone.present.laneByUser.maya).toBeUndefined();
    expect(redone.present.laneByUser.maya).toBe('curious');
  });

  it('cannot serialize behavior', () => {
    const command = createMoveCommand(initialBoardState, 'cmd-1', 'maya', 'curious');
    const parsed = JSON.parse(JSON.stringify(command)) as Record<string, unknown>;
    expect(parsed.execute).toBeUndefined();
    expect(parsed.undo).toBeUndefined();
  });
});
