# Palate Board — an Undo/Redo Architecture Lab

This branch is **01 · Baseline**: a deliberately asynchronous React 19 dashboard with no undo/redo layer.

## Demo domain

- Drag a person from the sidebar into one of three tasting-journey lanes.
- Move cards between lanes or back to the sidebar.
- Expand a card to load its food preferences through TanStack Query.
- Add a preference. React 19 `startTransition` keeps an optimistic chip visible while the simulated request runs.

The interesting problem is already present: one user intent crosses UI state, a delayed request, and a final committed state. There is no history yet, so Undo and Redo are disabled.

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

Open `src/history/useHistory.ts`. All domain mutations pass through this small adapter. The remaining branches replace that adapter while keeping the same UI and domain.

Branch sequence:

1. `01-skeleton`
2. `02-snapshots`
3. `03-immer-patches`
4. `04-command-pattern`
5. `05-transactional-events`
