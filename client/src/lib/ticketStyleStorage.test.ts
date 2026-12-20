import { describe, expect, it, vi } from 'vitest'
import { DEFAULT_TICKET_STYLE, type TicketStyle } from './ticketStyle'
import {
  loadTicketStyle,
  parseTicketStyle,
  saveTicketStyle,
  TICKET_STYLE_STORAGE_KEY,
} from './ticketStyleStorage'

function createFakeStorage(initial: Record<string, string> = {}) {
  const data = new Map(Object.entries(initial))
  return {
    getItem: vi.fn((key: string) => data.get(key) ?? null),
    setItem: vi.fn((key: string, value: string) => {
      data.set(key, value)
    }),
  }
}

const customStyle: TicketStyle = {
  shape: 'ribbed',
  palette: 'red',
  font: 'oswald',
  pattern: 'triangles',
}

describe('ticketStyleStorage', () => {
  it('returns defaults when nothing is saved', () => {
    expect(loadTicketStyle(createFakeStorage())).toEqual(DEFAULT_TICKET_STYLE)
  })

  it('returns defaults when storage is unavailable', () => {
    expect(loadTicketStyle(null)).toEqual(DEFAULT_TICKET_STYLE)
  })

  it('restores a saved style', () => {
    const storage = createFakeStorage()
    saveTicketStyle(customStyle, storage)

    expect(storage.setItem).toHaveBeenCalledWith(
      TICKET_STYLE_STORAGE_KEY,
      JSON.stringify(customStyle),
    )
    expect(loadTicketStyle(storage)).toEqual(customStyle)
  })

  it('falls back to defaults on broken JSON', () => {
    expect(parseTicketStyle('{not json')).toEqual(DEFAULT_TICKET_STYLE)
  })

  it('falls back to defaults when the saved value is not an object', () => {
    for (const raw of ['null', '42', '"text"', '[]', 'true']) {
      expect(parseTicketStyle(raw)).toEqual(DEFAULT_TICKET_STYLE)
    }
  })

  it('replaces only invalid fields and keeps the valid ones', () => {
    const raw = JSON.stringify({ shape: 'hexagon', palette: 'green', font: 42, pattern: 'stripes' })

    expect(parseTicketStyle(raw)).toEqual({
      shape: DEFAULT_TICKET_STYLE.shape,
      palette: 'green',
      font: DEFAULT_TICKET_STYLE.font,
      pattern: 'stripes',
    })
  })

  it('ignores unknown extra fields', () => {
    const raw = JSON.stringify({ ...customStyle, extra: 'value' })
    expect(parseTicketStyle(raw)).toEqual(customStyle)
  })

  it('does not throw when reading from storage fails', () => {
    const storage = {
      getItem: vi.fn(() => {
        throw new Error('denied')
      }),
      setItem: vi.fn(),
    }

    expect(loadTicketStyle(storage)).toEqual(DEFAULT_TICKET_STYLE)
  })

  it('does not throw when writing to storage fails', () => {
    const storage = {
      getItem: vi.fn(),
      setItem: vi.fn(() => {
        throw new Error('quota exceeded')
      }),
    }

    expect(() => saveTicketStyle(customStyle, storage)).not.toThrow()
    expect(() => saveTicketStyle(customStyle, null)).not.toThrow()
  })
})
