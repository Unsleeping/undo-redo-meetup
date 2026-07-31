import { describe, expect, it } from 'vitest';
import { initialBoardState } from '../domain';
import {
  BoardEvents,
  beginTransaction,
  commitSingleEvent,
  commitTransaction,
  createEventStore,
  getEventsByTransactionId,
  stageEvent,
  undoEventTransaction,
} from './eventStore';

describe('transactional forward-event history', () => {
  it('keeps a group invisible until atomic commit and undoes it as one intent', () => {
    const txId = 'preference-1';
    let store = beginTransaction(createEventStore(initialBoardState), txId, 'Apply sushi');
    store = stageEvent(store, BoardEvents.preferenceLoadingChanged.create({
      id: 'evt-1', title: 'loading', transactionId: txId, snapshot: { userId: 'maya', loading: true },
    }));
    store = stageEvent(store, BoardEvents.preferenceAdded.create({
      id: 'evt-2', title: 'add', transactionId: txId, snapshot: { userId: 'maya', foodId: 'sushi' },
    }));
    store = stageEvent(store, BoardEvents.preferenceLoadingChanged.create({
      id: 'evt-3', title: 'settled', transactionId: txId, snapshot: { userId: 'maya', loading: false },
    }));

    expect(store.present.preferencesByUser.maya).toBeUndefined();
    const committed = commitTransaction(store, txId);
    expect(committed.present.preferencesByUser.maya).toEqual(['sushi']);
    expect(committed.present.loadingPreferenceUsers).toEqual([]);
    expect(getEventsByTransactionId(committed, txId)).toHaveLength(3);
    expect(undoEventTransaction(committed).present.preferencesByUser.maya).toBeUndefined();
  });

  it('uses start-time ordinal to identify overlapping transactions', () => {
    let store = createEventStore(initialBoardState);
    store = beginTransaction(store, 'tx-a', 'A');
    store = beginTransaction(store, 'tx-b', 'B');
    store = stageEvent(store, BoardEvents.userMoved.create({
      id: 'evt-b', title: 'move B', transactionId: 'tx-b', snapshot: { userId: 'omar', target: 'planning' },
    }));
    store = commitTransaction(store, 'tx-b');
    store = stageEvent(store, BoardEvents.userMoved.create({
      id: 'evt-a', title: 'move A', transactionId: 'tx-a', snapshot: { userId: 'maya', target: 'curious' },
    }));
    store = commitTransaction(store, 'tx-a');

    expect(store.history.map((entry) => entry.transactionId)).toEqual(['tx-a', 'tx-b']);
    expect(store.present.laneByUser).toMatchObject({ maya: 'curious', omar: 'planning' });
  });

  it('folds overflow into a rolling checkpoint', () => {
    let store = createEventStore(initialBoardState, 2);
    for (const [index, userId] of ['maya', 'omar', 'ines'].entries()) {
      const txId = `move-${index}`;
      store = commitSingleEvent(store, BoardEvents.userMoved.create({
        id: `evt-${index}`, title: `move ${userId}`, transactionId: txId, snapshot: { userId, target: 'curious' },
      }));
    }

    expect(store.history).toHaveLength(2);
    expect(store.compactedTransactions).toBe(1);
    expect(store.baseSnapshot.laneByUser.maya).toBe('curious');
    expect(store.present.orderByLane.curious).toEqual(['maya', 'omar', 'ines']);
  });
});
