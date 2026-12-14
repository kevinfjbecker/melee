export const BOARD_SIZE = 5

export const HIGH_GUARD = 'high guard' as const
export const LOW_GUARD = 'low guard' as const
export type Guard = typeof HIGH_GUARD | typeof LOW_GUARD

export type WarriorIndex = 0 | 1
export type WarriorId = 'red' | 'blue'

export type PlayType = 'move' | 'attack' | 'special attack'

export type PlayName =
    | 'advance'
    | 'retreat'
    | 'dash'
    | 'change position'
    | 'high attack'
    | 'low attack'
    | 'balanced strike'
    | 'subtle attack'
    | 'fierce attack'
    | 'counterattack'

export type CardId =
    | 'move-step'
    | 'move-shift'
    | 'high attack'
    | 'low attack'
    | 'balanced strike'
    | 'subtle attack'
    | 'fierce attack'
    | 'counterattack'

export interface RawPlayDefinition {
    readonly name: PlayName
    readonly actions: readonly string[]
    readonly locations?: readonly string[]
    readonly position?: Guard | null
    readonly type: PlayType
}

export interface PlayDefinition extends RawPlayDefinition {
    readonly cardId: CardId
}

export interface WarriorState {
    readonly id: WarriorId
    readonly index: WarriorIndex
    readonly position: number
    readonly guard: Guard
    readonly wounds: 0 | 1 | 2
    readonly specialAttack: PlayName | null
    readonly setAsideCard: CardId | null
}

export interface DuelState {
    readonly round: number
    readonly warriors: readonly [WarriorState, WarriorState]
    readonly discardedSpecial: PlayName | null
    readonly winner: WarriorIndex | null
}

export type RoundSelection = readonly [PlayName, PlayName]

export type ResolutionOrder = 'simultaneous' | 'red-first' | 'blue-first'

export interface ActionOutcome {
    readonly actionNumber: 1 | 2
    readonly plays: readonly [PlayName, PlayName]
    readonly order: ResolutionOrder
    readonly events: readonly string[]
    readonly stateAfter: DuelState
}

export interface RoundOutcome {
    readonly round: number
    readonly action1: ActionOutcome
    readonly action2: ActionOutcome | null
    readonly stateAfter: DuelState
}
