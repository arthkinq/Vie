import { describe, expect, it, vi } from 'vitest'
import { drawTicket, TICKET_HEIGHT, TICKET_WIDTH, type TicketDrawData } from './drawTicket'
import {
  TICKET_COLORS,
  TICKET_FONT_IDS,
  TICKET_FONTS,
  TICKET_PATTERN_COLOR,
  TICKET_PATTERN_IDS,
  TICKET_PALETTE_IDS,
  TICKET_PALETTES,
  TICKET_SHAPES,
  type TicketShapeId,
} from './ticketStyle'

function createMockContext(measureTextWidth?: (text: string) => number) {
  const calls = {
    fillText: [] as { text: string; x: number; y: number; color: string; font: string }[],
    stroke: 0,
    fill: 0,
    clearRect: [] as [number, number, number, number][],
    fillRect: [] as [number, number, number, number][],
  }

  const ctx = {
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    font: '',
    textAlign: 'left',
    clearRect: vi.fn((x: number, y: number, w: number, h: number) => {
      calls.clearRect.push([x, y, w, h])
    }),
    beginPath: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    arc: vi.fn(),
    closePath: vi.fn(),
    save: vi.fn(),
    setLineDash: vi.fn(),
    restore: vi.fn(),
    clip: vi.fn(),
    translate: vi.fn(),
    rotate: vi.fn(),
    fill: vi.fn(() => {
      calls.fill++
    }),
    stroke: vi.fn(() => {
      calls.stroke++
    }),
    fillRect: vi.fn((x: number, y: number, w: number, h: number) => {
      calls.fillRect.push([x, y, w, h])
    }),
    strokeRect: vi.fn(),
    fillText: vi.fn((text: string, x: number, y: number) => {
      calls.fillText.push({ text, x, y, color: String(ctx.fillStyle), font: String(ctx.font) })
    }),
    measureText: vi.fn((text: string) => ({
      width: measureTextWidth ? measureTextWidth(text) : text.length * 8,
    })),
  } as unknown as CanvasRenderingContext2D

  return { ctx, calls }
}

