# Task Decomposition

## Phase 0 — Gameplay Analysis
- [x] Identify core mechanics
- [x] Document observed rules (pending a playable build or reference material)
- [x] Create GAME_RULES.md based on Maze out
- [x] Define win and lose conditions
- [x] Define project scope

## Phase 1 — Project Setup
- [ ] Initialize repository
- [ ] Create project structure
- [ ] Configure ES modules
- [ ] Create basic HTML and CSS
- [ ] Configure test command

## Phase 2 — Level Data
- [ ] Define JSON schema for arrow shapes, directions, and level time limits
- [ ] Implement level loading
- [ ] Validate level configuration
- [ ] Support dynamic level count

## Phase 3 — Core Game Logic
- [ ] Define game state
- [ ] Implement grid representation
- [ ] Implement movement validation for arrows spanning one or more cells
- [ ] Implement state transitions
- [ ] Write unit tests

## Phase 4 — Canvas Rendering
- [ ] Render the board
- [ ] Render original puzzle pieces
- [ ] Support responsive canvas
- [ ] Support high-DPI displays

## Phase 5 — Input and Interaction
- [ ] Implement pointer events
- [ ] Convert screen coordinates to grid coordinates
- [ ] Handle valid interactions
- [ ] Handle invalid interactions

## Phase 6 — Game Flow
- [ ] Implement win condition
- [ ] Implement heart loss and the countdown
- [ ] Implement out-of-hearts and timeout dialogs with Continue
- [ ] Implement restart
- [ ] Implement next level
- [ ] Implement final completion state

## Phase 7 — Animation and Feedback
- [ ] Implement concurrent arrow exit animations
- [ ] Implement invalid move feedback
- [ ] Prevent repeated input on animating arrows and disable board input during outcome dialogs
- [ ] Improve interaction smoothness

## Phase 8 — Level Solver
- [ ] Implement solvability checker
- [ ] Reuse existing game rules
- [ ] Return a solution sequence when available
- [ ] Test solvable and unsolvable configurations

## Phase 9 — Level Design
- [ ] Create five original levels
- [ ] Increase difficulty progressively
- [ ] Validate all levels
- [ ] Playtest all levels
- [ ] Verify adding a sixth level without code changes

## Phase 10 — Testing
- [ ] Test edge cases
- [ ] Test restart consistency
- [ ] Test desktop and mobile layouts
- [ ] Test rapid input
- [ ] Test all five levels

## Phase 11 — Deployment
- [ ] Prepare GitHub Pages
- [ ] Verify relative asset paths
- [ ] Verify production gameplay

## Phase 12 — Submission
- [ ] Complete one-page README
- [ ] Review AI usage log
- [ ] Verify public repository
- [ ] Verify playable link
- [ ] Record optional demo video
