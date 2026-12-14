# 04: Heuristic AI and batch simulation

**What to build:** A `heuristic` bot strategy that evaluates candidate **Play** pairs using distance, **Guard**, threat coverage, and **Set Aside** state, selectable bot flags for interactive and headless modes, and a `--sim <N>` batch simulation mode with a safety round cap that prints win/draw/average-round statistics.

**Blocked by:** 02: Double-sided Card economy and Special Attacks

**Status:** ready-for-agent

- [ ] `heuristic` bot is available alongside `random` and is the default opponent in interactive 1P mode
- [ ] Bots only inspect public state plus their own hidden `special attack` and always return legal **Round** selections
- [ ] CLI supports selecting bot strategies for headless and interactive modes (e.g., `--bot`, `--p1`, `--p2`)
- [ ] `--sim <N>` runs `N` AI-vs-AI matches with a safety round cap and prints Red wins, Blue wins, draws, and average **Rounds**
- [ ] Automated tests verify `random` and `heuristic` bot legality and multi-game batch simulation completion
