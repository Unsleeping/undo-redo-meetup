# Palate Board — an Undo/Redo Architecture Lab

This branch is **03 · Immer patches**: less storage, but history is still expressed as structural mutations.

## Demo domain

- Drag a person from the sidebar into one of three tasting-journey lanes.
- Move cards between lanes or back to the sidebar.
- Expand a card to load its food preferences through TanStack Query.
- Add a preference. React 19 `startTransition` keeps an optimistic chip visible while the simulated request runs.

`produceWithPatches` stores forward and inverse JSON-like patches. The payload is compact, but opening a preference accordion creates an undo entry because query hydration changed store structure. The patch knows `/preferencesByUser/maya`; it does not know “Maya explored her palate.”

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

Open `src/history/patchHistory.ts`. Live-code the `produceWithPatches` call, then expand a user card and point out that an internal load just polluted user-visible history. Compact storage did not define the correct undo unit.

Branch sequence:

1. `01-skeleton`
2. `02-snapshots`
3. `03-immer-patches`
4. `04-command-pattern`
5. `05-transactional-events`
