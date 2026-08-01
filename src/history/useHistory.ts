import { useCallback, useMemo, useState } from 'react';
import {
  addPreference,
  hydratePreferences,
  initialBoardState,
  moveUser,
  removePreference,
  type BoardState,
  type DropTarget,
} from '../domain';
import { persistPreference } from '../api';
import {
  recordSnapshot,
  redoSnapshot,
  snapshotStorageBytes,
  undoSnapshot,
  type SnapshotTimeline,
} from './snapshotHistory';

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

export function useHistory(): BoardController {
  const [timeline, setTimeline] = useState<SnapshotTimeline>({
    present: initialBoardState,
    past: [],
    future: [],
  });

  const record = useCallback((title: string, mutate: (state: BoardState) => BoardState) => {
    setTimeline((current) => recordSnapshot(current, title, mutate));
  }, []);

  const move = useCallback((userId: string, target: DropTarget, targetIndex?: number) => {
    record(`Move ${userId} to ${target}`, (current) => moveUser(current, userId, target, targetIndex));
  }, [record]);

  const hydrate = useCallback((userId: string, foodIds: string[]) => {
    // Query hydration is an internal mutation, so it does not create an undo step.
    // It still becomes part of every later full-state snapshot.
    setTimeline((current) => ({
      ...current,
      present: hydratePreferences(current.present, userId, foodIds),
    }));
  }, []);

  const addFood = useCallback(async (userId: string, foodId: string) => {
    record(`Add ${foodId} for ${userId}`, (current) => addPreference(current, userId, foodId));
    try {
      await persistPreference(userId, foodId);
    } catch (error) {
      setTimeline((current) => ({
        ...current,
        present: removePreference(current.present, userId, foodId),
      }));
      throw error;
    }
  }, [record]);

  const removeFood = useCallback((userId: string, foodId: string) => {
    record(`Remove ${foodId} for ${userId}`, (current) => removePreference(current, userId, foodId));
  }, [record]);

  const storedBytes = useMemo(() => snapshotStorageBytes(timeline), [timeline]);
  const projectedGraphMegabytes = timeline.past.length * 5;

  return {
    state: timeline.present,
    move,
    hydrate,
    addFood,
    removeFood,
    undo: () => setTimeline(undoSnapshot),
    redo: () => setTimeline(redoSnapshot),
    canUndo: timeline.past.length > 0,
    canRedo: timeline.future.length > 0,
    debug: {
      strategy: '02 · Full snapshots',
      headline: 'Memento is wonderfully simple',
      details: [
        'Every gesture stores the entire previous board.',
        `If this were a 5 MB graph, this depth would retain ~${projectedGraphMegabytes} MB.`,
        'Runtime-only and internal query state also leaks into the snapshot boundary.',
      ],
      historyDepth: timeline.past.length,
      redoDepth: timeline.future.length,
      storedBytes,
    },
  };
}
