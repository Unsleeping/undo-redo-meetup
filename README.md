# Palate Board — an Undo/Redo Architecture Lab

This branch is **05 · Transactional events**: semantic, forward-only replay from a rolling checkpoint.

## Demo domain

- Drag a person from the sidebar into one of three tasting-journey lanes.
- Move cards between lanes or back to the sidebar.
- Expand a card to load its food preferences through TanStack Query.
- Add a preference. React 19 `startTransition` keeps an optimistic chip visible while the simulated request runs.

Events carry a title, kind, transaction ID, and serializable snapshot. Static event definitions provide `execute(state, snapshot)`; handlers are closure-free. Undo removes one transaction and rebuilds from `baseSnapshot + remaining history`. When the bounded window overflows, its oldest group is folded into the rolling checkpoint.

Preference application demonstrates async grouping: loading-on, preference-added, and loading-off events are staged under a transaction ID assigned when the click begins. The UI uses a React 19 transition for the optimistic chip, while committed board state is published once after the full group finishes. Overlapping requests keep their own identities.

## Run

```bash
pnpm install
pnpm dev
```

Tests and production build:

```bash
pnpm test
pnpm build
```

## Live-coding checkpoint

Open `src/history/eventStore.ts`. Live-code `createEventType`, `stageEvent`, and `commitTransaction`. Then show `getEventsByTransactionId`, `undoEventTransaction`, and the compaction loop. In the UI, start preference updates on two cards quickly: each stages independently, publishes atomically, and becomes one undo unit.

Branch sequence:

1. `01-skeleton`
2. `02-snapshots`
3. `03-immer-patches`
4. `04-command-pattern`
5. `05-transactional-events`

## Talk materials

- [`docs/MEETUP.md`](docs/MEETUP.md) — title options, abstracts, audience, comparison, and timed 30-minute arc.
- [`docs/LIVE_CODING.md`](docs/LIVE_CODING.md) — exact branch switches, demo gestures, code focus, transitions, and recovery plan.
- [`docs/SPEAKER_NOTES.md`](docs/SPEAKER_NOTES.md) — complete notes for a 14-slide, 30-minute talk.
- [`docs/GAMMA_PROMPT.md`](docs/GAMMA_PROMPT.md) — copy/paste prompt for Gamma.app with slide content and notes.
