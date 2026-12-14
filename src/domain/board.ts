import pc from 'picocolors'
import { BOARD_SIZE, HIGH_GUARD, type DuelState, type WarriorState } from './types.ts'

export interface RenderBoardOptions {
    readonly color?: boolean
}

function formatGlyph(warrior: WarriorState, color: boolean): string {
    const glyph = warrior.guard === HIGH_GUARD ? 'Λ' : 'V'
    if (!color) return glyph
    return warrior.id === 'red' ? pc.red(pc.bold(glyph)) : pc.blue(pc.bold(glyph))
}

function formatWound(warrior: WarriorState, color: boolean): string {
    if (warrior.wounds === 0) return ' '
    const mark = '•'
    if (!color) return mark
    return warrior.id === 'red' ? pc.red(mark) : pc.blue(mark)
}

/**
 * Renders the 5-space board using the layout from readme.md:
 *   ..Λ.V.  (or ..VΛ.. when sharing a space)
 *      •    (wound dot below each wounded warrior)
 */
export function renderBoard(
    state: DuelState,
    options: RenderBoardOptions = {},
): string {
    const color = options.color ?? false
    const top = Array.from({ length: BOARD_SIZE }, () => '.')
    const bottom = Array.from({ length: BOARD_SIZE }, () => ' ')

    const [red, blue] = state.warriors

    if (red.position === blue.position) {
        top[red.position] = formatGlyph(red, color) + formatGlyph(blue, color)
        const redWound = formatWound(red, color)
        const blueWound = formatWound(blue, color)
        bottom[red.position] = redWound + blueWound
    } else {
        top[red.position] = formatGlyph(red, color)
        bottom[red.position] = formatWound(red, color)
        top[blue.position] = formatGlyph(blue, color)
        bottom[blue.position] = formatWound(blue, color)
    }

    return `${top.join('')}\n${bottom.join('')}`
}