describe('drawTicket', () => {
  it('exports correct standard ticket dimensions', () => {
    expect(TICKET_WIDTH).toBe(863)
    expect(TICKET_HEIGHT).toBe(385)
  })

  it('draws ticket with full custom dataset', () => {
    const { ctx, calls } = createMockContext()

    const data: TicketDrawData = {
      title: 'Интерстеллар',
      year: 2014,
      genres: ['Фантастика', 'Драма'],
      ageRating: '16+',
      rating: 9,
      status: 'Просмотрен',
      dateTime: '25.12.2024 | 18:00',
      seat: '1 ряд 5 место',
      review: 'Потрясающий фильм о путешествии сквозь пространство.',
    }

    drawTicket(ctx, data)

    expect(calls.clearRect).toEqual([[0, 0, TICKET_WIDTH, TICKET_HEIGHT]])
    expect(calls.fill).toBeGreaterThan(0)
    expect(calls.stroke).toBeGreaterThan(0)

    const renderedTexts = calls.fillText.map((item) => item.text)
    expect(renderedTexts).toContain('ИНТЕРСТЕЛЛАР')
    expect(renderedTexts).toContain('2014')
    expect(renderedTexts).toContain('16+')
    expect(renderedTexts).toContain('9/10')
    expect(renderedTexts).toContain('Просмотрен')
    expect(renderedTexts).toContain('25.12.2024 | 18:00')
    expect(renderedTexts).toContain('1 ряд 5 место')
    expect(renderedTexts).toContain('VIE')
    expect(renderedTexts).toContain('Ретро архив')
    expect(renderedTexts).toContain('фильмов')
    expect(renderedTexts).toContain(window.location.hostname)
    expect(renderedTexts).toContain('Отсканируй,')
  })

  it('uses fallbacks when optional fields are omitted', () => {
    const { ctx, calls } = createMockContext()

    drawTicket(ctx, { title: '' })

    const renderedTexts = calls.fillText.map((item) => item.text)
    expect(renderedTexts).toContain('INTERSTELLAR')
    expect(renderedTexts).toContain('2024')
    expect(renderedTexts).toContain('12+')
    expect(renderedTexts).toContain('Любимый')
    expect(renderedTexts).toContain('—')
    expect(renderedTexts).toContain('22.11.2004 | 19:30:28')
    expect(renderedTexts).toContain('22 ряд 55 место')
    expect(renderedTexts).toContain('VIE')
  })

  it('supports custom canvas width and height', () => {
    const { ctx, calls } = createMockContext()

    drawTicket(ctx, { title: 'Начало' }, 900, 400)

    expect(calls.clearRect).toEqual([[0, 0, 900, 400]])
  })

  it('handles empty genres array by falling back to default genre', () => {
    const { ctx, calls } = createMockContext()

    drawTicket(ctx, {
      title: 'Фильм',
      genres: [],
    })

    const renderedTexts = calls.fillText.map((item) => item.text)
    expect(renderedTexts).toContain('Приключения')
  })

  it('shows a placeholder when the review is missing or blank', () => {
    for (const review of [undefined, '', '   ']) {
      const { ctx, calls } = createMockContext()
      drawTicket(ctx, { title: 'Тест', review })
      const renderedTexts = calls.fillText.map((item) => item.text)
      expect(renderedTexts).toContain('Отзыв пока не оставлен')
    }
  })

  it('trims the review before drawing it', () => {
    const { ctx, calls } = createMockContext()
    drawTicket(ctx, { title: 'Тест', review: '  Отлично  ' })
    const renderedTexts = calls.fillText.map((item) => item.text)
    expect(renderedTexts).toContain('Отлично')
    expect(renderedTexts).not.toContain('Отзыв пока не оставлен')
  })

  it('truncates very long titles using fitText', () => {
    const { ctx, calls } = createMockContext((text) => text.length * 20)

    drawTicket(ctx, {
      title:
        'Очень длинное название фильма, которое определенно не поместится в одну строку билета',
    })

    const titleCall = calls.fillText.find((item) => item.y === 88 && item.x === 66)
    expect(titleCall).toBeDefined()
    expect(titleCall?.text.endsWith('…')).toBe(true)
  })

  it('handles fitText when maxWidth is zero or negative', () => {
    const { ctx } = createMockContext((text) => {
      if (text.includes('2024') || text.includes('12+')) return 1000
      return text.length * 10
    })

    expect(() => {
      drawTicket(ctx, { title: 'Тест', year: 2024, ageRating: '12+' })
    }).not.toThrow()
  })

  it('renders multiline review with newlines and text wrapping', () => {
    const { ctx, calls } = createMockContext((text) => text.length * 5)

    const multilineReview =
      'Первый абзац длинного отзыва для проверки переноса слов.\nВторой абзац отзыва.'

    drawTicket(ctx, {
      title: 'Тест',
      review: multilineReview,
    })

    const renderedTexts = calls.fillText.map((item) => item.text)
    const hasFirstParagraphPart = renderedTexts.some((t) => t.includes('Первый'))
    const hasSecondParagraphPart = renderedTexts.some((t) => t.includes('Второй'))

    expect(hasFirstParagraphPart).toBe(true)
    expect(hasSecondParagraphPart).toBe(true)
  })

  it('breaks multiline review when text height exceeds field bounds', () => {
    const { ctx, calls } = createMockContext(() => 10)

    const veryLongReview = Array.from({ length: 30 }, (_, i) => `Строка ${i + 1}`).join('\n')

    drawTicket(ctx, {
      title: 'Тест',
      review: veryLongReview,
    })

    const renderedLines = calls.fillText
      .filter((item) => item.text.startsWith('Строка'))
      .map((item) => item.text)

    // Should stop before reaching line 30
    expect(renderedLines.length).toBeLessThan(30)
    expect(renderedLines.length).toBeGreaterThan(0)
  })
})

describe('drawTicket shapes', () => {
  const arcCount = (shape?: TicketShapeId) => {
    const { ctx } = createMockContext()
    drawTicket(ctx, { title: 'Тест', style: shape ? { shape } : undefined })
    return vi.mocked(ctx.arc).mock.calls.length
  }

  it('renders every shape without throwing', () => {
    for (const shape of TICKET_SHAPES) {
      const { ctx } = createMockContext()
      expect(() => drawTicket(ctx, { title: 'Тест', style: { shape } })).not.toThrow()
    }
  })

  it('rect shape has no corner or notch arcs in the outer contour', () => {
    // у прямоугольной формы дуг меньше, чем у любой другой
    for (const shape of TICKET_SHAPES.filter((s) => s !== 'rect')) {
      expect(arcCount('rect')).toBeLessThan(arcCount(shape))
    }
  })

  it('ribbed shapes draw more arcs than rounded one', () => {
    expect(arcCount('ribbed')).toBeGreaterThan(arcCount('rounded'))
  })

  it('notches add arcs to the ribbed shape', () => {
    expect(arcCount('ribbed-notched')).toBeGreaterThan(arcCount('ribbed'))
  })

  it('uses the default shape when style is omitted', () => {
    expect(arcCount()).toBe(arcCount('rounded'))
  })
})

