# Double-sided movement cards

`melee.json` lists `advance`, `retreat`, `dash`, and `change position` as four separate `move` plays with no card-grouping field, but we pair `advance`/`retreat` and `dash`/`change position` into two double-sided **Cards** in the domain model. This preserves Kiriai's hand-management tension—preventing a **Warrior** from playing both sides of the same movement **Card** in one **Round** and making **Set Aside** block both sides for the next **Round**—without modifying `melee.json`'s flat play definitions.

## Considered Options

- **Four independent movement Cards**: Simpler, matches `melee.json` literally, but weakens the **Set Aside** penalty and allows `advance` + `retreat` or `dash` + `change position` in a single **Round**.
