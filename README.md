# Palate Board — an Undo/Redo Architecture Lab

This branch is **04 · Command pattern**: each user operation carries both `execute()` and `undo()` behavior.

## Demo domain

- Drag a person from the sidebar into one of three tasting-journey lanes.
- Move cards between lanes or back to the sidebar.
- Expand a card to load its food preferences through TanStack Query.
- Add a preference. React 19 `startTransition` keeps an optimistic chip visible while the simulated request runs.

Commands restore semantic names and explicit control. They also introduce inverse logic, closure capture, replay against evolving state, and an async race: add a food, Undo before the request settles, then watch the request finish after its command left history.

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

Open `src/history/commandHistory.ts`. Live-code a command with `execute` and `undo`, then ask how many inverse paths the product must own and test. Show that `JSON.stringify(command)` drops both functions. In the UI, add a food and immediately Undo to trigger the race warning.

Branch sequence:

1. `01-skeleton`
2. `02-snapshots`
3. `03-immer-patches`
4. `04-command-pattern`
5. `05-transactional-events`
