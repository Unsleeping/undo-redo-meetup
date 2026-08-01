import { approximateStateBytes, type BoardState } from '../domain';

export type SnapshotEntry = {
  title: string;
  state: BoardState;
};

export type SnapshotTimeline = {
  present: BoardState;
  past: SnapshotEntry[];
  future: SnapshotEntry[];
};

export function recordSnapshot(
  timeline: SnapshotTimeline,
  title: string,
  mutate: (state: BoardState) => BoardState,
): SnapshotTimeline {
  const next = mutate(timeline.present);
  if (next === timeline.present) return timeline;
  return {
    present: next,
    past: [...timeline.past, { title, state: timeline.present }],
    future: [],
  };
}

export function undoSnapshot(timeline: SnapshotTimeline): SnapshotTimeline {
  const entry = timeline.past.at(-1);
  if (!entry) return timeline;
  return {
    present: entry.state,
    past: timeline.past.slice(0, -1),
    future: [{ title: entry.title, state: timeline.present }, ...timeline.future],
  };
}

export function redoSnapshot(timeline: SnapshotTimeline): SnapshotTimeline {
  const entry = timeline.future[0];
  if (!entry) return timeline;
  return {
    present: entry.state,
    past: [...timeline.past, { title: entry.title, state: timeline.present }],
    future: timeline.future.slice(1),
  };
}

export function snapshotStorageBytes(timeline: SnapshotTimeline): number {
  return [...timeline.past, ...timeline.future].reduce(
    (sum, entry) => sum + approximateStateBytes(entry.state),
    0,
  );
}
