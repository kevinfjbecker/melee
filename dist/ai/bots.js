import { heuristicBot } from "./heuristic.js";
import { randomBot } from "./random.js";
const BOTS = {
    random: randomBot,
    heuristic: heuristicBot,
};
export function getBot(name) {
    const bot = BOTS[name];
    if (!bot) {
        const available = Object.keys(BOTS).join(', ');
        throw new Error(`Unknown bot "${name}". Available bots: ${available}`);
    }
    return bot;
}
