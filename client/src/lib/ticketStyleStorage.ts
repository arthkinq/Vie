import {
  DEFAULT_TICKET_STYLE,
  TICKET_FONT_IDS,
  TICKET_PALETTE_IDS,
  TICKET_PATTERN_IDS,
  TICKET_SHAPES,
  type TicketStyle,
} from './ticketStyle'

export const TICKET_STYLE_STORAGE_KEY = 'vie:ticket-style'

type StorageLike = Pick<Storage, 'getItem' | 'setItem'>

/** localStorage может быть недоступен */
function getDefaultStorage(): StorageLike | null {
  try {
    return typeof window === 'undefined' ? null : window.localStorage
  } catch {
    return null
  }
}

/** Возвращает значение, только если оно есть в списке допустимых, иначе запасное */
function pickId<T extends readonly string[]>(
  ids: T,
  value: unknown,
  fallback: T[number],
): T[number] {
  return typeof value === 'string' && (ids as readonly string[]).includes(value) ? value : fallback
}

/**
 * Разбирает сохранённую строку
 */
export function parseTicketStyle(raw: string | null): TicketStyle {
  if (!raw) return DEFAULT_TICKET_STYLE

  try {
    const data: unknown = JSON.parse(raw)
    if (typeof data !== 'object' || data === null || Array.isArray(data)) {
      return DEFAULT_TICKET_STYLE
    }

    const saved = data as Record<string, unknown>
    return {
      shape: pickId(TICKET_SHAPES, saved.shape, DEFAULT_TICKET_STYLE.shape),
      palette: pickId(TICKET_PALETTE_IDS, saved.palette, DEFAULT_TICKET_STYLE.palette),
      font: pickId(TICKET_FONT_IDS, saved.font, DEFAULT_TICKET_STYLE.font),
      pattern: pickId(TICKET_PATTERN_IDS, saved.pattern, DEFAULT_TICKET_STYLE.pattern),
    }
  } catch {
    return DEFAULT_TICKET_STYLE
  }
}

export function loadTicketStyle(storage: StorageLike | null = getDefaultStorage()): TicketStyle {
  if (!storage) return DEFAULT_TICKET_STYLE

  try {
    return parseTicketStyle(storage.getItem(TICKET_STYLE_STORAGE_KEY))
  } catch {
    return DEFAULT_TICKET_STYLE
  }
}

export function saveTicketStyle(
  style: TicketStyle,
  storage: StorageLike | null = getDefaultStorage(),
): void {
  if (!storage) return

  try {
    storage.setItem(TICKET_STYLE_STORAGE_KEY, JSON.stringify(style))
  } catch {
    console.error('Failed to save ticket style')
  }
}
