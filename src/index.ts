import { cancel, intro, isCancel, log, outro, select } from '@clack/prompts'
import pc from 'picocolors'
import { getBot } from './ai/bots.ts'
import type { BotStrategy } from './ai/random.ts'
import { renderBoard } from './domain/board.ts'
import { createDuel, resolveRound } from './domain/duel.ts'
import { getAvailablePlays, getValidSecondPlays } from './domain/plays.ts'
import { runSimulation } from './domain/sim.ts'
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

function getFlagValue(args: readonly string[], flag: string): string | undefined {
    const idx = args.indexOf(flag)
    if (idx === -1 || idx + 1 >= args.length) return undefined
    return args[idx + 1]
}

function runHeadless(p1: BotStrategy, p2: BotStrategy, maxRounds = 100): void {
    let state = createDuel()
    console.log(`MELEE (headless): Red [${p1.name}] vs Blue [${p2.name}]`)

    while (state.winner === null && state.round <= maxRounds) {
        console.log(`\n--- Round ${state.round} ---`)
        console.log(renderBoard(state))
        const p1Sel = p1.selectRound(state, 0)
        const p2Sel = p2.selectRound(state, 1)
        const outcome = resolveRound(state, [p1Sel, p2Sel])

        console.log(`Action 1: Red [${outcome.action1.plays[0]}] vs Blue [${outcome.action1.plays[1]}]`)
        for (const event of outcome.action1.events) console.log(`  - ${event}`)
        if (outcome.action2) {
            console.log(`Action 2: Red [${outcome.action2.plays[0]}] vs Blue [${outcome.action2.plays[1]}]`)
            for (const event of outcome.action2.events) console.log(`  - ${event}`)
        }
        state = outcome.stateAfter
    }

    console.log(`\n${renderBoard(state)}`)
    if (state.winner === 0) console.log(`Red (${p1.name}) wins in ${state.round} rounds!`)
    else if (state.winner === 1) console.log(`Blue (${p2.name}) wins in ${state.round} rounds!`)
    else console.log(`Draw after ${maxRounds} rounds.`)
}

async function main(): Promise<void> {
    const args = process.argv.slice(2)
    const botName = getFlagValue(args, '--bot') ?? 'heuristic'
    const p1Bot = getBot(getFlagValue(args, '--p1') ?? botName)
    const p2Bot = getBot(getFlagValue(args, '--p2') ?? botName)

    const simArg = getFlagValue(args, '--sim')
    if (simArg !== undefined) {
        const games = Number.parseInt(simArg, 10)
        if (!Number.isFinite(games) || games <= 0) {
            throw new Error(`Invalid --sim count: ${simArg}`)
        }
        const result = runSimulation({ games, p1: p1Bot, p2: p2Bot })
        console.log(
            `Simulated ${result.games} games: Red (${p1Bot.name}) vs Blue (${p2Bot.name})`,
        )
        console.log(`Red wins: ${result.redWins}`)
        console.log(`Blue wins: ${result.blueWins}`)
        console.log(`Draws: ${result.draws}`)
        console.log(`Average rounds: ${result.averageRounds.toFixed(2)}`)
        return
    }

    if (args.includes('--headless')) {
        runHeadless(p1Bot, p2Bot)
        return
    }

    intro(pc.bold('MELEE — Kiri-ai: The Duel'))

    let state = createDuel()
    log.info(`You are ${pc.red(pc.bold('Red'))}. Opponent is ${pc.blue(pc.bold('Blue'))} (${p2Bot.name} AI).`)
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

        const blueSelection = p2Bot.selectRound(state, 1)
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
