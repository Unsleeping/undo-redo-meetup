# Gamma.app prompt

Copy everything below the line into Gamma. Attach one clean screenshot of the Palate Board final branch if available. Ask Gamma to keep the speaker notes; do not let it replace them with slide text.

---

Create a polished 16:9 technical meetup presentation for a 30-minute talk.

Title: **Undo Isn’t the Opposite of Do: Designing History for Async React**

Subtitle: **From snapshots and patches to transactional forward replay**

Presenter: **Alexander Mandrov, Senior Software Engineer at Matia**

Audience: frontend and full-stack engineers familiar with React state. They do not know Matia’s Lineage codebase.

Core thesis: **Undo should reverse one user intent, even when that intent becomes several interleaved state mutations.**

Tone and design:

- Editorial, technically rigorous, and visually calm—not a generic startup pitch deck.
- Warm off-white background, near-black/navy surfaces, coral accent for failure/risk, indigo for async work, and green for committed state.
- Use Manrope or a similar geometric sans for headings and a restrained monospace for code and event IDs.
- Use generous whitespace, large type, and no more than one primary idea per slide.
- Prefer diagrams, timelines, state cards, and compact code excerpts over bullets.
- For architecture diagrams, use a lightly hand-drawn/Excalidraw feel with crisp labels.
- Avoid decorative stock photography, 3D art, gradients, and fake UI screenshots.
- Do not claim this is full event sourcing. Call it **checkpointed forward-command replay**: a bounded, selective, client-side replay log.
- Keep code snippets exact and short. Do not invent APIs or performance numbers.
- Put the detailed talk track in speaker notes, not on the slide.

Build exactly 14 slides:

### Slide 1 — Undo isn’t the opposite of Do

Visual: one large question—“What does Ctrl+Z reverse?”—with three small answers fading behind it: state change, request, user intent.

Minimal slide copy: title, subtitle, presenter.

Speaker notes: Open with “What does Ctrl+Z reverse? The last state change? The last request? Or the thing the user believes they just did?” Explain that the stack is easy; defining the undo unit is the architectural problem. Say this is a guided failure story through several reasonable designs.

### Slide 2 — Meet Palate Board

Visual: screenshot or faithful schematic of a user sidebar and four board lanes: Curious, Planning, Tasting, Favorite. A user card has a collapsed food-preference accordion.

Small labels: drag-and-drop; TanStack Query; React 19 optimistic action; simulated 420–2,300 ms latency.

Speaker notes: Demo branch `01-skeleton`. Drag Maya, expand preferences, add Ramen. Call out immediate drag state, delayed query, and delayed persistence. Undo is disabled.

### Slide 3 — One click, several mutations

Visual: horizontal sequence labeled one user intent: click Add Ramen → loading on → optimistic chip → request → preference committed → loading off. Draw one dashed bracket around the whole sequence.

Headline: “The undo unit is user intent—not store mutation.”

Speaker notes: The user says “add Ramen,” not “set loading true.” Internal mechanics must not become separate undo steps. Before choosing a pattern, name the noun that appears after “Undo.”

### Slide 4 — Four attractive answers

Visual: a progression with four cards: Full snapshot → Immer patches → Command execute/undo → Semantic forward replay. Under each, one promise and one question mark.

Speaker notes: These are successive constraint discoveries, not a ranking. Mention that the broader research also evaluated Zundo and Travels/Mutative.

### Slide 5 — Snapshot: correct, simple, expensive

Visual: repeated copies of a board/graph state filling a memory bar. Use the example “1 MB × 100 states ≈ 100 MB,” then show graph growth making later snapshots larger.

Code excerpt:

```ts
past: [...past, present]
present: past.at(-1)
```

Speaker notes: Demo branch `02-snapshots`. Emphasize that snapshots are often correct for small serializable state. They did not fit a large graph with derived infrastructure.

### Slide 6 — Patches compress structure, not meaning

Visual: small JSON patch cards such as `/preferencesByUser/maya`, `/hydratedUsers/0`, and `/orderByLane/curious`. Put a red circle around the hydration patch with the label “Why is opening an accordion undoable?”

Speaker notes: Demo `03-immer-patches`. Opening a card changes history because query hydration mutated the store. Key line: “Compression and semantics are different axes.”

