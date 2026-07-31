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
  latestPatchPaths,
  patchStorageBytes,
  recordPatches,
  redoPatches,
  undoPatches,
  type PatchTimeline,
} from './patchHistory';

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
  const [timeline, setTimeline] = useState<PatchTimeline>({
    present: initialBoardState,
    past: [],
    future: [],
  });

  const record = useCallback((title: string, mutate: (state: BoardState) => BoardState) => {
    setTimeline((current) => recordPatches(current, title, mutate));
  }, []);

  const move = useCallback((userId: string, target: DropTarget, targetIndex?: number) => {
    record(`Move ${userId}`, (current) => moveUser(current, userId, target, targetIndex));
  }, [record]);

  const hydrate = useCallback((userId: string, foodIds: string[]) => {
    // Automatic patch capture sees a store mutation, not an internal query phase.
    // Opening an accordion therefore creates an accidental undo entry.
    record(`Internal: hydrate ${userId}`, (current) => hydratePreferences(current, userId, foodIds));
  }, [record]);

  const addFood = useCallback(async (userId: string, foodId: string) => {
    record(`Optimistic: add ${foodId}`, (current) => addPreference(current, userId, foodId));
    try {
      await persistPreference(userId, foodId);
    } catch (error) {
      record(`Internal: rollback ${foodId}`, (current) => removePreference(current, userId, foodId));
      throw error;
    }
  }, [record]);

  const removeFood = useCallback((userId: string, foodId: string) => {
    record(`Remove ${foodId}`, (current) => removePreference(current, userId, foodId));
  }, [record]);

  const storedBytes = useMemo(() => patchStorageBytes(timeline), [timeline]);
  const paths = latestPatchPaths(timeline);

  return {
    state: timeline.present,
    move,
    hydrate,
    addFood,
    removeFood,
    undo: () => setTimeline(undoPatches),
    redo: () => setTimeline(redoPatches),
    canUndo: timeline.past.length > 0,
    canRedo: timeline.future.length > 0,
    debug: {
      strategy: '03 · Immer patches',
      headline: 'Smaller history, wrong language',
      details: [
        paths.length ? `Latest structural paths: ${paths.join(', ')}` : 'Make a move to inspect its JSON paths.',
        'Opening an accordion becomes undoable because hydration mutates state.',
        'Patches describe structure—not which changes form one user intent.',
      ],
      historyDepth: timeline.past.length,
      redoDepth: timeline.future.length,
      storedBytes,
    },
  };
}
