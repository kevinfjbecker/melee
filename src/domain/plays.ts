import { readFileSync } from 'node:fs'
import type {
    CardId,
    PlayDefinition,
    PlayName,
    RawPlayDefinition,
    RoundSelection,
    WarriorState,
} from './types.ts'

const CARD_BY_PLAY: Record<PlayName, CardId> = {
    advance: 'move-step',
    retreat: 'move-step',
    dash: 'move-shift',
    'change position': 'move-shift',
    'high attack': 'high attack',
    'low attack': 'low attack',
    'balanced strike': 'balanced strike',
    'subtle attack': 'subtle attack',
    'fierce attack': 'fierce attack',
    counterattack: 'counterattack',
}

const rawJson = JSON.parse(
    readFileSync(new URL('../../melee.json', import.meta.url), 'utf8'),
) as { plays: RawPlayDefinition[] }

export const ALL_PLAYS: readonly PlayDefinition[] = rawJson.plays.map((play) => ({
    ...play,
    cardId: CARD_BY_PLAY[play.name],
}))

const PLAY_MAP = new Map<PlayName, PlayDefinition>(
    ALL_PLAYS.map((play) => [play.name, play]),
)

export const SPECIAL_ATTACK_PLAYS: readonly PlayName[] = ALL_PLAYS.filter(
    (p) => p.type === 'special attack',
).map((p) => p.name)

export function getPlay(name: PlayName): PlayDefinition {
    const play = PLAY_MAP.get(name)
    if (!play) {
        throw new Error(`Unknown play: ${name}`)
    }
    return play
}

export function getCardId(name: PlayName): CardId {
    return getPlay(name).cardId
}

/**
 * Returns all plays currently in the warrior's hand (excluding any Set Aside card
 * and any special attack not held by the warrior).
 */
export function getAvailablePlays(warrior: WarriorState): readonly PlayDefinition[] {
    return ALL_PLAYS.filter((play) => {
        if (play.type === 'special attack' && play.name !== warrior.specialAttack) {
            return false
        }
        if (warrior.setAsideCard !== null && play.cardId === warrior.setAsideCard) {
            return false
        }
        return true
    })
}

/**
 * Returns plays valid as Action 2 given Action 1, enforcing that both plays
 * in a round must come from distinct Cards.
 */
export function getValidSecondPlays(
    warrior: WarriorState,
    firstPlay: PlayName,
): readonly PlayDefinition[] {
    const firstCard = getCardId(firstPlay)
    return getAvailablePlays(warrior).filter((play) => play.cardId !== firstCard)
}

/**
 * Enumerates all legal [Action 1, Action 2] pairs for a warrior this round.
 */
export function getValidRoundSelections(warrior: WarriorState): readonly RoundSelection[] {
    const firstOptions = getAvailablePlays(warrior)
    const pairs: RoundSelection[] = []
    for (const first of firstOptions) {
        for (const second of getValidSecondPlays(warrior, first.name)) {
            pairs.push([first.name, second.name])
        }
    }
    return pairs
}

export function validateRoundSelection(
    warrior: WarriorState,
    selection: RoundSelection,
): void {
    const [first, second] = selection
    const available = new Set(getAvailablePlays(warrior).map((p) => p.name))
    if (!available.has(first)) {
        throw new Error(`Warrior ${warrior.id} cannot play "${first}" as Action 1`)
    }
    if (!available.has(second)) {
        throw new Error(`Warrior ${warrior.id} cannot play "${second}" as Action 2`)
    }
    if (getCardId(first) === getCardId(second)) {
        throw new Error(
            `Warrior ${warrior.id} cannot play "${first}" and "${second}" from the same Card in one round`,
        )
    }
}
