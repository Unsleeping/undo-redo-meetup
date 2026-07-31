# Speaker notes — 14 slides / 30 minutes

## 1. Undo isn’t the opposite of Do — 00:00–01:15

Open with: “What does Ctrl+Z reverse?” Pause. “The last state change? The last request? Or the thing the user believes they just did?”

Undo appears to be a stack problem. In production it became a product-modeling problem because one visible action expanded into multiple async mutations. The talk is a guided failure story: each design is reasonable, and each teaches us which constraint we had not modeled yet.

## 2. Meet Palate Board — 01:15–03:15

Switch to `01-skeleton`. Drag Maya into Curious, expand the card, wait for TanStack Query, then add Ramen.

Call out three clocks: immediate drag state, delayed preference query, and delayed preference persistence. React 19 shows the optimistic chip immediately through `useOptimistic` inside a transition. The Undo button is disabled.

Do not explain the final architecture yet. Let the audience feel that this tiny app is already enough to make history ambiguous.

## 3. The real requirement: one user intent — 03:15–05:00

Use the three candidate units on the slide: mutation, async phase, intent.

The user says “add Ramen,” not “set loading true, add an array item, wait, then set loading false.” Undoing only the spinner is nonsense. Undoing every store mutation turns internal mechanics into visible history.

Key line: “Before choosing a pattern, name the noun that goes on the Undo menu.” Here it should say “Undo Add Ramen,” not “Undo preferencesByUser replacement.”

## 4. Four attractive answers — 05:00–06:30

Introduce the ladder, not as a ranking but as successive constraint discovery:

- Snapshot: save states.
- Patch: save structural differences.
- Command: save forward and inverse behavior.
- Semantic replay: save forward intent and rebuild.

Mention that the original research also evaluated Zundo and Travels/Mutative. The talk uses the underlying ideas rather than requiring those libraries.

## 5. Snapshot: correct, simple, expensive — 06:30–09:30

Switch to `02-snapshots`. Show `recordSnapshot`. Make several moves.

The benefit is real: code is tiny, Undo is constant-time, and it is often the right answer for small serializable state. Then point to the projection: 1 MB × 100 snapshots is ~100 MB; deep graph reveals can grow snapshots further. Derived or non-serializable infrastructure also does not belong in every history entry.

Do not say snapshots are bad. Say the cost function did not match a large graph.

## 6. Immer patches: smaller, still structural — 09:30–12:00

Switch to `03-immer-patches`. Open a card and wait. History changes even though the user only inspected data.

Show the structural paths. Patches efficiently answer “what bytes changed?” They do not answer “which changes are one intent?” Async phases can create several patches, and automatic capture happily records UI mechanics.

Key line: “Compression and semantics are different axes.”

## 7. Commands: semantics with a second implementation — 12:00–15:00

Switch to `04-command-pattern`. Show `execute` and `undo` together.

Commands restore names and explicit control, but every feature now owns an inverse. That inverse must be correct after arbitrary later operations and through repeated Undo/Redo sequences. Functions and closures do not serialize; `JSON.stringify` drops the behavior.

Run the async race: add Ramen, Undo immediately, wait. The request finishes after the UI command has left history. The command stack reversed local state, not the external work already in flight.

## 8. Async work interleaves — 15:00–18:00

Show the timeline:

1. A starts.
2. B starts.
3. B finishes.
4. A finishes.

Ask: “If batching means start recording now and stop later, which batch owns A’s late completion?” Timing cannot identify causality. Serializing every operation could avoid overlap but adds latency, head-of-line blocking, and does not express that A and B are independent.

The problem is identity, not merely order.

## 9. Assign identity when intent starts — 18:00–20:30

Give each click a stable transaction ID before awaiting anything. Every later phase carries that ID. Interleaving no longer matters because membership is explicit.

Explain composition: a child flow can create its own transaction or inherit its parent’s ID. This is not a database transaction and not true nested transactions; it is composition by shared identity.

The history stack stores transaction groups—semantic undo units—not raw events.

## 10. Checkpointed forward replay — 20:30–24:00

Switch to `05-transactional-events`. Walk through `createEventType`, `beginTransaction`, `stageEvent`, `commitTransaction`, and `getEventsByTransactionId`.

Handlers are static and closure-free. Runtime values are copied into the snapshot at emission time. The same forward path applies an event initially and during replay.

Undo removes the latest transaction, moves it to Redo, and derives state from the base checkpoint plus remaining events. There is no inverse per operation.

Use the phrase carefully: “checkpointed forward-command replay,” influenced by event sourcing but bounded and client-side.

## 11. Optimistic interaction, atomic commit — 24:00–26:00

Start a preference update. The optimistic chip appears immediately through React 19’s `useOptimistic`; this is temporary interaction feedback. Meanwhile, loading-on, preference-added, and loading-off events stage under one ID.

The committed board state publishes once after the group finishes. The user never observes the internal half-applied state, yet the UI remains responsive.

After completion point to “3 events, one undo step.” Undo once. Ramen disappears; Maya stays on the board.

## 12. Bounded history through a rolling checkpoint — 26:00–27:30

Show the equation:

`current state = base checkpoint + replay(remaining transaction history)`

When history exceeds its limit, execute the oldest transaction into `baseSnapshot` and remove it from the undoable window. Memory is bounded by one checkpoint plus a fixed event window.

Tradeoff: old actions are no longer undoable, and replay cost is proportional to the bounded window. Both are explicit product choices.

## 13. When this model fits — 27:30–29:00

Use it when state is large, meaningful actions are selective, async phases overlap, inverse logic is expensive, and deterministic forward operations already exist.

Prefer snapshots when state is small and serializable. Prefer patches when structural time travel is the product. Prefer commands when inverses are natural and external side effects are controlled.

Costs of the final model: explicit event instrumentation, snapshot discipline, transaction cancellation/lifecycle rules, replay performance, and schema evolution if events persist across versions.

## 14. Three rules to take home — 29:00–30:00

End with:

1. Define Undo in the user’s language.
2. Give async intent an identity before work overlaps.
3. Replay deterministic forward behavior from a bounded anchor.

Closing line: “The stack was the easy part. The architecture became clear only when we decided what one click meant.”

Invite questions about cases where the audience’s undo unit crosses network or component boundaries.
