import { applyPatches, enablePatches, produceWithPatches, type Patch } from 'immer';
import type { BoardState } from '../domain';

enablePatches();

export type PatchEntry = {
  title: string;
  patches: Patch[];
  inversePatches: Patch[];
};

export type PatchTimeline = {
  present: BoardState;
  past: PatchEntry[];
  future: PatchEntry[];
};

export function recordPatches(
  timeline: PatchTimeline,
  title: string,
  mutate: (state: BoardState) => BoardState,
): PatchTimeline {
  const [present, patches, inversePatches] = produceWithPatches(
    timeline.present,
    (draft) => {
      const next = mutate(draft as BoardState);
      Object.assign(draft, next);
    },
  );
  if (patches.length === 0) return timeline;
  return {
    present,
    past: [...timeline.past, { title, patches, inversePatches }],
    future: [],
  };
}

export function undoPatches(timeline: PatchTimeline): PatchTimeline {
  const entry = timeline.past.at(-1);
  if (!entry) return timeline;
  return {
    present: applyPatches(timeline.present, entry.inversePatches),
    past: timeline.past.slice(0, -1),
    future: [entry, ...timeline.future],
  };
}

export function redoPatches(timeline: PatchTimeline): PatchTimeline {
  const entry = timeline.future[0];
  if (!entry) return timeline;
  return {
    present: applyPatches(timeline.present, entry.patches),
    past: [...timeline.past, entry],
    future: timeline.future.slice(1),
  };
}

export function patchStorageBytes(timeline: PatchTimeline): number {
  const entries = [...timeline.past, ...timeline.future];
  return new TextEncoder().encode(JSON.stringify(entries)).length;
}

export function latestPatchPaths(timeline: PatchTimeline): string[] {
  const latest = timeline.past.at(-1);
  if (!latest) return [];
  return latest.patches.slice(0, 3).map((patch) => `/${patch.path.join('/')}`);
}
