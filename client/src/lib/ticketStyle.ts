/**
 * Настройки внешнего вида билета, выбираемые в редакторе.
 */

export const TICKET_SHAPES = ['rect', 'rounded', 'ribbed-notched', 'ribbed'] as const

/**
 * rect           - прямоугольный без выемок
 * rounded        - закруглённый с выемками
 * ribbed-notched - ребристый с выемками
 * ribbed         - ребристый без выемок
 */
export type TicketShapeId = (typeof TICKET_SHAPES)[number]

/** Базовые цвета: три фирменных + белый и чёрный для полей */
export const TICKET_COLORS = {
  yellow: '#FFFBAA',
  green: '#103A3A',
  red: '#920003',
  white: '#FFFFFF',
  black: '#000000',
} as const

/**
 * Роли цветов в палитре.
 */
export interface TicketPalette {
  background: string // фон билета
  heading: string // название фильма, «VIE», «itmo.vie.ru»
  subtitle: string // подписи полей, строка жанров, «Ретро архив», «Отсканируй»
  frame: string // внутренние рамки, обводка полей и QR
}

export const TICKET_PALETTE_IDS = ['yellow', 'green', 'red', 'yellow-inverse'] as const

export type TicketPaletteId = (typeof TICKET_PALETTE_IDS)[number]

const { yellow, green, red } = TICKET_COLORS

export const TICKET_PALETTES: Record<TicketPaletteId, TicketPalette> = {
  yellow: { background: yellow, heading: green, subtitle: red, frame: red },
  green: { background: green, heading: yellow, subtitle: yellow, frame: red },
  red: { background: red, heading: yellow, subtitle: yellow, frame: green },
  'yellow-inverse': { background: yellow, heading: red, subtitle: green, frame: green },
}

export interface TicketStyle {
  shape: TicketShapeId
  palette: TicketPaletteId
}

export const DEFAULT_TICKET_STYLE: TicketStyle = {
  shape: 'rounded',
  palette: 'yellow',
}
