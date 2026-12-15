import { cancel, intro, isCancel, log, outro, select } from '@clack/prompts'
import pc from 'picocolors'
import { randomBot } from './ai/random.ts'
import { renderBoard } from './domain/board.ts'
import { createDuel, resolveRound } from './domain/duel.ts'
import { getAvailablePlays, getValidSecondPlays } from './domain/plays.ts'
import type { PlayDefinition, PlayName } from './domain/types.ts'

function formatPlayOption(play: PlayDefinition): { value: PlayName; label: string; hint?: string } {
    const details: string[] = [play.type]
    if (play.position) details.push(play.position)
    if (play.locations && play.locations.length > 0) {
        details.push(`range: ${play.locations.join(', ')}`)
    }
    return {
        value: play.name,
        label: play.name,
        hint: details.join(' | '),
    }
}

async function main(): Promise<void> {
    intro(pc.bold('MELEE — Kiri-ai: The Duel'))

    let state = createDuel()
    log.info(`You are ${pc.red(pc.bold('Red'))}. Opponent is ${pc.blue(pc.bold('Blue'))} (${randomBot.name} AI).`)
    if (state.warriors[0].specialAttack) {
        log.info(`Your special attack: ${pc.yellow(state.warriors[0].specialAttack)}`)
    }

    while (state.winner === null) {
        const [red, blue] = state.warriors
        log.message(`\n${pc.bold(`--- Round ${state.round} ---`)}\n${renderBoard(state, { color: true })}`)
        log.info(
            `${pc.red('Red')}: ${red.guard} | Wounds: ${red.wounds}/2 | Set Aside: ${red.setAsideCard ?? 'none'} | Special: ${red.specialAttack ?? 'none'}`,
        )
        log.info(
            `${pc.blue('Blue')}: ${blue.guard} | Wounds: ${blue.wounds}/2 | Set Aside: ${blue.setAsideCard ?? 'none'}`,
        )

        const firstOptions = getAvailablePlays(red).map(formatPlayOption)
        const action1 = await select({
            message: 'Choose Action 1:',
            options: firstOptions,
        })
        if (isCancel(action1)) {
            cancel('Duel cancelled.')
            process.exit(0)
        }

        const secondOptions = getValidSecondPlays(red, action1).map(formatPlayOption)
        const action2 = await select({
            message: 'Choose Action 2:',
            options: secondOptions,
        })
        if (isCancel(action2)) {
            cancel('Duel cancelled.')
            process.exit(0)
        }

        const blueSelection = randomBot.selectRound(state, 1)
        const outcome = resolveRound(state, [[action1, action2], blueSelection])

        log.info(`Action 1: Red [${outcome.action1.plays[0]}] vs Blue [${outcome.action1.plays[1]}]`)
        for (const event of outcome.action1.events) {
            log.step(event)
        }
        log.message(renderBoard(outcome.action1.stateAfter, { color: true }))

        if (outcome.action2) {
            log.info(`Action 2: Red [${outcome.action2.plays[0]}] vs Blue [${outcome.action2.plays[1]}]`)
            for (const event of outcome.action2.events) {
                log.step(event)
            }
            log.message(renderBoard(outcome.action2.stateAfter, { color: true }))
        }

        state = outcome.stateAfter
    }

    log.message(`\n${renderBoard(state, { color: true })}`)
    const winnerLabel = state.winner === 0 ? pc.red(pc.bold('Red (You)')) : pc.blue(pc.bold('Blue (AI)'))
    outro(`${winnerLabel} wins in ${state.round} rounds!`)
}

main().catch((err) => {
    console.error(err)
    process.exit(1)
})
