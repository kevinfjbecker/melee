import { getPlay, getValidRoundSelections } from '../domain/plays.ts'
import {
    HIGH_GUARD,
    LOW_GUARD,
    type Guard,
    type PlayName,
    type RoundSelection,
    type WarriorIndex,
    type WarriorState,
} from '../domain/types.ts'
import type { BotStrategy } from './random.ts'

function flipGuard(guard: Guard): Guard {
    return guard === HIGH_GUARD ? LOW_GUARD : HIGH_GUARD
}

function scoreAction(
    playName: PlayName,
    distance: number,
    guard: Guard,
    oppWounds: number,
): { score: number; nextDistance: number; nextGuard: Guard } {
    const play = getPlay(playName)
    let score = 0
    let nextDistance = distance
    let nextGuard = guard

    if (play.type === 'move') {
        if (playName === 'advance') {
            nextDistance = Math.max(0, distance - 1)
            score += distance > 2 ? 4 : distance === 0 ? -2 : 1
        } else if (playName === 'retreat') {
            nextDistance = Math.min(4, distance + 1)
            score += distance === 0 ? 2 : -1
        } else if (playName === 'dash') {
            nextDistance = Math.max(0, distance - 2)
            score += distance >= 3 ? 5 : distance === 2 ? 3 : -2
        } else if (playName === 'change position') {
            nextGuard = flipGuard(guard)
            score += 1
        }
        return { score, nextDistance, nextGuard }
    }

    if (playName === 'counterattack') {
        // Valuable when opponent is close enough to attack
        score += distance <= 2 ? 4 : -3
        return { score, nextDistance, nextGuard }
    }

    // Attack or special attack
    const guardMatches = !play.position || play.position === guard
    const distToken = distance === 0 ? '0' : `+${distance}`
    const inRange = play.locations?.includes(distToken) ?? false
    if (guardMatches && inRange) {
        score += oppWounds === 1 ? 14 : 10
    } else if (!guardMatches) {
        score -= 5
    } else {
        score -= 3
    }

    if (playName === 'subtle attack' || playName === 'fierce attack') {
        nextGuard = flipGuard(guard)
    }

    return { score, nextDistance, nextGuard }
}

function scoreSelection(
    me: WarriorState,
    opp: WarriorState,
    selection: RoundSelection,
    myIndex: WarriorIndex,
): number {
    const rawDist = myIndex === 0 ? opp.position - me.position : me.position - opp.position
    const d1 = Math.max(0, rawDist)

    const a1 = scoreAction(selection[0], d1, me.guard, opp.wounds)
    const a2 = scoreAction(selection[1], a1.nextDistance, a1.nextGuard, opp.wounds)

    let total = a1.score + a2.score

    // Slight preference for not setting aside movement/versatile cards unnecessarily
    const secondPlay = getPlay(selection[1])
    if (secondPlay.type === 'special attack') {
        total += 1
    }

    return total
}

export const heuristicBot: BotStrategy = {
    name: 'heuristic',
    selectRound(state, warriorIndex, rng = Math.random) {
        const me = state.warriors[warriorIndex]
        const opp = state.warriors[warriorIndex === 0 ? 1 : 0]
        const options = getValidRoundSelections(me)

        let bestScore = -Infinity
        let bestOptions: RoundSelection[] = []

        for (const option of options) {
            const s = scoreSelection(me, opp, option, warriorIndex)
            if (s > bestScore) {
                bestScore = s
                bestOptions = [option]
            } else if (s === bestScore) {
                bestOptions.push(option)
            }
        }

        const idx = Math.floor(rng() * bestOptions.length)
        return bestOptions[idx]!
    },
}
