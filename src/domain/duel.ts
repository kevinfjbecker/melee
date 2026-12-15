import { getCardId, getPlay, SPECIAL_ATTACK_PLAYS, validateRoundSelection } from './plays.ts'
import {
    BOARD_SIZE,
    HIGH_GUARD,
    LOW_GUARD,
    type ActionOutcome,
    type DuelState,
    type Guard,
    type PlayDefinition,
    type PlayName,
    type ResolutionOrder,
    type RoundOutcome,
    type RoundSelection,
    type WarriorIndex,
    type WarriorState,
} from './types.ts'

export function createDuel(rng: () => number = Math.random): DuelState {
    const specials = [...SPECIAL_ATTACK_PLAYS]
    for (let i = specials.length - 1; i > 0; i--) {
        const j = Math.floor(rng() * (i + 1))
        const tmp = specials[i]
        specials[i] = specials[j]
        specials[j] = tmp
    }

    return {
        round: 1,
        warriors: [
            {
                id: 'red',
                index: 0,
                position: 0,
                guard: HIGH_GUARD,
                wounds: 0,
                specialAttack: specials[0] as PlayName,
                setAsideCard: null,
            },
            {
                id: 'blue',
                index: 1,
                position: BOARD_SIZE - 1,
                guard: HIGH_GUARD,
                wounds: 0,
                specialAttack: specials[1] as PlayName,
                setAsideCard: null,
            },
        ],
        discardedSpecial: specials[2] as PlayName,
        winner: null,
    }
}

function flipGuard(guard: Guard): Guard {
    return guard === HIGH_GUARD ? LOW_GUARD : HIGH_GUARD
}

function clampPosition(pos: number): number {
    return Math.max(0, Math.min(BOARD_SIZE - 1, pos))
}

function getMovePriority(play: PlayDefinition): number {
    if (play.name === 'dash') return 3
    if (play.name === 'advance' || play.name === 'retreat') return 2
    if (play.name === 'change position') return 1
    return 0
}

function getResolutionOrder(
    red: WarriorState,
    blue: WarriorState,
    redPlay: PlayDefinition,
    bluePlay: PlayDefinition,
): ResolutionOrder {
    const redIsMove = redPlay.type === 'move'
    const blueIsMove = bluePlay.type === 'move'

    if (redIsMove && !blueIsMove) return 'red-first'
    if (blueIsMove && !redIsMove) return 'blue-first'
    if (!redIsMove && !blueIsMove) return 'simultaneous'

    if (red.guard !== blue.guard) {
        return red.guard === HIGH_GUARD ? 'red-first' : 'blue-first'
    }

    const redPrio = getMovePriority(redPlay)
    const bluePrio = getMovePriority(bluePlay)
    if (redPrio > bluePrio) return 'red-first'
    if (bluePrio > redPrio) return 'blue-first'
    return 'simultaneous'
}

function getMoveDelta(play: PlayDefinition, index: WarriorIndex): number {
    const dir = index === 0 ? 1 : -1
    const action = play.actions[0]
    if (action === 'forward 1') return dir * 1
    if (action === 'forward 2') return dir * 2
    if (action === 'back 1') return -dir * 1
    return 0
}

function applySequentialMove(
    mover: WarriorState,
    opponentPos: number,
    play: PlayDefinition,
    events: string[],
): WarriorState {
    if (play.name === 'change position') {
        const nextGuard = flipGuard(mover.guard)
        events.push(`${mover.id} shifts to ${nextGuard}`)
        return { ...mover, guard: nextGuard }
    }

    const delta = getMoveDelta(play, mover.index)
    const rawTarget = clampPosition(mover.position + delta)
    const boundedTarget =
        mover.index === 0
            ? Math.min(rawTarget, opponentPos)
            : Math.max(rawTarget, opponentPos)

    if (boundedTarget !== mover.position) {
        events.push(`${mover.id} moves ${mover.position} -> ${boundedTarget} (${play.name})`)
    } else {
        events.push(`${mover.id} stays at ${mover.position} (${play.name})`)
    }
    return { ...mover, position: boundedTarget }
}

