# Melee

A text-based interactive CLI sword-fighting game inspired by *Kiri-ai: The Duel*, using the board representation from [readme.md](./readme.md) and play definitions from [melee.json](./melee.json).

## Language

**Board**:
A 5-space horizontal line (`.....`) where both **Warriors** stand and duel.
_Avoid_: Battlefield, arena, grid

**Warrior**:
One of the two combatants on the **Board**, distinguished by color (Red or Blue), position (`0`–`4`), **Guard**, and **Wound** state.
_Avoid_: Samurai, player, fighter

**Guard**:
The stance of a **Warrior**, either **High Guard** (`Λ`) or **Low Guard** (`V`), which determines movement priority and which attacks can land.
_Avoid_: Stance, position (when referring to guard), posture

**High Guard**:
The raised **Guard** (`Λ`) that grants higher movement priority and enables `high attack` and `subtle attack`.
_Avoid_: Heaven stance

**Low Guard**:
The lowered **Guard** (`V`) that enables `low attack` and `fierce attack`.
_Avoid_: Earth stance

**Wound**:
Damage sustained by a **Warrior**, indicated by `•` below their space on the **Board**; a second **Wound** defeats the **Warrior** and ends the duel.
_Avoid_: Damage, HP, hit point, flipped

**Play**:
A named action defined in [melee.json](./melee.json) (`advance`, `retreat`, `dash`, `change position`, `high attack`, `low attack`, `balanced strike`, `subtle attack`, `fierce attack`, `counterattack`) that a **Warrior** chooses for one of the two actions in a **Round**.
_Avoid_: Move (as the umbrella term for all plays)

**Card**:
A unit in a **Warrior**'s hand: two double-sided movement **Cards** (`advance`/`retreat` and `dash`/`change position`), three single-sided attack **Cards** (`high attack`, `low attack`, `balanced strike`), and one dealt `special attack` **Card**.
_Avoid_: Hand item, slot

**Round**:
A turn of the duel in which both **Warriors** secretly choose two **Plays** from distinct **Cards**, reveal and resolve Action 1, then reveal and resolve Action 2 (unless the duel has already ended).
_Avoid_: Turn, phase

**Set Aside**:
The state of the **Card** used for Action 2 at the end of a **Round**, making all **Plays** on that **Card** unavailable for the following **Round** (unless it was a `special attack`, which is discarded permanently).
_Avoid_: Cooldown, locked, exhausted

**Clash**:
An outcome where both **Warriors** resolve successful attacks simultaneously in the same action, cancelling both so neither **Warrior** takes a **Wound**.
_Avoid_: Parry, tie, draw
