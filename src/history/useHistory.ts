import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  hydratePreferences,
  initialBoardState,
  type BoardState,
  type DropTarget,
} from '../domain';
import { persistPreference } from '../api';
import {
  createAddFoodCommand,
  createMoveCommand,
  createRemoveFoodCommand,
  redoCommand,
  runCommand,
  serializedCommandBytes,
  undoCommand,
  type CommandTimeline,
} from './commandHistory';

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

const commandId = () => `cmd-${crypto.randomUUID().slice(0, 8)}`;

export function useHistory(): BoardController {
  const [timeline, setTimeline] = useState<CommandTimeline>({
    present: initialBoardState,
    past: [],
    future: [],
  });
  const [pendingCommandIds, setPendingCommandIds] = useState<string[]>([]);
  const [raceMessage, setRaceMessage] = useState('No overlap observed yet.');
  const timelineRef = useRef(timeline);

  useEffect(() => {
    timelineRef.current = timeline;
  }, [timeline]);

  const move = useCallback((userId: string, target: DropTarget, targetIndex?: number) => {
    setTimeline((current) =>
      runCommand(current, createMoveCommand(current.present, commandId(), userId, target, targetIndex)),
    );
  }, []);

  const hydrate = useCallback((userId: string, foodIds: string[]) => {
    setTimeline((current) => ({
      ...current,
      present: hydratePreferences(current.present, userId, foodIds),
    }));
  }, []);

  const addFood = useCallback(async (userId: string, foodId: string) => {
    const id = commandId();
    const command = createAddFoodCommand(id, userId, foodId);
    setTimeline((current) => runCommand(current, command));
    setPendingCommandIds((current) => [...current, id]);
    await persistPreference(userId, foodId);
    setPendingCommandIds((current) => current.filter((candidate) => candidate !== id));
    if (!timelineRef.current.past.some((candidate) => candidate.id === id)) {
      setRaceMessage(`⚠ ${id} completed after its UI command was undone.`);
    }
  }, []);

  const removeFood = useCallback((userId: string, foodId: string) => {
    setTimeline((current) => runCommand(current, createRemoveFoodCommand(commandId(), userId, foodId)));
  }, []);

  const undo = useCallback(() => {
    if (pendingCommandIds.length > 0) {
      setRaceMessage(`⚠ Undo ran while ${pendingCommandIds.length} request(s) were still in flight.`);
    }
    setTimeline(undoCommand);
  }, [pendingCommandIds.length]);

  const storedBytes = useMemo(() => serializedCommandBytes(timeline), [timeline]);

  return {
    state: timeline.present,
    move,
    hydrate,
    addFood,
    removeFood,
    undo,
    redo: () => setTimeline(redoCommand),
    canUndo: timeline.past.length > 0,
    canRedo: timeline.future.length > 0,
    debug: {
      strategy: '04 · Command pattern',
      headline: `${pendingCommandIds.length} command request(s) in flight`,
      details: [
        raceMessage,
        'Try: add a food, immediately Undo, then wait for the request.',
        'JSON drops execute/undo functions; closures also retain runtime values.',
      ],
      historyDepth: timeline.past.length,
      redoDepth: timeline.future.length,
      storedBytes,
    },
  };
}
