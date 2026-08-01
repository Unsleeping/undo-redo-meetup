# Palate Board — an Undo/Redo Architecture Lab

This branch is **02 · Full snapshots**: the Memento pattern in its most direct form.

## Demo domain

- Drag a person from the sidebar into one of three tasting-journey lanes.
- Move cards between lanes or back to the sidebar.
- Expand a card to load its food preferences through TanStack Query.
- Add a preference. React 19 `startTransition` keeps an optimistic chip visible while the simulated request runs.

Every tracked gesture stores the complete previous `BoardState`. Undo and redo are almost trivial, but the History Inspector exposes the storage growth and projects the same depth onto a 5 MB graph state.

## Run

```bash
npm install
npm run dev
```

Tests and production build:

```bash
npm test
npm run build
```

## Live-coding checkpoint

Open `src/history/snapshotHistory.ts`. Live-code `recordSnapshot`, `undoSnapshot`, and `redoSnapshot`, then make 10–20 moves and use the storage projection to ask whether a full lineage graph belongs in every history entry.

Branch sequence:

1. `01-skeleton`
2. `02-snapshots`
3. `03-immer-patches`
4. `04-command-pattern`
5. `05-transactional-events`
