import { useCallback, useState } from 'react';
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
  const [state, setState] = useState(initialBoardState);

  const move = useCallback((userId: string, target: DropTarget, targetIndex?: number) => {
    setState((current) => moveUser(current, userId, target, targetIndex));
  }, []);

  const hydrate = useCallback((userId: string, foodIds: string[]) => {
    setState((current) => hydratePreferences(current, userId, foodIds));
  }, []);

  const addFood = useCallback(async (userId: string, foodId: string) => {
    setState((current) => addPreference(current, userId, foodId));
    try {
      await persistPreference(userId, foodId);
    } catch (error) {
      setState((current) => removePreference(current, userId, foodId));
      throw error;
    }
  }, []);

  const removeFood = useCallback((userId: string, foodId: string) => {
    setState((current) => removePreference(current, userId, foodId));
  }, []);

  return {
    state,
    move,
    hydrate,
    addFood,
    removeFood,
    undo: () => undefined,
    redo: () => undefined,
    canUndo: false,
    canRedo: false,
    debug: {
      strategy: '01 · Baseline',
      headline: 'No history layer yet',
      details: [
        'Drag users between lanes.',
        'Open a card to load food preferences.',
        'Mutations are optimistic, async, and irreversible.',
      ],
      historyDepth: 0,
      redoDepth: 0,
      storedBytes: 0,
    },
  };
}