describe('drawTicket palettes', () => {
  const textColor = (paletteId: (typeof TICKET_PALETTE_IDS)[number], text: string) => {
    const { ctx, calls } = createMockContext()
    drawTicket(ctx, { title: 'Тест', style: { palette: paletteId } })
    return calls.fillText.find((item) => item.text === text)?.color
  }

  it('applies palette roles to headings and subtitles', () => {
    for (const id of TICKET_PALETTE_IDS) {
      const palette = TICKET_PALETTES[id]
      expect(textColor(id, 'ТЕСТ')).toBe(palette.heading)
      expect(textColor(id, 'VIE')).toBe(palette.heading)
      expect(textColor(id, 'Статус')).toBe(palette.subtitle)
      expect(textColor(id, 'Отсканируй,')).toBe(palette.subtitle)
    }
  })

  it('always draws text inside fields in black', () => {
    for (const id of TICKET_PALETTE_IDS) {
      expect(textColor(id, 'Любимый')).toBe(TICKET_COLORS.black)
    }
  })

  it('fills the ticket background with the palette background', () => {
    const { ctx } = createMockContext()
    const fillStyles: string[] = []
    vi.mocked(ctx.fill).mockImplementation(() => {
      fillStyles.push(String(ctx.fillStyle))
    })

    drawTicket(ctx, { title: 'Тест', style: { palette: 'red' } })

    expect(fillStyles[0]).toBe(TICKET_PALETTES.red.background)
  })

  it('has readable subtitles: subtitle color differs from background in every palette', () => {
    for (const id of TICKET_PALETTE_IDS) {
      const palette = TICKET_PALETTES[id]
      expect(palette.subtitle).not.toBe(palette.background)
      expect(palette.heading).not.toBe(palette.background)
    }
  })

  it('uses the default palette when style is omitted', () => {
    expect(textColor('yellow', 'Статус')).toBe(TICKET_PALETTES.yellow.subtitle)
    const { ctx, calls } = createMockContext()
    drawTicket(ctx, { title: 'Тест' })
    expect(calls.fillText.find((item) => item.text === 'Статус')?.color).toBe(
      TICKET_PALETTES.yellow.subtitle,
    )
  })
})

describe('drawTicket fonts', () => {
  const fontOf = (fontId: (typeof TICKET_FONT_IDS)[number] | undefined, text: string) => {
    const { ctx, calls } = createMockContext()
    drawTicket(ctx, { title: 'Тест', style: fontId ? { font: fontId } : undefined })
    return calls.fillText.find((item) => item.text === text)?.font
  }

  it('uses the selected font for the title and for VIE', () => {
    for (const id of TICKET_FONT_IDS) {
      const { family, size, weight } = TICKET_FONTS[id]
      expect(fontOf(id, 'ТЕСТ')).toBe(`${weight} ${size}px ${family}`)
      expect(fontOf(id, 'VIE')).toBe(fontOf(id, 'ТЕСТ'))
    }
  })

  it('keeps Roboto Serif for the rest of the text regardless of the font', () => {
    for (const id of TICKET_FONT_IDS) {
      expect(fontOf(id, 'Статус')).toContain('Roboto Serif')
      expect(fontOf(id, window.location.hostname)).toContain('Roboto Serif')
    }
  })

  it('uses the default font when style is omitted', () => {
    expect(fontOf(undefined, 'ТЕСТ')).toBe(fontOf('sofia', 'ТЕСТ'))
  })

  it('truncates long titles with every font', () => {
    for (const id of TICKET_FONT_IDS) {
      const { ctx, calls } = createMockContext((text) => text.length * 20)
      drawTicket(ctx, {
        title: 'Очень длинное название фильма, которое точно не поместится в одну строку',
        style: { font: id },
      })
      const title = calls.fillText.find((item) => item.x === 66 && item.y === 88)
      expect(title?.text.endsWith('…')).toBe(true)
    }
  })
})

