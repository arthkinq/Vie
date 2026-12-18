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

export interface TicketStyle {
  shape: TicketShapeId
}

export const DEFAULT_TICKET_STYLE: TicketStyle = {
  shape: 'rounded',
}
