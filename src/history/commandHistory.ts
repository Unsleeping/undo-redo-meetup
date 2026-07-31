import {
  addPreference,
  moveUser,
  removePreference,
  type BoardState,
  type DropTarget,
} from '../domain';

export type Command = {
  id: string;
  title: string;
  payload: Record<string, unknown>;
  execute: (state: BoardState) => BoardState;
  undo: (state: BoardState) => BoardState;
};

export type CommandTimeline = {
  present: BoardState;
  past: Command[];
  future: Command[];
};

export function createMoveCommand(
  state: BoardState,
  id: string,
  userId: string,
  target: DropTarget,
  targetIndex?: number,
): Command {
  let source: DropTarget = 'sidebar';
  if (Object.hasOwn(state.laneByUser, userId)) source = state.laneByUser[userId];
  const sourceIndex = source === 'sidebar' ? undefined : state.orderByLane[source].indexOf(userId);
  return {
    id,
    title: `Move ${userId} to ${target}`,
    payload: { userId, source, sourceIndex, target, targetIndex },
    execute: (current) => moveUser(current, userId, target, targetIndex),
    undo: (current) => moveUser(current, userId, source, sourceIndex),
  };
}

export function createAddFoodCommand(id: string, userId: string, foodId: string): Command {
  return {
    id,
    title: `Add ${foodId} for ${userId}`,
    payload: { userId, foodId },
    execute: (state) => addPreference(state, userId, foodId),
    undo: (state) => removePreference(state, userId, foodId),
  };
}

export function createRemoveFoodCommand(id: string, userId: string, foodId: string): Command {
  return {
    id,
    title: `Remove ${foodId} for ${userId}`,
    payload: { userId, foodId },
    execute: (state) => removePreference(state, userId, foodId),
    undo: (state) => addPreference(state, userId, foodId),
  };
}

export function runCommand(timeline: CommandTimeline, command: Command): CommandTimeline {
  const present = command.execute(timeline.present);
  if (present === timeline.present) return timeline;
  return { present, past: [...timeline.past, command], future: [] };
}

export function undoCommand(timeline: CommandTimeline): CommandTimeline {
  const command = timeline.past.at(-1);
  if (!command) return timeline;
  return {
    present: command.undo(timeline.present),
    past: timeline.past.slice(0, -1),
    future: [command, ...timeline.future],
  };
}

export function redoCommand(timeline: CommandTimeline): CommandTimeline {
  const command = timeline.future[0];
  if (!command) return timeline;
  return {
    present: command.execute(timeline.present),
    past: [...timeline.past, command],
    future: timeline.future.slice(1),
  };
}

export function serializedCommandBytes(timeline: CommandTimeline): number {
  // This looks compact because JSON silently drops execute() and undo().
  return new TextEncoder().encode(JSON.stringify([...timeline.past, ...timeline.future])).length;
}
