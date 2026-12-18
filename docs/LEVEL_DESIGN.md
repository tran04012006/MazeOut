# MazeOut Level Design

All values are provisional targets for play testing. Board sizes are columns × rows. Dependency depth counts links in the longest chain of required exits. An initially available move is an arrow that can exit from the starting board.

## Visual style for every level

Use **Open Lanes** in [levels.json](../levels/levels.json) as the visual reference for every new board.

- Keep the pale dotted background, two-tone MazeOut title and rounded white board. The square grid guides placement and input but stays invisible.
- Draw each arrow as one continuous near-black line with a rounded tail and a filled triangular head. Use the same stroke width and head proportions relative to a cell in every level. Reserve the small countdown badge for Bomb Arrows and temporary colors for feedback.
- Mix straight runs, L-shapes, U-turns and longer paths with several right-angle bends. Fill the board with interlocking paths while leaving visible white space between neighboring lines. Use single-cell arrows sparingly.
- List every occupied cell from head to tail, including the cells between turns. Align the head with the final straight run toward the exit. For example, a right-facing L can use `[[3, 1], [2, 1], [1, 1], [1, 2], [1, 3]]`.
- Vary the paths and blockers to increase difficulty. Keep the shared appearance in [renderer.js](../src/renderer.js) and [style.css](../styles/style.css) across all level IDs.

- Mark Soulmate Arrows with small heart symbols at
  their tails, connected by a thin red thread.
- Render the connecting thread behind arrow strokes.
- Highlight both partners when either arrow is hovered
  or pressed.
- Keep the connection visible without obscuring
  neighboring arrows or countdown badges.
- Fade out the connecting thread when both partners exit.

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
  - Trace several blockers in sequence and spot independent exits. Weave two chains through adjacent corridors and make one exit open a path in each corridor.
  - Introduce Bomb Arrows with individual countdowns.
    Players must prioritize their removal to avoid losing hearts.
  - **Board** 11 × 9 with 16 arrows. Alternate long corridors with short turns and leave room around bomb badges.
  - **Dependency depth** 5 · **Initial moves** 2 · **Time limit** 85 s

- **Level 4 — Soulmate Connection**
  - Introduce Soulmate Arrows that require players to
    consider two exit paths simultaneously.
  - Connect each Soulmate pair using two small hearts
    linked by a thin red thread.
  - Place the first pair close together to introduce
    the mechanic naturally.
  - Place the second pair farther apart, with separate
    blockers that must be removed before both arrows
    can escape.
  - Encourage players to trace dependencies across
    different regions of the board.
  - Exclude Bomb Arrows so players can focus on
    understanding the new mechanic.
  - **Board** 12 × 9 with 18 arrows.
  - **Normal Arrows** 14
  - **Soulmate Arrows** 4 (2 pairs)
  - **Bomb Arrows** 0
  - **Dependency depth** 6 · **Initial moves** 2 · **Time limit** 100 s

- **Level 5 — Center Release**
  - Combine Normal Arrows, Bomb Arrows and Soulmate
    Arrows into the final challenge.
  - Find a single opening move and track the exits
    it unlocks under time pressure.
  - Place Soulmate pairs across different regions
    of the board to create interconnected dependencies.
  - Require players to prioritize Bomb Arrows while
    preparing clear paths for Soulmate pairs.
  - Use a central blocker to divide the puzzle into
    multiple dependency chains.
  - Design the final Soulmate pair so that both chains
    must be cleared before the pair can escape.
  - Wrap long paths around the center and use shorter
    arrows near the exits.
  - Ensure all Bomb Arrows can be removed before their
    countdowns expire without sacrificing hearts.
  - **Board** 13 × 9 with 21 arrows.
  - **Normal Arrows** 12
  - **Soulmate Arrows** 6 (3 pairs)
  - **Bomb Arrows** 3
  - **Dependency depth** 8 · **Initial moves** 1 · **Time limit** 120 s

## Level checks

Compare each new board with Open Lanes at desktop and phone sizes. Check that cells stay square, each path can be traced from tail to head, and neighboring strokes, arrowheads and countdowns remain distinct.

For each drafted board, check that arrow shapes are contiguous, in bounds, and free of overlap. Use the shared gameplay logic to enumerate legal starting exits and find a complete removal sequence. Validate the head's exit path and self-collision using the shared snake-like movement rules. Free all occupied cells immediately when a move is accepted. Replay the solution and confirm the initial move count and longest required dependency chain. During play testing, verify that players can finish before the timer expires, including the final exit animation, without using Continue. Adjust the provisional targets based on those results.

### Soulmate Arrow Validation

- Every Soulmate pair must contain exactly two arrows.
- Reject missing, duplicated or invalid partner references.
- Validate both exit paths before accepting a paired move.
- Ensure neither partner permanently blocks the other.
- Treat a successful paired exit as one logical move
  when calculating initial moves and dependency depth.
- Verify that no circular dependencies prevent completion.
- Ensure the solver reuses the shared Soulmate gameplay rules.
- Confirm that every level has a solution without
  losing hearts or using Continue.

## Soulmate Arrow Rules

- Each Soulmate Arrow belongs to exactly one pair.
- Selecting either partner attempts to release both.
- Both arrows must have clear exit paths simultaneously.
- Evaluate both paths against the same board state
  before removing either arrow.
- If both paths are clear, both arrows exit simultaneously.
- If either path is blocked, neither arrow moves and
  the player loses exactly one heart.
- Highlight both partners and indicate the blocked path
  when an invalid move occurs.
- Release all occupied cells immediately when the
  paired move is accepted.
- A Soulmate pair counts as one logical move.
- Soulmate Arrows cannot also be Bomb Arrows.