function applySimultaneousMoves(
    red: WarriorState,
    blue: WarriorState,
    redPlay: PlayDefinition,
    bluePlay: PlayDefinition,
    events: string[],
): [WarriorState, WarriorState] {
    if (redPlay.name === 'change position' && bluePlay.name === 'change position') {
        const nextRedGuard = flipGuard(red.guard)
        const nextBlueGuard = flipGuard(blue.guard)
        events.push(`red shifts to ${nextRedGuard}; blue shifts to ${nextBlueGuard}`)
        return [
            { ...red, guard: nextRedGuard },
            { ...blue, guard: nextBlueGuard },
        ]
    }

    const redDelta = getMoveDelta(redPlay, 0)
    const blueDelta = getMoveDelta(bluePlay, 1)
    const redSteps = Math.abs(redDelta)
    const blueSteps = Math.abs(blueDelta)
    const maxSteps = Math.max(redSteps, blueSteps)
    const redStepDir = Math.sign(redDelta)
    const blueStepDir = Math.sign(blueDelta)

    let redPos = red.position
    let bluePos = blue.position

    for (let step = 1; step <= maxSteps; step++) {
        const nextRed = step <= redSteps ? clampPosition(redPos + redStepDir) : redPos
        const nextBlue = step <= blueSteps ? clampPosition(bluePos + blueStepDir) : bluePos
        if (nextRed > nextBlue) {
            break
        }
        redPos = nextRed
        bluePos = nextBlue
    }

    if (redPos !== red.position) {
        events.push(`red moves ${red.position} -> ${redPos} (${redPlay.name})`)
    }
    if (bluePos !== blue.position) {
        events.push(`blue moves ${blue.position} -> ${bluePos} (${bluePlay.name})`)
    }
    if (redPos === red.position && bluePos === blue.position) {
        events.push(`both warriors hold position at ${redPos} and ${bluePos}`)
    }

    return [
        { ...red, position: redPos },
        { ...blue, position: bluePos },
    ]
}

function doesAttackHit(
    attacker: WarriorState,
    defender: WarriorState,
    play: PlayDefinition,
): boolean {
    if (play.name === 'counterattack') return false
    if (play.position && attacker.guard !== play.position) {
        return false
    }
    const relPos =
        attacker.index === 0
            ? defender.position - attacker.position
            : attacker.position - defender.position
    return (play.locations ?? []).some((loc) => Number(loc) === relPos)
}

function applyWound(warrior: WarriorState): WarriorState {
    const nextWounds = Math.min(2, warrior.wounds + 1) as 0 | 1 | 2
    return { ...warrior, wounds: nextWounds }
}

function applyPostAttackGuardSwitch(
    warrior: WarriorState,
    play: PlayDefinition,
    events: string[],
): WarriorState {
    if (play.actions.includes('change position')) {
        const nextGuard = flipGuard(warrior.guard)
        events.push(`${warrior.id} switches to ${nextGuard} (${play.name})`)
        return { ...warrior, guard: nextGuard }
    }
    return warrior
}

function resolveCombat(
    red: WarriorState,
    blue: WarriorState,
    redPlay: PlayDefinition,
    bluePlay: PlayDefinition,
    events: string[],
): [WarriorState, WarriorState] {
    const redIsAttack = redPlay.type !== 'move'
    const blueIsAttack = bluePlay.type !== 'move'
    const redHits = redIsAttack && doesAttackHit(red, blue, redPlay)
    const blueHits = blueIsAttack && doesAttackHit(blue, red, bluePlay)
    const redCounter = redPlay.name === 'counterattack'
    const blueCounter = bluePlay.name === 'counterattack'

    let nextRed = red
    let nextBlue = blue

    if (redHits && blueHits) {
        events.push(`Clash! (${redPlay.name} vs ${bluePlay.name}) — no wounds dealt`)
    } else if (redHits && blueCounter) {
        nextRed = applyWound(nextRed)
        events.push(`blue's counterattack cancels ${redPlay.name} and deals 1 wound to red!`)
    } else if (blueHits && redCounter) {
        nextBlue = applyWound(nextBlue)
        events.push(`red's counterattack cancels ${bluePlay.name} and deals 1 wound to blue!`)
    } else {
        if (redHits) {
            nextBlue = applyWound(nextBlue)
            events.push(`red's ${redPlay.name} hits blue for 1 wound!`)
        } else if (redIsAttack && !redCounter) {
            events.push(`red's ${redPlay.name} misses`)
        }

        if (blueHits) {
            nextRed = applyWound(nextRed)
            events.push(`blue's ${bluePlay.name} hits red for 1 wound!`)
        } else if (blueIsAttack && !blueCounter) {
            events.push(`blue's ${bluePlay.name} misses`)
        }

        if (redCounter && !blueHits) {
            events.push(`red's counterattack finds no strike`)
        }
        if (blueCounter && !redHits) {
            events.push(`blue's counterattack finds no strike`)
        }
    }

    if (redIsAttack) {
        nextRed = applyPostAttackGuardSwitch(nextRed, redPlay, events)
    }
    if (blueIsAttack) {
        nextBlue = applyPostAttackGuardSwitch(nextBlue, bluePlay, events)
    }

    return [nextRed, nextBlue]
}

