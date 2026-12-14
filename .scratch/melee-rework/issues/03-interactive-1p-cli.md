# 03: Interactive 1P CLI

**What to build:** An interactive terminal duel against an AI opponent using `@clack/prompts` and `picocolors`, displaying the 5-space **Board**, each **Warrior**'s **Guard**, **Wounds**, **Set Aside** **Card**, and available `special attack`, prompting the player for Action 1 and Action 2 (filtering out **Set Aside** and same-**Card** **Plays**), and narrating both actions per **Round** until victory or defeat.

**Blocked by:** 02: Double-sided Card economy and Special Attacks

**Status:** ready-for-agent

- [ ] Running the CLI without `--headless` or `--sim` starts an interactive 1P vs. AI duel
- [ ] Each **Round** displays the Red vs. Blue **Board**, **Guard**, **Wounds**, **Set Aside** **Card**, and available `special attack`
- [ ] Action 1 prompt excludes any **Set Aside** **Card** and unavailable `special attack`s; Action 2 prompt also excludes **Plays** sharing a **Card** with Action 1
- [ ] Both **Warriors'** chosen **Plays** are revealed and narrated action-by-action with updated **Board** state after each action
- [ ] Graceful exit handling on prompt cancel and clear winner/defeat announcement at duel end
