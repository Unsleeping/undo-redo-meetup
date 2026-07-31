export const lanes = [
  { id: 'curious', label: 'Curious', accent: '#5f72ff', note: 'Ideas worth exploring' },
  { id: 'planning', label: 'Planning', accent: '#b462e6', note: 'Choosing the next bite' },
  { id: 'tasting', label: 'Tasting', accent: '#e86f4c', note: 'Trying it right now' },
  { id: 'favorite', label: 'Favorite', accent: '#239e7a', note: 'A confirmed keeper' },
] as const;

export type LaneId = (typeof lanes)[number]['id'];
export type DropTarget = LaneId | 'sidebar';

export type User = {
  id: string;
  name: string;
  handle: string;
  role: string;
  initials: string;
  color: string;
};

export type Food = {
  id: string;
  name: string;
  emoji: string;
  family: string;
};

export type BoardState = {
  laneByUser: Record<string, LaneId>;
  orderByLane: Record<LaneId, string[]>;
  preferencesByUser: Record<string, string[]>;
  hydratedUsers: string[];
  loadingPreferenceUsers: string[];
};

export const initialBoardState: BoardState = {
  laneByUser: {},
  orderByLane: {
    curious: [],
    planning: [],
    tasting: [],
    favorite: [],
  },
  preferencesByUser: {},
  hydratedUsers: [],
  loadingPreferenceUsers: [],
};

export function moveUser(
  state: BoardState,
  userId: string,
  target: DropTarget,
  targetIndex?: number,
): BoardState {
  const source = state.laneByUser[userId];
  const orderByLane = Object.fromEntries(
    lanes.map((lane) => [lane.id, state.orderByLane[lane.id].filter((id) => id !== userId)]),
  ) as BoardState['orderByLane'];
  const laneByUser = { ...state.laneByUser };

  if (target === 'sidebar') {
    delete laneByUser[userId];
  } else {
    laneByUser[userId] = target;
    const nextOrder = [...orderByLane[target]];
    const boundedIndex = Math.min(targetIndex ?? nextOrder.length, nextOrder.length);
    nextOrder.splice(boundedIndex, 0, userId);
    orderByLane[target] = nextOrder;
  }

  if (source === target && targetIndex === undefined) {
    return state;
  }

  return { ...state, laneByUser, orderByLane };
}

export function hydratePreferences(
  state: BoardState,
  userId: string,
  foodIds: string[],
): BoardState {
  if (state.hydratedUsers.includes(userId)) return state;
  return {
    ...state,
    preferencesByUser: { ...state.preferencesByUser, [userId]: foodIds },
    hydratedUsers: [...state.hydratedUsers, userId],
  };
}

export function addPreference(state: BoardState, userId: string, foodId: string): BoardState {
  const current = state.preferencesByUser[userId] ?? [];
  if (current.includes(foodId)) return state;
  return {
    ...state,
    preferencesByUser: {
      ...state.preferencesByUser,
      [userId]: [...current, foodId],
    },
  };
}

export function removePreference(state: BoardState, userId: string, foodId: string): BoardState {
  return {
    ...state,
    preferencesByUser: {
      ...state.preferencesByUser,
      [userId]: (state.preferencesByUser[userId] ?? []).filter((id) => id !== foodId),
    },
  };
}

export function setPreferenceLoading(
  state: BoardState,
  userId: string,
  loading: boolean,
): BoardState {
  const withoutUser = state.loadingPreferenceUsers.filter((id) => id !== userId);
  return {
    ...state,
    loadingPreferenceUsers: loading ? [...withoutUser, userId] : withoutUser,
  };
}

export function approximateStateBytes(state: unknown): number {
  return new TextEncoder().encode(JSON.stringify(state)).length;
}
