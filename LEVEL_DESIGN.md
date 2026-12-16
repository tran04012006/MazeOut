# MazeOut Level Design

All values are provisional targets for play testing. Board sizes are columns × rows. Dependency depth counts links in the longest chain of required exits. An initially available move is an arrow that can exit from the starting board.

## Visual style for every level

Use **Open Lanes** in [levels.json](levels/levels.json) as the visual reference for every new board.

- Keep the pale dotted background, two-tone MazeOut title and rounded white board. The square grid guides placement and input but stays invisible.
- Draw each arrow as one continuous near-black line with a rounded tail and a filled triangular head. Use the same stroke width and head proportions relative to a cell in every level. Reserve the small countdown badge for Bomb Arrows and temporary colors for feedback.
- Mix straight runs, L-shapes, U-turns and longer paths with several right-angle bends. Fill the board with interlocking paths while leaving visible white space between neighboring lines. Use single-cell arrows sparingly.
- List every occupied cell from head to tail, including the cells between turns. Align the head with the final straight run toward the exit. For example, a right-facing L can use `[[3, 1], [2, 1], [1, 1], [1, 2], [1, 3]]`.
- Vary the paths and blockers to increase difficulty. Keep the shared appearance in [renderer.js](src/renderer.js) and [style.css](style.css) across all level IDs.

## Level progression

- **Level 1 — Open Lanes**
  - Read the head direction and clear a blocker. Place outward-facing arrows near the edges, with two arrows each waiting behind a single blocker.
  - **Board** 8 × 6 with 5 arrows, one straight and four with right-angle bends.
  - **Dependency depth** 1 · **Initial moves** 3 · **Time limit** 45 s

- **Level 2 — First Turn**
  - Predict how a bent arrow follows its head. Make a pair of L-shaped arrows open two short exit sequences through the center.
  - **Board** 9 × 7 with 8 arrows. Frame the two central L-shapes with straight runs and U-turns.
  - **Dependency depth** 2 · **Initial moves** 2 · **Time limit** 55 s

- **Level 3 — Crossing Lanes**
  - Recognize when an exit needs two lanes cleared. Start with two separate routes that converge on one arrow with two bends.
  - **Board** 10 × 8 with 12 arrows. Weave straight and bent paths around the central two-bend arrow.
  - **Dependency depth** 3 · **Initial moves** 2 · **Time limit** 70 s

- **Level 4 — Narrow Passages**
  - Trace several blockers in sequence and spot independent exits. Weave two chains through adjacent corridors and make one exit open a path in each corridor.
  - Introduce Bomb Arrows with individual countdowns.
    Players must prioritize their removal to avoid losing hearts.
  - **Board** 11 × 9 with 16 arrows. Alternate long corridors with short turns and leave room around bomb badges.
  - **Dependency depth** 5 · **Initial moves** 2 · **Time limit** 85 s

- **Level 5 — Center Release**
  - Find a single opening move and track the exits it unlocks under time pressure. Use a central blocker to split the puzzle into chains aimed at different edges, with a final arrow that needs both chains cleared.
  - **Board** 12 × 10 with 21 arrows. Wrap long paths around the center and use shorter arrows near the exits.
  - **Dependency depth** 7 · **Initial moves** 1 · **Time limit** 100 s

## Level checks

Compare each new board with Open Lanes at desktop and phone sizes. Check that cells stay square, each path can be traced from tail to head, and neighboring strokes, arrowheads and countdowns remain distinct.

For each drafted board, check that arrow shapes are contiguous, in bounds, and free of overlap. Use the shared gameplay logic to enumerate legal starting exits and find a complete removal sequence. Validate the head's exit path and self-collision using the shared snake-like movement rules. Free all occupied cells immediately when a move is accepted. Replay the solution and confirm the initial move count and longest required dependency chain. During play testing, verify that players can finish before the timer expires, including the final exit animation, without using Continue. Adjust the provisional targets based on those results.
