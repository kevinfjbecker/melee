# 01: Minimal playable duel loop

**What to build:** A complete, verifiable duel end-to-end covering standard setup, 5-space **Board** rendering (Red vs. Blue ANSI colors, `Λ`/`V` **Guard**, `•` **Wound**), movement **Plays** (`advance`, `retreat`, `dash`, `change position`) with Kiriai priority and simultaneous collision rules, basic attack **Plays** (`high attack`, `low attack`, `balanced strike`) with **Clash** and 2-**Wound** defeat (short-circuiting Action 2 when defeated on Action 1), a `--headless` `random` vs. `random` match runner, and automated tests at the duel-engine and **Board** seams.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] Both **Warriors** start at opposite ends of the 5-space **Board** (`0` and `4`) in **High Guard** with `0` **Wounds**
- [ ] **Board** renders in the `readme.md` 2-line layout with Red and Blue ANSI color distinction (and shared-space rendering when both **Warriors** occupy the same space)
- [ ] Movement **Plays** resolve before attack **Plays**, with **High Guard** moving before **Low Guard** and `dash` > `advance`/`retreat` > `change position`
- [ ] Simultaneous movement collisions stop at the closest space resulting in equal movement without **Warriors** passing each other; sequential movement stops at the opponent's space instead of passing; positions stay within `0..4`
- [ ] `high attack`, `low attack`, and `balanced strike` deal 1 **Wound** only when in the required **Guard** and at a targeted relative location; simultaneous successful attacks **Clash** with `0` **Wounds** dealt
- [ ] Taking a 2nd **Wound** defeats the **Warrior** immediately (skipping Action 2 if defeated on Action 1)
- [ ] `--headless` runs a complete `random` vs. `random` match and prints a round-by-round log
- [ ] Automated tests cover **Board** rendering, movement priority, collision, basic attacks, **Clash**, and defeat
