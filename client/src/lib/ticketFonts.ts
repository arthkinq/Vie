import { ticketHeadingFont, type TicketFontId } from './ticketStyle'

const BODY_FONT_SAMPLE = 'Статус Оценка Дата/Время Место Отзыв 0123456789 Ретро архив фильмов'

/**
 * Загружает шрифты для билета перед его отрисовкой.
 */
export async function loadTicketFonts(fontId: TicketFontId, title: string): Promise<void> {
  if (typeof document === 'undefined' || !document.fonts?.load) return

  try {
    await Promise.all([
      document.fonts.load(ticketHeadingFont(fontId), `${title} VIE`),
      document.fonts.load('400 14px "Roboto Serif"', BODY_FONT_SAMPLE),
    ])
  } catch {
    console.warn('Failed to load ticket fonts.')
  }
}
