import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { createDuel } from '../src/domain/duel.ts'
import { validateRoundSelection } from '../src/domain/plays.ts'
import { randomBot } from '../src/ai/random.ts'
import { heuristicBot } from '../src/ai/heuristic.ts'
import { runSimulation } from '../src/domain/sim.ts'

describe('AI Bots and Batch Simulation', () => {
    it('random and heuristic bots always return legal round selections', () => {
        const duel = createDuel(() => 0)
        for (const bot of [randomBot, heuristicBot]) {
            const p1Sel = bot.selectRound(duel, 0, () => 0.5)
            const p2Sel = bot.selectRound(duel, 1, () => 0.5)
            assert.doesNotThrow(() => validateRoundSelection(duel.warriors[0], p1Sel))
            assert.doesNotThrow(() => validateRoundSelection(duel.warriors[1], p2Sel))
        }
    })

    it('heuristic bot respects Set Aside cards and unavailable special attacks', () => {
        const base = createDuel(() => 0)
        const duel = {
            ...base,
            warriors: [
                { ...base.warriors[0], setAsideCard: 'move-step' as const, specialAttack: null },
                { ...base.warriors[1], setAsideCard: 'move-shift' as const, specialAttack: 'fierce attack' as const },
            ] as const,
        }
        const p1Sel = heuristicBot.selectRound(duel, 0, () => 0)
        const p2Sel = heuristicBot.selectRound(duel, 1, () => 0)
        assert.doesNotThrow(() => validateRoundSelection(duel.warriors[0], p1Sel))
        assert.doesNotThrow(() => validateRoundSelection(duel.warriors[1], p2Sel))
    })

    it('runSimulation completes N games with safety round cap and valid stats', () => {
        const result = runSimulation({
            games: 20,
            p1: heuristicBot,
            p2: randomBot,
            maxRounds: 50,
            rng: () => 0.25,
        })
        assert.equal(result.games, 20)
        assert.equal(result.redWins + result.blueWins + result.draws, 20)
        assert.ok(result.averageRounds > 0 && result.averageRounds <= 50)
    })
})
