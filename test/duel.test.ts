import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { createDuel, resolveRound } from '../src/domain/duel.ts'
import { HIGH_GUARD, LOW_GUARD } from '../src/domain/types.ts'
import { SPECIAL_ATTACK_PLAYS } from '../src/domain/plays.ts'
import { renderBoard } from '../src/domain/board.ts'

describe('Duel Engine', () => {
    it('initializes a duel with warriors at 0 and 4 in High Guard, 0 wounds, and distinct special attacks', () => {
        const duel = createDuel(() => 0)
        assert.equal(duel.round, 1)
        assert.equal(duel.winner, null)

        const [red, blue] = duel.warriors
        assert.equal(red.id, 'red')
        assert.equal(red.position, 0)
        assert.equal(red.guard, HIGH_GUARD)
        assert.equal(red.wounds, 0)
        assert.equal(red.setAsideCard, null)

        assert.equal(blue.id, 'blue')
        assert.equal(blue.position, 4)
        assert.equal(blue.guard, HIGH_GUARD)
        assert.equal(blue.wounds, 0)
        assert.equal(blue.setAsideCard, null)

        assert.ok(red.specialAttack !== null)
        assert.ok(blue.specialAttack !== null)
        assert.ok(duel.discardedSpecial !== null)
        const dealt = new Set([red.specialAttack, blue.specialAttack, duel.discardedSpecial])
        assert.equal(dealt.size, 3)
        for (const s of SPECIAL_ATTACK_PLAYS) {
            assert.ok(dealt.has(s))
        }

        assert.equal(renderBoard(duel), 'Λ...Λ\n     ')
    })

    it('resolves simultaneous movement, priority, and collisions without passing', () => {
        const duel = createDuel(() => 0)
        // Both dash from 0 and 4: simultaneously move 2 spaces -> meet at 2?
        // Closest space resulting in equal movement without passing:
        // Red 0->2 (dist 2), Blue 4->2 (dist 2) -> both end at 2!
        const r1 = resolveRound(duel, [
            ['dash', 'retreat'],
            ['dash', 'retreat'],
        ])
        assert.equal(r1.action1.order, 'simultaneous')
        assert.equal(r1.action1.stateAfter.warriors[0].position, 2)
        assert.equal(r1.action1.stateAfter.warriors[1].position, 2)
        // Action 2: both retreat -> Red 2->1, Blue 2->3
        assert.equal(r1.stateAfter.warriors[0].position, 1)
        assert.equal(r1.stateAfter.warriors[1].position, 3)
        assert.equal(r1.stateAfter.round, 2)
    })

    it('stops sequential movement at opponent space instead of passing', () => {
        let duel = createDuel(() => 0)
        // Round 1: Red advances (0->1), Blue changes position (4->4, Low Guard)
        // Both in High Guard at start, advance > change position so Red moves first, then Blue changes guard.
        duel = resolveRound(duel, [
            ['advance', 'dash'],
            ['change position', 'advance'],
        ]).stateAfter
        // Action 1: Red at 1 (High), Blue at 4 (Low)
        // Action 2: Red dashes (1->3), Blue advances (4->3) -> dash > advance, Red moves 1->3, then Blue moves 4->3
        assert.equal(duel.warriors[0].position, 3)
        assert.equal(duel.warriors[1].position, 3)
        assert.equal(duel.warriors[0].guard, HIGH_GUARD)
        assert.equal(duel.warriors[1].guard, LOW_GUARD)

        // Now Red is in High Guard at 3, Blue is in Low Guard at 3.
        // If Red advances (High Guard moves first), Red cannot pass Blue at 3, so Red stays at 3.
        const r2 = resolveRound(duel, [
            ['advance', 'high attack'],
            ['change position', 'low attack'],
        ])
        assert.equal(r2.action1.order, 'red-first')
        assert.equal(r2.action1.stateAfter.warriors[0].position, 3)
        assert.equal(r2.action1.stateAfter.warriors[1].position, 3)
        assert.equal(r2.action1.stateAfter.warriors[1].guard, HIGH_GUARD)
    })

    it('resolves attacks, guard requirements, Clash, and defeat short-circuiting Action 2', () => {
        let duel = createDuel(() => 0)
        // Round 1: Red advances (0->1), Blue retreats? No, Blue advances (4->3) -> distance is +2!
        // Action 2: Both high attack at +2 in High Guard -> Clash (0 wounds)!
        const r1 = resolveRound(duel, [
            ['advance', 'high attack'],
            ['advance', 'high attack'],
        ])
        assert.equal(r1.stateAfter.warriors[0].wounds, 0)
        assert.equal(r1.stateAfter.warriors[1].wounds, 0)
        assert.ok(r1.action2?.events.some((e) => e.toLowerCase().includes('clash')))

        // Round 2: Red is at 1 (High Guard), Blue is at 3 (High Guard).
        // Red plays dash (1->3) + balanced strike (hits 0).
        // Blue plays change position (Low Guard) + low attack (misses, opponent at 0 not +1).
        const r2 = resolveRound(r1.stateAfter, [
            ['dash', 'balanced strike'],
            ['change position', 'low attack'],
        ])
        assert.equal(r2.stateAfter.warriors[0].wounds, 0)
        assert.equal(r2.stateAfter.warriors[1].wounds, 1)
        assert.equal(r2.stateAfter.winner, null)

        // Round 3: Red is at 3 (High Guard), Blue is at 3 (Low Guard, 1 wound).
        // Red plays high attack (misses at 0) on Action 1, then advance (3->3).
        // Wait: to test Action 1 defeat, let's have Red play subtle attack?
        // Instead, let's test Action 1 defeat when Red is at 1 and Blue is at 3 with 1 wound.
        const stateBeforeFinal = {
            ...r2.stateAfter,
            warriors: [
                { ...r2.stateAfter.warriors[0], position: 1, guard: HIGH_GUARD, setAsideCard: null },
                { ...r2.stateAfter.warriors[1], position: 3, wounds: 1 as const, setAsideCard: null },
            ] as const,
        }
        const r3 = resolveRound(stateBeforeFinal, [
            ['high attack', 'advance'],
            ['change position', 'low attack'],
        ])
        assert.equal(r3.action2, null)
        assert.equal(r3.stateAfter.warriors[1].wounds, 2)
        assert.equal(r3.stateAfter.winner, 0)
    })

    it('resolves special attacks: auto-guard switch, permanent discard, and counterattack', () => {
        const base = createDuel(() => 0)
        // Force Red to have subtle attack, Blue to have counterattack
        const duel = {
            ...base,
            warriors: [
                { ...base.warriors[0], position: 2, guard: HIGH_GUARD, specialAttack: 'subtle attack' as const },
                { ...base.warriors[1], position: 3, guard: HIGH_GUARD, specialAttack: 'counterattack' as const },
            ] as const,
        }

        // Action 1: Red plays subtle attack (hits +1 in High Guard), Blue plays counterattack -> Blue cancels & wounds Red!
        // Red's subtle attack still auto-switches Red's guard to Low Guard!
        // Action 2: Red plays subtle attack? No, Red's subtle attack was discarded! Let's play it as Action 2 to test setAsideCard === null.
        const r1 = resolveRound(duel, [
            ['advance', 'subtle attack'],
            ['advance', 'counterattack'],
        ])
        // Action 1: both advance from 2 & 3 -> stay at 2 & 3.
        // Action 2: Red plays subtle attack (+1, High Guard -> hits!), Blue plays counterattack -> cancels & wounds Red!
        assert.equal(r1.stateAfter.warriors[0].wounds, 1)
        assert.equal(r1.stateAfter.warriors[1].wounds, 0)
        assert.equal(r1.stateAfter.warriors[0].guard, LOW_GUARD)
        assert.equal(r1.stateAfter.warriors[0].specialAttack, null)
        assert.equal(r1.stateAfter.warriors[0].setAsideCard, null)
        assert.equal(r1.stateAfter.warriors[1].specialAttack, null)
        assert.equal(r1.stateAfter.warriors[1].setAsideCard, null)
    })
})
