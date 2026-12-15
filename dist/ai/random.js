import { getValidRoundSelections } from "../domain/plays.js";
export const randomBot = {
    name: 'random',
    selectRound(state, warriorIndex, rng = Math.random) {
        const options = getValidRoundSelections(state.warriors[warriorIndex]);
        const idx = Math.floor(rng() * options.length);
        return options[idx];
    },
};
