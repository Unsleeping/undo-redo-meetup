import { startTransition, useCallback, useMemo, useState } from 'react';
import { hydratePreferences, initialBoardState, type BoardState, type DropTarget } from '../domain';
import { persistPreference } from '../api';
import {
  BoardEvents,
  abortTransaction,
  beginTransaction,
  commitSingleEvent,
  commitTransaction,
  createEventStore,
  eventStoreBytes,
  getEventsByTransactionId,
  redoEventTransaction,
  stageEvent,
  undoEventTransaction,
  updateBaseSnapshot,
  type EventStore,
} from './eventStore';

export type HistoryDebug = {
  strategy: string;
  headline: string;
  details: string[];
  historyDepth: number;
  redoDepth: number;
  storedBytes: number;
};

export type BoardController = {
  state: BoardState;
  move: (userId: string, target: DropTarget, targetIndex?: number) => void;
  hydrate: (userId: string, foodIds: string[]) => void;
  addFood: (userId: string, foodId: string) => Promise<void>;
  removeFood: (userId: string, foodId: string) => void;
  undo: () => void;
  redo: () => void;
  canUndo: boolean;
  canRedo: boolean;
  debug: HistoryDebug;
};

const transactionId = (prefix: string) => `${prefix}-${crypto.randomUUID().slice(0, 8)}`;

export function useHistory(): BoardController {
  const [store, setStore] = useState<EventStore>(() => createEventStore(initialBoardState, 8));

  const move = useCallback((userId: string, target: DropTarget, targetIndex?: number) => {
    const txId = transactionId('move');
    setStore((current) => commitSingleEvent(
      current,
      BoardEvents.userMoved.create({
        title: `Move ${userId} to ${target}`,
        transactionId: txId,
        snapshot: { userId, target, targetIndex },
      }),
    ));
  }, []);

  const hydrate = useCallback((userId: string, foodIds: string[]) => {
    // Query hydration is infrastructure, not a user intent. Fold it into the
    // checkpoint and rebuild the tracked semantic events on top.
    setStore((current) =>
      updateBaseSnapshot(current, (base) => hydratePreferences(base, userId, foodIds)),
    );
  }, []);

  const addFood = useCallback(async (userId: string, foodId: string) => {
    const txId = transactionId('preference');
    setStore((current) => stageEvent(
      beginTransaction(current, txId, `Apply ${foodId} for ${userId}`),
      BoardEvents.preferenceLoadingChanged.create({
        title: 'Preference request started',
        transactionId: txId,
        snapshot: { userId, loading: true },
      }),
    ));

    try {
      await persistPreference(userId, foodId);
      // React currently loses transition context after an await. Re-enter a
      // transition so the committed value replaces useOptimistic cleanly.
      startTransition(() => {
        setStore((current) => {
          let next = stageEvent(current, BoardEvents.preferenceAdded.create({
            title: `Add ${foodId}`,
            transactionId: txId,
            snapshot: { userId, foodId },
          }));
          next = stageEvent(next, BoardEvents.preferenceLoadingChanged.create({
            title: 'Preference request settled',
            transactionId: txId,
            snapshot: { userId, loading: false },
          }));
          return commitTransaction(next, txId);
        });
      });
    } catch (error) {
      startTransition(() => {
        setStore((current) => abortTransaction(current, txId));
      });
      throw error;
    }
  }, []);

  const removeFood = useCallback((userId: string, foodId: string) => {
    const txId = transactionId('remove-preference');
    setStore((current) => commitSingleEvent(
      current,
      BoardEvents.preferenceRemoved.create({
        title: `Remove ${foodId} for ${userId}`,
        transactionId: txId,
        snapshot: { userId, foodId },
      }),
    ));
  }, []);

  const latest = store.history.at(-1);
  const latestEvents = latest ? getEventsByTransactionId(store, latest.transactionId) : [];
  const pendingCount = Object.keys(store.stagedTransactions).length;
  const storedBytes = useMemo(() => eventStoreBytes(store), [store]);

  return {
    state: store.present,
    move,
    hydrate,
    addFood,
    removeFood,
    undo: () => setStore(undoEventTransaction),
    redo: () => setStore(redoEventTransaction),
    canUndo: store.history.length > 0,
    canRedo: store.redoStack.length > 0,
    debug: {
      strategy: '05 · Transactional events',
      headline: pendingCount > 0 ? `${pendingCount} atomic transaction(s) staging` : 'Checkpoint + forward replay',
      details: [
        latest
          ? `${latest.title}: ${latestEvents.length} event(s), one undo step.`
          : 'Events carry intent, a transaction ID, and a serializable snapshot.',
        `${store.compactedTransactions} old transaction(s) folded into the rolling checkpoint.`,
        'Loading phases are staged; committed state publishes once after the group completes.',
      ],
      historyDepth: store.history.length,
      redoDepth: store.redoStack.length,
      storedBytes,
    },
  };
}
