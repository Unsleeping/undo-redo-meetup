import { describe, expect, it } from 'vitest';
import { initialBoardState, moveUser } from '../domain';
import { recordPatches, redoPatches, undoPatches, type PatchTimeline } from './patchHistory';

describe('Immer patch history', () => {
  it('reverses structural patches', () => {
    const initial: PatchTimeline = { present: initialBoardState, past: [], future: [] };
    const moved = recordPatches(initial, 'move Maya', (state) => moveUser(state, 'maya', 'curious'));
    const undone = undoPatches(moved);
    const redone = redoPatches(undone);

    expect(moved.past[0].patches.map((patch) => patch.path[0])).toContain('laneByUser');
    expect(undone.present.laneByUser.maya).toBeUndefined();
    expect(redone.present.laneByUser.maya).toBe('curious');
  });
});
