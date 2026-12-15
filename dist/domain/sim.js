import { createDuel, resolveRound } from "./duel.js";
export function runSimulation(options) {
    const { games, p1, p2, maxRounds = 100, rng = Math.random } = options;
    let redWins = 0;
    let blueWins = 0;
    let draws = 0;
    let totalRounds = 0;
    for (let i = 0; i < games; i++) {
        let state = createDuel(rng);
        let roundsPlayed = 0;
        while (state.winner === null && roundsPlayed < maxRounds) {
            const p1Sel = p1.selectRound(state, 0, rng);
            const p2Sel = p2.selectRound(state, 1, rng);
            const outcome = resolveRound(state, [p1Sel, p2Sel]);
            roundsPlayed = outcome.round;
            state = outcome.stateAfter;
        }
        totalRounds += roundsPlayed;
        if (state.winner === 0) {
            redWins++;
        }
        else if (state.winner === 1) {
            blueWins++;
        }
        else {
            draws++;
        }
    }
    return {
        games,
        redWins,
        blueWins,
        draws,
        averageRounds: games > 0 ? totalRounds / games : 0,
    };
}
