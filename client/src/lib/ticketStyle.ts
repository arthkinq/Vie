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

/**
 * Шрифты для билета
 */
export const TICKET_FONT_IDS = ['pixelify', 'oswald', 'sofia', 'oi'] as const

export type TicketFontId = (typeof TICKET_FONT_IDS)[number]

export interface TicketFont {
  family: string
  weight: number
  size: number
}

export const TICKET_FONTS: Record<TicketFontId, TicketFont> = {
  pixelify: { family: '"Press Start 2P", sans-serif', weight: 400, size: 22 },
  oswald: { family: '"Oswald", sans-serif', weight: 700, size: 28 },
  sofia: { family: '"Sofia Sans Extra Condensed", "Oswald", sans-serif', weight: 700, size: 32 },
  oi: { family: '"Oi", "Sofia Sans Extra Condensed", serif', weight: 400, size: 26 },
}

export function ticketHeadingFont(fontId: TicketFontId): string {
  const { weight, size, family } = TICKET_FONTS[fontId]
  return `${weight} ${size}px ${family}`
}

/**
 * Узоры фона
 */
export const TICKET_PATTERN_IDS = ['stars', 'stripes', 'triangles', 'solid'] as const

export type TicketPatternId = (typeof TICKET_PATTERN_IDS)[number]

export const TICKET_PATTERN_COLOR = 'rgba(250, 208, 59, 0.2)'

export interface TicketStyle {
  shape: TicketShapeId
  palette: TicketPaletteId
  font: TicketFontId
  pattern: TicketPatternId
}

export const DEFAULT_TICKET_STYLE: TicketStyle = {
  shape: 'rounded',
  palette: 'yellow',
  font: 'sofia',
  pattern: 'stars',
}
