# Live-coding runbook

## Before the room opens

```bash
cd ~/Desktop/undo-redo-meetup
pnpm install
pnpm dev
```

Use a 1440×900 browser window at 100% zoom. Keep these files open in the editor:

- `src/history/useHistory.ts`
- `src/history/eventStore.ts`
- `src/App.tsx`
- `src/domain.ts`

Pre-run the full safety check:

```bash
pnpm test
pnpm build
git status --short
```

## Stage 1 — establish the domain

```bash
git switch 01-skeleton
```

Demo actions:

1. Drag Maya from the sidebar into **Curious**.
2. Expand Maya’s card. Let the spinner remain visible for a beat.
3. Add Ramen. Point to the optimistic chip and `transition pending` label.
4. Point to disabled Undo and Redo.

Say: “One click has already crossed local UI, query hydration, optimistic state, and a delayed persistence boundary. Which of those should Undo reverse?”

Code focus: `src/history/useHistory.ts`. The UI already routes operations through one adapter, but there is no history policy.

## Stage 2 — snapshots

```bash
git switch 02-snapshots
```

Code focus: `src/history/snapshotHistory.ts`.

Live-code or reveal these three lines conceptually:

```ts
past: [...timeline.past, { title, state: timeline.present }]
present: entry.state
future: [{ title: entry.title, state: timeline.present }, ...timeline.future]
```

Make several card moves and point at the Stored meter and 5 MB projection. Use the production-inspired calculation: a 1 MB graph × 100 states is already ~100 MB, before a reveal makes the graph larger.

Transition: “Memento answers how to restore state. It does not answer whether keeping that state is affordable.”

## Stage 3 — Immer patches

```bash
git switch 03-immer-patches
```

Code focus: `src/history/patchHistory.ts`.

Open a card without moving it. After its query resolves, show that history depth increased because hydration produced patches. Read the paths in the inspector.

Say: “The patch knows `/preferencesByUser`; it does not know whether this was a user decision, a loading phase, or query plumbing.”

Transition: “Smaller history is useful. It still speaks the language of structure, not intent.”

## Stage 4 — commands

```bash
git switch 04-command-pattern
```

Code focus: `src/history/commandHistory.ts`.

Show a command’s `execute` and `undo`. Then run the race:

1. Expand Maya.
2. Add Ramen.
3. Immediately click Undo before the request finishes.
4. Wait for the warning that the request completed after its command was undone.

Then show:

```ts
JSON.parse(JSON.stringify(command)).execute // undefined
```

Say: “Commands recover semantics, but every new operation owns two behaviors, and the inverse runs against whatever state exists later.”

Transition: “Keep the useful half: a forward semantic operation. Remove the per-command inverse.”

## Stage 5 — transactional forward replay

```bash
git switch 05-transactional-events
```

Code tour, in order:

1. `createEventType` — kind, title, transaction ID, serializable snapshot, static `execute(state, snapshot)`.
2. `beginTransaction` — reserve identity and a start-time ordinal before async work races.
3. `stageEvent` — attach phases by ID, not by “whatever happened next.”
4. `commitTransaction` — publish the complete group once and clear Redo.
5. `getEventsByTransactionId` — retrieve the semantic unit directly.
6. `undoEventTransaction` — pop one transaction and replay remaining events from the checkpoint.
7. The compaction loop — fold the oldest entry into `baseSnapshot` when the limit is exceeded.

Demo actions:

1. Put Maya and Omar on the board.
2. Expand both cards.
3. Start a preference update on each card in quick succession.
4. While pending, show that each card has an optimistic overlay but history has not published partial loading events.
5. After completion, show **3 events, one undo step**.
6. Undo once: one preference intent disappears while the person remains in the lane.

Say: “The optimistic overlay belongs to interaction feedback. The committed store still moves atomically from one valid state to another.”

## Checkpoint mini-demo

The history limit is 8 in `useHistory.ts`. Make nine or more moves. The undo depth stays bounded while “old transactions folded into the rolling checkpoint” increases.

Equation to write on screen:

```text
current state = base checkpoint + replay(remaining transaction history)
```

## Diff commands if you prefer code review over typing

```bash
git diff 01-skeleton..02-snapshots -- src/history
git diff 02-snapshots..03-immer-patches -- src/history
git diff 03-immer-patches..04-command-pattern -- src/history
git diff 04-command-pattern..05-transactional-events -- src/history src/domain.ts
```

## Recovery plan

- If the network simulation feels slow, that is part of the story; narrate the pending state.
- If drag-and-drop is awkward on the projector, resize to at least 1180 px wide and retry from the avatar/drag handle.
- If live coding runs long, skip typing and use the prepared diffs above.
- Keep a second terminal on `05-transactional-events` so the final architecture is one command away.
- Do not call the final design “event sourcing” without qualification. Say “a client-side, bounded, selective replay log.”
