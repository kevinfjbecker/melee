import { getValidRoundSelections } from '../domain/plays.ts'
import type { DuelState, RoundSelection, WarriorIndex } from '../domain/types.ts'

export interface BotStrategy {
    readonly name: string
    selectRound(state: DuelState, warriorIndex: WarriorIndex, rng?: () => number): RoundSelection
}

export const randomBot: BotStrategy = {
    name: 'random',
    selectRound(state, warriorIndex, rng = Math.random) {
        const options = getValidRoundSelections(state.warriors[warriorIndex])
        const idx = Math.floor(rng() * options.length)
        return options[idx]!
    },
}
