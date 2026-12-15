import { heuristicBot } from './heuristic.ts'
import { randomBot, type BotStrategy } from './random.ts'

const BOTS: Record<string, BotStrategy> = {
    random: randomBot,
    heuristic: heuristicBot,
}

export function getBot(name: string): BotStrategy {
    const bot = BOTS[name]
    if (!bot) {
        const available = Object.keys(BOTS).join(', ')
        throw new Error(`Unknown bot "${name}". Available bots: ${available}`)
    }
    return bot
}
