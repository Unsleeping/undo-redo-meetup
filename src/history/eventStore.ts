import {
  addPreference,
  moveUser,
  removePreference,
  setPreferenceLoading,
  type BoardState,
  type DropTarget,
} from '../domain';

type EventOptions<Snapshot> = {
  id?: string;
  title: string;
  transactionId: string;
  snapshot: Snapshot;
};

type EventDefinition<Kind extends string, Snapshot> = {
  kind: Kind;
  create: (options: EventOptions<Snapshot>) => {
    id: string;
    kind: Kind;
    title: string;
    transactionId: string;
    snapshot: Snapshot;
  };
  execute: (state: BoardState, snapshot: Snapshot) => BoardState;
};

export function createEventType<Kind extends string, Snapshot>(
  kind: Kind,
  execute: (state: BoardState, snapshot: Snapshot) => BoardState,
): EventDefinition<Kind, Snapshot> {
  return {
    kind,
    execute,
    create: (options) => ({
      id: options.id ?? `evt-${crypto.randomUUID().slice(0, 8)}`,
      kind,
      title: options.title,
      transactionId: options.transactionId,
      snapshot: options.snapshot,
    }),
  };
}

export const BoardEvents = {
  userMoved: createEventType(
    'user.moved',
    (state, snapshot: { userId: string; target: DropTarget; targetIndex?: number }) =>
      moveUser(state, snapshot.userId, snapshot.target, snapshot.targetIndex),
  ),
  preferenceLoadingChanged: createEventType(
    'preference.loading-changed',
    (state, snapshot: { userId: string; loading: boolean }) =>
      setPreferenceLoading(state, snapshot.userId, snapshot.loading),
  ),
  preferenceAdded: createEventType(
    'preference.added',
    (state, snapshot: { userId: string; foodId: string }) =>
      addPreference(state, snapshot.userId, snapshot.foodId),
  ),
  preferenceRemoved: createEventType(
    'preference.removed',
    (state, snapshot: { userId: string; foodId: string }) =>
      removePreference(state, snapshot.userId, snapshot.foodId),
  ),
} as const;

export type BoardEvent =
  | ReturnType<typeof BoardEvents.userMoved.create>
  | ReturnType<typeof BoardEvents.preferenceLoadingChanged.create>
  | ReturnType<typeof BoardEvents.preferenceAdded.create>
  | ReturnType<typeof BoardEvents.preferenceRemoved.create>;

export type TransactionEntry = {
  transactionId: string;
  title: string;
  ordinal: number;
  events: BoardEvent[];
};

export type EventStore = {
  baseSnapshot: BoardState;
  present: BoardState;
  history: TransactionEntry[];
  redoStack: TransactionEntry[];
  stagedTransactions: Record<string, TransactionEntry>;
  nextOrdinal: number;
  historyLimit: number;
  compactedTransactions: number;
};

export function createEventStore(initial: BoardState, historyLimit = 8): EventStore {
  return {
    baseSnapshot: initial,
    present: initial,
    history: [],
    redoStack: [],
    stagedTransactions: {},
    nextOrdinal: 1,
    historyLimit,
    compactedTransactions: 0,
  };
}

export function executeEvent(state: BoardState, event: BoardEvent): BoardState {
  switch (event.kind) {
    case 'user.moved':
      return BoardEvents.userMoved.execute(state, event.snapshot);
    case 'preference.loading-changed':
      return BoardEvents.preferenceLoadingChanged.execute(state, event.snapshot);
    case 'preference.added':
      return BoardEvents.preferenceAdded.execute(state, event.snapshot);
    case 'preference.removed':
      return BoardEvents.preferenceRemoved.execute(state, event.snapshot);
  }
}

