import { describe, expect, it } from 'vitest';
import { addPreference, initialBoardState, moveUser } from './domain';

describe('board domain', () => {
  it('moves a user between lanes without duplicating them', () => {
    const curious = moveUser(initialBoardState, 'maya', 'curious');
    const tasting = moveUser(curious, 'maya', 'tasting');

    expect(tasting.orderByLane.curious).toEqual([]);
    expect(tasting.orderByLane.tasting).toEqual(['maya']);
    expect(tasting.laneByUser.maya).toBe('tasting');
  });

  it('adds a preference once', () => {
    const first = addPreference(initialBoardState, 'maya', 'sushi');
    const second = addPreference(first, 'maya', 'sushi');
    expect(second.preferencesByUser.maya).toEqual(['sushi']);
  });
});
