import { describe, expect, it } from 'vitest';
import { initialBoardState, moveUser } from '../domain';
import { recordSnapshot, redoSnapshot, undoSnapshot, type SnapshotTimeline } from './snapshotHistory';

describe('snapshot history', () => {
  it('stores the full previous state and moves it between stacks', () => {
    const initial: SnapshotTimeline = { present: initialBoardState, past: [], future: [] };
    const moved = recordSnapshot(initial, 'move Maya', (state) => moveUser(state, 'maya', 'curious'));
    const undone = undoSnapshot(moved);
    const redone = redoSnapshot(undone);

    expect(moved.past[0].state).toBe(initialBoardState);
    expect(undone.present).toBe(initialBoardState);
    expect(redone.present.laneByUser.maya).toBe('curious');
  });
});