### Slide 7 — Commands restore intent—and double behavior

Visual: a command card split in two: `execute()` on the left, `undo()` on the right. Around it show three friction labels: inverse correctness, closure capture, serialization.

Code excerpt:

```ts
JSON.parse(JSON.stringify(command)).undo // undefined
```

Speaker notes: Demo `04-command-pattern`. Show execute and undo. Add Ramen and immediately Undo. The request can finish after the command leaves history. Every feature owns two behaviors that must remain correct through arbitrary sequences.

### Slide 8 — Async work does not stay in a batch-shaped box

Visual: two colored swimlanes, A and B. Timeline order: A starts, B starts, B finishes, A finishes. Show that a start/stop recording window cannot tell which completion belongs where.

Headline: “This is an identity problem, not only an ordering problem.”

Speaker notes: Serializing all work causes head-of-line blocking and still does not express independence. Timing heuristics cannot recover causality.

### Slide 9 — Identity before timing

Visual: each intent receives a transaction ID at the left edge of the timeline: `preference-a12f`, `preference-b91c`. Interleaved child events carry matching colored ID tags and regroup correctly on the right.

Small side diagram: child flow either creates its own ID or inherits the parent ID.

Speaker notes: IDs are assigned when intent begins, before awaiting. This is transaction composition by shared identity, not a database transaction or true nesting. History stores transaction groups.

### Slide 10 — Checkpointed forward replay

Visual: base checkpoint block + bounded row of transaction groups → replay arrow → current state. Undo removes the last group and replays the remainder.

Code excerpt:

```ts
const rebuild = history
  .flatMap(tx => tx.events)
  .reduce(executeEvent, baseSnapshot)
```

Speaker notes: Demo `05-transactional-events`. Tour `createEventType`, `beginTransaction`, `stageEvent`, `commitTransaction`, `getEventsByTransactionId`, and Undo. Handlers are static, closure-free, and snapshot-driven. Keep forward behavior; remove per-command inverse logic.

### Slide 11 — Optimistic interaction, atomic state

Visual: two layers. Top layer “temporary UI overlay” shows a Ramen chip immediately. Bottom layer “committed board state” remains stable while three events stage, then changes once. After commit show “3 events → 1 undo step.”

Speaker notes: React 19 `useOptimistic` inside a transition makes feedback immediate. Loading-on, preference-added, and loading-off events remain staged. Committed state publishes once after the group finishes. Undo once removes Ramen while Maya remains on the board.

### Slide 12 — Bound memory with a rolling checkpoint

Visual: history window of eight groups. A ninth group pushes the oldest into the base checkpoint. Label the equation: `current = checkpoint + replay(window)`.

Speaker notes: Memory is one base snapshot plus a fixed event window. Old actions leave the undoable window. Replay cost is proportional to that bounded window; both are explicit product choices.

### Slide 13 — Choose by constraint, not fashion

Visual: a clean 4-column comparison matrix.

Rows:

- Full snapshots — best for small serializable state; cost is state size × depth.
- Patches — best for structural time travel; lack semantic units.
- Commands — best when inverses are natural; cost is inverse ownership and serialization.
- Checkpointed replay — best for large selective state and overlapping async intent; cost is explicit instrumentation and deterministic replay discipline.

Speaker notes: State that the final model is not universally better. Mention transaction cancellation, event schema evolution, and replay performance as remaining design work.

### Slide 14 — Three rules to take home

Visual: three large numbered statements.

1. Define Undo in the user’s language.
2. Give async intent an identity before work overlaps.
3. Replay deterministic forward behavior from a bounded anchor.

Closing line on slide: “The stack was the easy part.”

Speaker notes: Restate the three rules. Close with: “The architecture became clear only when we decided what one click meant.” Invite questions about undo units that cross network or component boundaries.

Final output requirements:

- Preserve the exact 14-slide order.
- Include speaker notes for every slide.
- Keep presentation time at 30 minutes using the notes above.
- Do not add an agenda slide, thank-you slide, or bibliography slide.
- Do not place paragraphs on slides; move explanatory text into notes.
- Use syntax-highlighted TypeScript for code.
- Leave a clear screenshot placeholder on Slide 2 if no screenshot is attached.