describe('drawTicket patterns', () => {
  const draw = (pattern?: (typeof TICKET_PATTERN_IDS)[number]) => {
    const { ctx, calls } = createMockContext()
    drawTicket(ctx, { title: 'Тест', style: pattern ? { pattern } : undefined })
    return { ctx, calls }
  }

  it('draws no pattern for the solid background', () => {
    const { ctx, calls } = draw('solid')
    expect(ctx.clip).not.toHaveBeenCalled()
    const stars = draw('stars').calls
    expect(calls.fill).toBeLessThan(stars.fill)
  })

  it('tiles stars and triangles as many filled shapes', () => {
    const solidFills = draw('solid').calls.fill
    expect(draw('stars').calls.fill).toBeGreaterThan(solidFills + 50)
    expect(draw('triangles').calls.fill).toBeGreaterThan(solidFills + 50)
  })

  it('draws stripes rotated by 45 degrees', () => {
    const { ctx, calls } = draw('stripes')
    expect(ctx.rotate).toHaveBeenCalledWith(Math.PI / 4)
    expect(calls.fillRect.length).toBeGreaterThan(draw('solid').calls.fillRect.length + 10)
  })

  it('clips the pattern to the ticket shape', () => {
    for (const id of TICKET_PATTERN_IDS.filter((p) => p !== 'solid')) {
      const { ctx } = draw(id)
      expect(ctx.clip).toHaveBeenCalledTimes(1)
    }
  })

  it('draws the pattern before frames, fields and text', () => {
    for (const id of TICKET_PATTERN_IDS.filter((p) => p !== 'solid')) {
      const { ctx } = draw(id)
      const clipOrder = vi.mocked(ctx.clip).mock.invocationCallOrder[0]
      const firstTextOrder = vi.mocked(ctx.fillText).mock.invocationCallOrder[0]
      expect(clipOrder).toBeLessThan(firstTextOrder)
    }
  })

  it('uses the pattern color with 20% opacity', () => {
    const { ctx } = createMockContext()
    const fillStyles: string[] = []
    vi.mocked(ctx.fill).mockImplementation(() => {
      fillStyles.push(String(ctx.fillStyle))
    })
    drawTicket(ctx, { title: 'Тест', style: { pattern: 'stars' } })
    expect(fillStyles[1]).toBe(TICKET_PATTERN_COLOR)
    expect(TICKET_PATTERN_COLOR).toBe('rgba(250, 208, 59, 0.2)')
  })

  it('uses stars by default', () => {
    expect(draw().calls.fill).toBe(draw('stars').calls.fill)
  })
})

describe('drawTicket perforation and QR', () => {
  const allDark = Array.from({ length: 21 }, () => Array.from({ length: 21 }, () => true))

  it('draws a dashed tear line between the notches', () => {
    const { ctx } = createMockContext()
    drawTicket(ctx, { title: 'Тест' })

    expect(ctx.setLineDash).toHaveBeenCalledWith([6, 6])
    expect(ctx.moveTo).toHaveBeenCalledWith(618, 24)
    expect(ctx.lineTo).toHaveBeenCalledWith(618, TICKET_HEIGHT - 24)
  })

  it('draws the tear line for every shape', () => {
    for (const shape of TICKET_SHAPES) {
      const { ctx } = createMockContext()
      drawTicket(ctx, { title: 'Тест', style: { shape } })
      expect(ctx.setLineDash).toHaveBeenCalledWith([6, 6])
    }
  })

  it('draws only the empty white box while the QR code is not ready', () => {
    const { calls } = (() => {
      const mock = createMockContext()
      drawTicket(mock.ctx, { title: 'Тест', qr: null })
      return mock
    })()

    expect(calls.fillRect).toContainEqual([692, 156, 104, 104])
    expect(calls.fillRect).not.toContainEqual([702, 166, 84, 4])
  })

  it('draws QR modules inside the box with whole-pixel module size', () => {
    const { ctx, calls } = createMockContext()
    drawTicket(ctx, { title: 'Тест', qr: allDark })

    expect(calls.fillRect).toContainEqual([702, 166, 84, 4])
    expect(calls.fillRect).toContainEqual([702, 166 + 20 * 4, 84, 4])
  })

  it('merges consecutive dark modules in a row into one rectangle', () => {
    const { ctx, calls } = createMockContext()
    const matrix = allDark.map((row, r) => row.map((_, c) => !(r === 0 && c === 10)))
    drawTicket(ctx, { title: 'Тест', qr: matrix })

    expect(calls.fillRect).toContainEqual([702, 166, 40, 4]) // модули 0..9
    expect(calls.fillRect).toContainEqual([702 + 11 * 4, 166, 40, 4]) // модули 11..20
  })

  it('does not throw for an empty QR matrix', () => {
    const { ctx } = createMockContext()
    expect(() => drawTicket(ctx, { title: 'Тест', qr: [] })).not.toThrow()
  })
})
