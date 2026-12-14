# Melee — Kiri-ai CLI Rework Spec

## Problem Statement

The repository currently holds early JavaScript concept scripts (`GameState.mjs`, `resolver.mjs`, `StringViewer.mjs`, `plays.mjs`) that only render a static 5-space board and prototype a fragment of movement priority. There is no playable duel loop, no attack or special-attack resolution, no hand/set-aside card economy, no AI opponent, and no automated test suite. Players cannot play a complete Kiri-ai-inspired duel in the terminal or run headless AI simulations.

## Solution

Rework the repository into a clean TypeScript CLI application and domain engine that faithfully implements *Kiri-ai: The Duel* rules using the 5-space **Board** from `readme.md` and the **Play** definitions from `melee.json`. Players can duel an AI opponent interactively in the terminal (with Red vs. Blue ANSI colors and `@clack/prompts`), run a single headless AI-vs-AI match with a turn-by-turn log, or run batch AI-vs-AI simulations for testing and balancing.

## User Stories

1. As a player, I want to start an interactive duel from the CLI, so that I can play a full Kiri-ai-inspired match against an AI opponent.
2. As a player, I want to see the 5-space **Board** rendered in the `readme.md` format (`Λ` for **High Guard**, `V` for **Low Guard**, `•` for **Wound**), so that I can immediately read both **Warriors'** positions, **Guards**, and **Wounds**.
3. As a player, I want the two **Warriors** distinguished by Red and Blue ANSI colors, so that I can tell them apart even when they occupy the same space on the **Board**.
4. As a player, I want both **Warriors** to start at opposite ends of the **Board** (`0` and `4`) in **High Guard** with `0` **Wounds**, so that every duel begins from a fair standard setup.
5. As a player, I want each **Warrior** to be dealt one random `special attack` **Card** at the start of the duel (with the third remaining out of play and hidden), so that every match has hidden information and variety.
6. As a player, I want to choose two **Plays** per **Round** (Action 1 and Action 2) using `melee.json` play names, so that I can plan a two-step tactical sequence.
7. As a player, I want `advance`/`retreat` and `dash`/`change position` paired as double-sided **Cards**, so that I cannot play both sides of the same **Card** in one **Round**.
8. As a player, I want the **Card** used for Action 2 to be **Set Aside** at the end of the **Round** (making its **Plays** unavailable next **Round**), and my previously **Set Aside** **Card** to return to my hand, so that I must manage my hand economy across **Rounds**.
9. As a player, I want any `special attack` **Play** (`subtle attack`, `fierce attack`, or `counterattack`) to be permanently discarded after use (even if played as Action 2, leaving no **Card** **Set Aside**), so that special attacks are once-per-duel trump cards.
10. As a player, I want movement **Plays** to resolve before attack **Plays**, with **High Guard** moving before **Low Guard** and `dash` > `advance`/`retreat` > `change position`, so that guard choice and tempo govern positioning.
11. As a player, I want simultaneous movement collisions to stop at the closest space resulting in equal movement without **Warriors** passing each other, and sequential movement to stop at the opponent's space instead of passing, so that board positioning stays legal and deterministic.
12. As a player, I want `high attack`, `low attack`, `balanced strike`, `subtle attack`, and `fierce attack` to hit only when the **Warrior** is in the required **Guard** (if any) and the opponent is at a targeted relative location, so that positioning and **Guard** reads are rewarded.
13. As a player, I want `subtle attack` and `fierce attack` to automatically switch the attacker's **Guard** after resolving (even on a miss or **Clash**), so that special attacks create follow-up stance dynamics.
14. As a player, I want simultaneous successful attacks to result in a **Clash** with zero **Wounds** dealt, so that identical or mutual reads cancel out.
15. As a player, I want `counterattack` to cancel a simultaneous successful opponent attack and deal 1 **Wound** to the opponent (or do nothing if the opponent does not land an attack), so that defensive reads can punish predictable strikes.
16. As a player, I want a **Warrior** who takes a second **Wound** to be defeated immediately—skipping Action 2 if defeated on Action 1—so that the duel ends cleanly on the decisive strike.
17. As a player, I want to choose between a `heuristic` AI and a `random` AI opponent, so that I can play against a thoughtful bot or a baseline bot.
18. As a developer or player, I want a `--headless` CLI mode that runs one AI-vs-AI match and prints a round-by-round log, so that I can observe bot behavior without interactive prompts.
19. As a developer or player, I want a `--sim <N>` CLI mode that runs `N` AI-vs-AI matches (with a safety round cap to prevent infinite loops) and prints win/draw/average-round statistics, so that I can test balance and rule edge cases at scale.

## Implementation Decisions

- **Language & Tooling**: TypeScript (`strict`, `erasableSyntaxOnly` so Node 26 runs `.ts` natively) with `package.json`, `@clack/prompts` + `picocolors` for CLI UX, and built-in `node:test` for testing.
- **Domain Glossary & ADR**: Canonical terms follow `GLOSSARY.md` (**Board**, **Warrior**, **Guard**, **High Guard**, **Low Guard**, **Wound**, **Play**, **Card**, **Round**, **Set Aside**, **Clash**). Double-sided movement **Cards** (`advance`/`retreat`, `dash`/`change position`) follow ADR 0001.
- **Play Source of Truth**: All **Play** names, types, actions, guard requirements, and target locations are loaded from `melee.json` and mapped to `CardId`s in the domain layer.
- **Pure Duel Engine**: Duel state transitions (`createDuel`, `resolveAction`, `resolveRound`) are pure and immutable, returning structured `ActionOutcome` / `RoundOutcome` records with human-readable event descriptions for CLI narration and test assertions.
- **AI Bots**: A shared bot interface takes a `DuelState` and `WarriorIndex` (seeing only its own hidden `specialAttack` and public board/set-aside state) and returns a valid `RoundSelection`. `random` picks uniformly from legal pairs; `heuristic` scores candidate pairs via one-round lookahead / positional heuristics.
- **CLI Modes**: Entry point supports interactive 1P vs. AI (default), `--headless` (single verbose AI-vs-AI match), and `--sim <N>` (batch AI-vs-AI statistics with configurable `--p1` / `--p2` bot selection).

## Testing Decisions

- **Testing Philosophy**: Tests exercise external behavior through the highest-level domain and CLI seams rather than internal helper functions.
- **Proposed Testing Seams**:
  1. **Duel Engine Seam (`createDuel` + `resolveRound` + `renderBoard`)**: Primary seam for all Kiriai rules—setup, card pairing, **Set Aside** & `special attack` discard lifecycle, movement priority & simultaneous collision, all 10 **Plays**, **Clash**, `counterattack`, auto-**Guard** switch, Action 1 defeat short-circuiting, and 5-space **Board** rendering.
  2. **AI & Simulation Seam (`BotStrategy` + headless runner)**: Verifies that `random` and `heuristic` bots always produce legal `RoundSelection`s across arbitrary states and that multi-game headless simulations complete within the round cap without runtime errors.
- **Test Runner**: Built-in `node:test` and `node:assert/strict`, replacing the ad-hoc `testing/ResolutionOrder_testing.mjs` script.

## Out of Scope

- Kiriai Advanced Battlefield rules or custom boards other than the 5-space **Board**.
- Local 2-player hot-seat mode (deferred; architecture keeps player controllers abstracted so it can be added later).
- Networked / online multiplayer or persistent match history.
- Modifying `melee.json` play names or core attributes.

## Further Notes

- The existing `.mjs` prototype files will be removed once the TypeScript `src/` and `test/` modules are in place and passing.
