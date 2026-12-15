# melee

text-based sword fighting game

## The board

``` Text
   High guard   Low guard
            \   /
            .Λ.V.
           /    •
          /      \
Open space        Wounded
```

The board is made of 5 spaces in a line ```.....```

There are two warriors that stand in either high guard ```Λ``` or low guard ```V```

Each warior can sustain one in wound, indicated by a dot below the warrior ```•```

NB: both warriors may occupy the same space ```..VΛ..``` but not pass each other

## Getting Started

```bash
npm install
```

### Play Interactively (1P vs. AI)

```bash
npm start
```

By default, you play as Red against the `heuristic` AI. You can choose the opponent bot with `--bot`:

```bash
npm start -- --bot random
```

### Headless & Batch Simulation

Run a single AI-vs-AI duel in the terminal:

```bash
npm run headless
npm run headless -- --p1 heuristic --p2 random
```

Run a batch simulation of `N` AI-vs-AI duels:

```bash
npm run sim
node src/index.ts --sim 1000 --p1 heuristic --p2 random
```

### Type-Checking & Tests

```bash
npx tsc --noEmit
npm run build
npm test
```
