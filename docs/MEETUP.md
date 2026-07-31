# Meetup package

## Recommended title

**Undo Isn’t the Opposite of Do: Designing History for Async React**

This is the strongest option because it is memorable, hints at the central insight, and stays broader than the original Lineage implementation.

## Other title options

1. **What Does One Click Undo? From Snapshots to Transactional Replay**
2. **Ctrl+Z at Scale: Undo/Redo for Async, Stateful UIs**
3. **Replaying Intent: Undo/Redo for Overlapping Async Work**
4. **Beyond Command+Z: Semantic Undo with Transactions and Replay**
5. **Time Travel Without a Time Machine: Building Bounded Undo/Redo**
6. **Snapshots, Commands, and Races: The Road to Semantic Undo**
7. **Undo/Redo Is a Product Model, Not a Stack**

If the meetup audience is mostly React engineers, use the recommended title. For a broader architecture audience, use **What Does One Click Undo?**

## Abstract

Undo looks like a stack—until one click starts several state changes, waits on the network, overlaps another click, and touches data too large to snapshot repeatedly. In this live-coded talk, we will build Undo/Redo for a React 19 drag-and-drop dashboard and deliberately pass through four attractive designs: full snapshots, Immer patches, and commands with explicit inverse behavior, before arriving at a transactional, forward-only replay model. Along the way we will make the failures visible: memory growth, history polluted by internal mutations, non-serializable commands, late async completions, and ambiguous batching. We will finish with semantic events, transaction IDs assigned at intent time, atomic publication, closure-free snapshots, and a rolling checkpoint that bounds memory. The goal is not to prescribe one pattern, but to give you a practical way to choose the unit your users actually expect Undo to reverse.

## Short abstract (event forms)

Undo is easy when every action is synchronous and state is small. Real interfaces are neither. Through a React 19 drag-and-drop dashboard, we will live-code snapshots, Immer patches, commands, and finally a transactional forward-replay model. We will see how memory, async races, serialization, and grouping force the most important design decision: define Undo around user intent, not individual state mutations.

## Audience

Frontend and full-stack engineers who build interactive React applications. Familiarity with React state is enough; no Lineage, Zustand, or event-sourcing experience is required.

## What attendees will learn

- How to define an undo unit in product language before choosing a state pattern.
- Why snapshots, patches, and inverse commands fail under different constraints.
- How transaction identity resolves overlapping async work without timing heuristics.
- How closure-free event snapshots make deterministic replay possible.
- How a rolling checkpoint bounds history memory without maintaining inverse logic.
- Where this hybrid is useful—and where a simpler stack is the better choice.

## 30-minute run of show

| Time | Topic | Demo branch | Outcome |
|---|---|---|---|
| 00:00–01:15 | Hook: Undo is not the opposite of Do | — | Establish the paradox. |
| 01:15–03:15 | Palate Board domain | `01-skeleton` | Show DnD, delayed query, and optimistic preference action. |
| 03:15–05:00 | What should one click undo? | `01-skeleton` | Separate state mutation from user intent. |
| 05:00–06:30 | The design space | — | Memento → patches → command → semantic replay. |
| 06:30–09:30 | Full snapshots | `02-snapshots` | Simple API; unbounded graph-size multiplier. |
| 09:30–12:00 | Immer patches | `03-immer-patches` | Compact structural history; wrong granularity. |
| 12:00–15:00 | Command pattern | `04-command-pattern` | Semantic names; inverse and serialization friction. |
| 15:00–18:00 | The overlap race | `04-command-pattern` | A-start, B-start, B-finish, A-finish. |
| 18:00–20:30 | Identity before timing | — | Transaction IDs are assigned when intent begins. |
| 20:30–24:00 | Checkpointed forward replay | `05-transactional-events` | Event contract, grouping, get-by-tx, Undo by rebuild. |
| 24:00–26:00 | Optimistic UI, atomic state | `05-transactional-events` | Immediate overlay; one committed publication. |
| 26:00–27:30 | Bounded memory | `05-transactional-events` | Fold overflow into rolling checkpoint. |
| 27:30–29:00 | Tradeoffs and fit | — | Explicit tracking and replay cost are intentional. |
| 29:00–30:00 | Three rules to take home | — | Intent, identity, deterministic replay. |

## The central sentence

> Undo should reverse one user intent, even when that intent becomes several interleaved state mutations.

## Pattern comparison

| Pattern | What it stores | Best quality | Failure exposed in this talk |
|---|---|---|---|
| Full snapshots / Memento | Complete prior states | Extremely simple Undo | Memory scales as state size × history depth. |
| Immer patches | Forward and inverse structural diffs | Smaller payloads | Structural paths do not define semantic undo units. |
| Command | `execute()` and `undo()` behavior | Explicit operation names | Inverse logic, closure capture, serialization, and async races. |
| Checkpointed forward replay | One base snapshot + bounded semantic events | Intent-level history without inverse functions | Requires explicit instrumentation and deterministic handlers; replay costs grow with the bounded window. |

## Naming the final model

Use **checkpointed forward-command replay** when describing the production-inspired architecture. It is influenced by event sourcing, but it is not full event sourcing: the log is client-side, bounded, selective, and used to reconstruct UI state inside an undo window.

## Research grounding

This talk distills the two supplied research artifacts and the implementation patterns in:

- `UndoRedo-on-Lineage (2).pdf` — engineering-weekly narrative and diagrams.
- `Undo-Redo June2026.pdf` — high-level research summary and production architecture.
- `packages/reactflow-v2/src/flow-graph/events/core/event.factory.ts` — typed emission contract and emit-time transaction identity.
- `packages/reactflow-v2/src/flow-graph/events/core/event.builder.ts` — typed event registry.
- `packages/reactflow-v2/src/flow-graph/events/flow-graph.event-store.ts` — checkpoint, grouped history, Undo/Redo replay, and compaction.

The demo intentionally uses a small, independent domain so attendees can reuse the ideas without understanding Matia’s Lineage graph.