export function beginTransaction(
  store: EventStore,
  transactionId: string,
  title: string,
): EventStore {
  if (store.stagedTransactions[transactionId]) return store;
  return {
    ...store,
    nextOrdinal: store.nextOrdinal + 1,
    stagedTransactions: {
      ...store.stagedTransactions,
      [transactionId]: { transactionId, title, ordinal: store.nextOrdinal, events: [] },
    },
  };
}

export function stageEvent(store: EventStore, event: BoardEvent): EventStore {
  const transaction = store.stagedTransactions[event.transactionId];
  if (!transaction) throw new Error(`Transaction ${event.transactionId} was not started`);
  return {
    ...store,
    stagedTransactions: {
      ...store.stagedTransactions,
      [event.transactionId]: {
        ...transaction,
        events: [...transaction.events, event],
      },
    },
  };
}

function replay(baseSnapshot: BoardState, history: TransactionEntry[]): BoardState {
  return history
    .flatMap((entry) => entry.events)
    .reduce((state, event) => executeEvent(state, event), baseSnapshot);
}

export function commitTransaction(store: EventStore, transactionId: string): EventStore {
  const transaction = store.stagedTransactions[transactionId];
  if (!transaction || transaction.events.length === 0) return store;

  const stagedTransactions = { ...store.stagedTransactions };
  delete stagedTransactions[transactionId];
  let history = [...store.history, transaction].sort((left, right) => left.ordinal - right.ordinal);
  let baseSnapshot = store.baseSnapshot;
  let compactedTransactions = store.compactedTransactions;

  while (history.length > store.historyLimit) {
    const oldest = history[0];
    baseSnapshot = oldest.events.reduce(
      (state, event) => executeEvent(state, event),
      baseSnapshot,
    );
    history = history.slice(1);
    compactedTransactions += 1;
  }

  return {
    ...store,
    baseSnapshot,
    present: replay(baseSnapshot, history),
    history,
    redoStack: [],
    stagedTransactions,
    compactedTransactions,
  };
}

export function abortTransaction(store: EventStore, transactionId: string): EventStore {
  const stagedTransactions = { ...store.stagedTransactions };
  delete stagedTransactions[transactionId];
  return { ...store, stagedTransactions };
}

export function commitSingleEvent(
  store: EventStore,
  event: BoardEvent,
  title = event.title,
): EventStore {
  return commitTransaction(
    stageEvent(beginTransaction(store, event.transactionId, title), event),
    event.transactionId,
  );
}

export function undoEventTransaction(store: EventStore): EventStore {
  const entry = store.history.at(-1);
  if (!entry) return store;
  const history = store.history.slice(0, -1);
  return {
    ...store,
    present: replay(store.baseSnapshot, history),
    history,
    redoStack: [entry, ...store.redoStack],
  };
}

export function redoEventTransaction(store: EventStore): EventStore {
  const entry = store.redoStack[0];
  if (!entry) return store;
  const history = [...store.history, entry].sort((left, right) => left.ordinal - right.ordinal);
  return {
    ...store,
    present: replay(store.baseSnapshot, history),
    history,
    redoStack: store.redoStack.slice(1),
  };
}

export function getEventsByTransactionId(store: EventStore, transactionId: string): BoardEvent[] {
  const committed = [...store.history, ...store.redoStack].find(
    (entry) => entry.transactionId === transactionId,
  );
  return committed?.events ?? store.stagedTransactions[transactionId]?.events ?? [];
}

export function updateBaseSnapshot(
  store: EventStore,
  update: (state: BoardState) => BoardState,
): EventStore {
  const baseSnapshot = update(store.baseSnapshot);
  return {
    ...store,
    baseSnapshot,
    present: replay(baseSnapshot, store.history),
  };
}

export function eventStoreBytes(store: EventStore): number {
  const serializable = {
    baseSnapshot: store.baseSnapshot,
    history: store.history,
    redoStack: store.redoStack,
    stagedTransactions: store.stagedTransactions,
  };
  return new TextEncoder().encode(JSON.stringify(serializable)).length;
}