function resolveAction(
    state: DuelState,
    actionNumber: 1 | 2,
    plays: readonly [PlayName, PlayName],
): ActionOutcome {
    const [red, blue] = state.warriors
    const redPlay = getPlay(plays[0])
    const bluePlay = getPlay(plays[1])
    const order = getResolutionOrder(red, blue, redPlay, bluePlay)
    const events: string[] = []

    let nextRed = red
    let nextBlue = blue

    if (redPlay.type === 'move' && bluePlay.type === 'move') {
        if (order === 'simultaneous') {
            ;[nextRed, nextBlue] = applySimultaneousMoves(red, blue, redPlay, bluePlay, events)
        } else if (order === 'red-first') {
            nextRed = applySequentialMove(red, blue.position, redPlay, events)
            nextBlue = applySequentialMove(blue, nextRed.position, bluePlay, events)
        } else {
            nextBlue = applySequentialMove(blue, red.position, bluePlay, events)
            nextRed = applySequentialMove(red, nextBlue.position, redPlay, events)
        }
    } else if (redPlay.type === 'move') {
        nextRed = applySequentialMove(red, blue.position, redPlay, events)
    } else if (bluePlay.type === 'move') {
        nextBlue = applySequentialMove(blue, red.position, bluePlay, events)
    }

    if (redPlay.type !== 'move' || bluePlay.type !== 'move') {
        ;[nextRed, nextBlue] = resolveCombat(nextRed, nextBlue, redPlay, bluePlay, events)
    }

    const winner: WarriorIndex | null =
        nextRed.wounds >= 2 ? 1 : nextBlue.wounds >= 2 ? 0 : null

    const stateAfter: DuelState = {
        ...state,
        warriors: [nextRed, nextBlue],
        winner,
    }

    return {
        actionNumber,
        plays,
        order,
        events,
        stateAfter,
    }
}

function updateWarriorAfterRound(
    warrior: WarriorState,
    selection: RoundSelection,
): WarriorState {
    const [firstPlayName, secondPlayName] = selection
    const firstPlay = getPlay(firstPlayName)
    const secondPlay = getPlay(secondPlayName)
    const usedSpecial =
        firstPlay.type === 'special attack' || secondPlay.type === 'special attack'
    return {
        ...warrior,
        specialAttack: usedSpecial ? null : warrior.specialAttack,
        setAsideCard:
            secondPlay.type === 'special attack' ? null : getCardId(secondPlayName),
    }
}

export function resolveRound(
    state: DuelState,
    selections: readonly [RoundSelection, RoundSelection],
): RoundOutcome {
    if (state.winner !== null) {
        throw new Error('Cannot resolve a round after the duel has ended')
    }

    validateRoundSelection(state.warriors[0], selections[0])
    validateRoundSelection(state.warriors[1], selections[1])

    const action1 = resolveAction(state, 1, [selections[0][0], selections[1][0]])
    if (action1.stateAfter.winner !== null) {
        return {
            round: state.round,
            action1,
            action2: null,
            stateAfter: action1.stateAfter,
        }
    }

    const action2 = resolveAction(action1.stateAfter, 2, [selections[0][1], selections[1][1]])
    const endState = action2.stateAfter

    const finalState: DuelState =
        endState.winner !== null
            ? endState
            : {
                  ...endState,
                  round: state.round + 1,
                  warriors: [
                      updateWarriorAfterRound(endState.warriors[0], selections[0]),
                      updateWarriorAfterRound(endState.warriors[1], selections[1]),
                  ],
              }

    return {
        round: state.round,
        action1,
        action2,
        stateAfter: finalState,
    }
}
