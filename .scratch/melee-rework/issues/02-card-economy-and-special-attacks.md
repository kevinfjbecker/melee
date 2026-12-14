# 02: Double-sided Card economy and Special Attacks

**What to build:** Full Kiriai hand management and all three `special attack` **Plays**: pairing `advance`/`retreat` and `dash`/`change position` as double-sided **Cards**, enforcing that both **Plays** in a **Round** come from distinct **Cards**, applying the end-of-**Round** **Set Aside** and return-to-hand lifecycle, dealing 1 random hidden `special attack` per **Warrior** at setup (discarded permanently after use), and resolving `subtle attack`, `fierce attack`, and `counterattack`.

**Blocked by:** 01: Minimal playable duel loop

**Status:** ready-for-agent

- [ ] `advance`/`retreat` and `dash`/`change position` are paired as double-sided **Cards**, and selecting both sides of the same **Card** in one **Round** is rejected
- [ ] At the end of each **Round**, the Action 2 **Card** is **Set Aside** for one **Round** (blocking its **Plays** next **Round**), and any previously **Set Aside** **Card** returns to hand
- [ ] Each **Warrior** is dealt 1 random `special attack` at setup (hidden from the opponent until played, with the 3rd removed from play)
- [ ] Playing a `special attack` permanently discards it after use; if played as Action 2, no **Card** is **Set Aside** for the next **Round**
- [ ] `subtle attack` (**High Guard**, hits `0` and `+1`) and `fierce attack` (**Low Guard**, hits `+2` and `+3`) automatically switch the attacker's **Guard** after resolving, even on a miss or **Clash**
- [ ] `counterattack` cancels a simultaneous successful opponent attack or `special attack` and deals 1 **Wound** to the opponent, or does nothing if the opponent does not land an attack
- [ ] Automated tests cover **Card** pairing, **Set Aside** lifecycle, `special attack` dealing/discarding, auto-**Guard** switching, and `counterattack`
