# MazeOut Level Design

All values are provisional targets for play testing. Board sizes are columns × rows. Dependency depth counts links in the longest chain of required exits. An initially available move is an arrow that can exit from the starting board.

- **Level 1 — Open Lanes**
  - Read the head direction and clear a blocker. Place outward-facing arrows near the edges, with two arrows each waiting behind a single blocker.
  - **Board** 4 × 4 with 5 single-cell arrows.
  - **Dependency depth** 1 · **Initial moves** 3 · **Time limit** 45 s

- **Level 2 — First Turn**
  - Predict how a bent arrow follows its head. Make a pair of L-shaped arrows open two short exit sequences through the center.
  - **Board** 5 × 5 with 8 arrows, mostly single-cell or short straight shapes, including 2 L-shapes.
  - **Dependency depth** 2 · **Initial moves** 2 · **Time limit** 55 s

- **Level 3 — Crossing Lanes**
  - Recognize when an exit needs two lanes cleared. Start with two separate routes that converge on one arrow with two bends.
  - **Board** 6 × 6 with 12 arrows, a mix of straight and L-shaped arrows with 1 two-bend arrow.
  - **Dependency depth** 3 · **Initial moves** 2 · **Time limit** 70 s

- **Level 4 — Narrow Passages**
  - Trace several blockers in sequence and spot independent exits. Weave two chains through adjacent corridors and make one exit open a path in each corridor.
  - Introduce Bomb Arrows with individual countdowns.
    Players must prioritize their removal to avoid losing hearts.
  - **Board** 7 × 7 with 16 arrows, including several L-shaped and multiple-bend arrows.
  - **Dependency depth** 5 · **Initial moves** 2 · **Time limit** 85 s

- **Level 5 — Center Release**
  - Find a single opening move and track the exits it unlocks under time pressure. Use a central blocker to split the puzzle into chains aimed at different edges, with a final arrow that needs both chains cleared.
  - **Board** 8 × 8 with 21 arrows, including several long arrows with multiple bends.
  - **Dependency depth** 7 · **Initial moves** 1 · **Time limit** 100 s

## Solvability validation

For each drafted board, check that arrow shapes are contiguous, in bounds, and free of overlap. Use the shared gameplay logic to enumerate legal starting exits and find a complete removal sequence. Validate the head's exit path and self-collision using the shared snake-like movement rules. Free all occupied cells immediately when a move is accepted. Replay the solution and confirm the initial move count and longest required dependency chain. During play testing, verify that players can finish before the timer expires, including the final exit animation, without using Continue. Adjust the provisional targets based on those results.
