import {
  DEFAULT_TICKET_STYLE,
  TICKET_COLORS,
  TICKET_PALETTES,
  TICKET_PATTERN_COLOR,
  ticketHeadingFont,
  type TicketPalette,
  type TicketPatternId,
  type TicketShapeId,
  type TicketStyle,
} from './ticketStyle'
import type { QrMatrix } from './qr'

export interface TicketDrawData {
  title: string
  year?: number
  genres?: string[]
  ageRating?: string
  rating?: number
  status?: string
  dateTime?: string
  seat?: string
  review?: string
  qr?: QrMatrix | null
  style?: Partial<TicketStyle>
}

// Точные размеры из Figma (862.7 x 384.52)
export const TICKET_WIDTH = 863
export const TICKET_HEIGHT = 385

// Шрифт основного текста. Шрифт названия и «VIE» выбирается в редакторе
const BODY_FONT = '"Roboto Serif", Georgia, serif'

// Геометрия
const TEAR_X = 618 // центр промежутка между рамками
const NOTCH_RADIUS = 18
const CORNER_RADIUS = 32 // скругление углов у формы «rounded»
const CONCAVE_RADIUS = 36 // вогнутые углы у ребристых форм
const SCALLOP_COUNT = 18 // количество «рёбер» на каждой боковой стороне
const FRAME_RADIUS = 30
const FRAME_PADDING = 30
const FRAME_GAP = 74
const FRAME_TOP = FRAME_PADDING
const FRAME_HEIGHT = TICKET_HEIGHT - FRAME_PADDING * 2 // 325
const LEFT_FRAME_X = FRAME_PADDING
const LEFT_FRAME_W = 551
const RIGHT_FRAME_X = LEFT_FRAME_X + LEFT_FRAME_W + FRAME_GAP // 655
const RIGHT_FRAME_W = TICKET_WIDTH - FRAME_PADDING - RIGHT_FRAME_X // 178

const CONTENT_INSET = 36 // отступ содержимого от внутренней рамки
const HEADLINE_BASELINE = 88 // общая базовая линия названия и «VIE»

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.lineTo(x + w - r, y)
  ctx.arc(x + w - r, y + r, r, -Math.PI / 2, 0)
  ctx.lineTo(x + w, y + h - r)
  ctx.arc(x + w - r, y + h - r, r, 0, Math.PI / 2)
  ctx.lineTo(x + r, y + h)
  ctx.arc(x + r, y + h - r, r, Math.PI / 2, Math.PI)
  ctx.lineTo(x, y + r)
  ctx.arc(x + r, y + r, r, Math.PI, -Math.PI / 2)
  ctx.closePath()
}

interface ShapeSpec {
  corner: 'sharp' | 'round' | 'concave'
  ribbed: boolean // волна по левому и правому краю
  notches: boolean // круглые вырезы на линии отрыва
}

const SHAPE_SPECS: Record<TicketShapeId, ShapeSpec> = {
  rect: { corner: 'sharp', ribbed: false, notches: false },
  rounded: { corner: 'round', ribbed: false, notches: true },
  'ribbed-notched': { corner: 'concave', ribbed: true, notches: true },
  ribbed: { corner: 'concave', ribbed: true, notches: false },
}

/**
 * Внешний контур билета
 */
function drawTicketOuterShape(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  tearX: number,
  notchRadius: number,
  shape: TicketShapeId,
) {
  const { corner, ribbed, notches } = SHAPE_SPECS[shape]
  const k = corner === 'sharp' ? 0 : corner === 'round' ? CORNER_RADIUS : CONCAVE_RADIUS
  const concave = corner === 'concave'
  const PI = Math.PI

  // Рёбра на боковой стороне: полукруги, направленные внутрь
  const scallops = (side: 'right' | 'left', from: number, to: number) => {
    const step = (to - from) / SCALLOP_COUNT
    const r = Math.abs(step) / 2
    for (let i = 0; i < SCALLOP_COUNT; i += 1) {
      const yMid = from + step * (i + 0.5)
      if (side === 'right') ctx.arc(width, yMid, r, -PI / 2, PI / 2, true)
      else ctx.arc(0, yMid, r, PI / 2, -PI / 2, true)
    }
  }

  ctx.beginPath()
  ctx.moveTo(k, 0)

  // верх
  if (notches) {
    ctx.lineTo(tearX - notchRadius, 0)
    ctx.arc(tearX, 0, notchRadius, PI, 0, true)
  }
  ctx.lineTo(width - k, 0)

  // правый верхний угол
  if (corner === 'sharp') ctx.lineTo(width, 0)
  else if (concave) ctx.arc(width, 0, k, PI, PI / 2, true)
  else ctx.arc(width - k, k, k, -PI / 2, 0)

  // правая сторона
  if (ribbed) scallops('right', k, height - k)
  else ctx.lineTo(width, height - k)

  // правый нижний угол
  if (corner === 'sharp') ctx.lineTo(width, height)
  else if (concave) ctx.arc(width, height, k, -PI / 2, -PI, true)
  else ctx.arc(width - k, height - k, k, 0, PI / 2)

  // низ
  if (notches) {
    ctx.lineTo(tearX + notchRadius, height)
    ctx.arc(tearX, height, notchRadius, 0, PI, true)
  }
  ctx.lineTo(k, height)

  // левый нижний угол
  if (corner === 'sharp') ctx.lineTo(0, height)
  else if (concave) ctx.arc(0, height, k, 0, -PI / 2, true)
  else ctx.arc(k, height - k, k, PI / 2, PI)

  // левая сторона
  if (ribbed) scallops('left', height - k, k)
  else ctx.lineTo(0, k)

  // левый верхний угол
  if (corner === 'sharp') ctx.lineTo(0, 0)
  else if (concave) ctx.arc(0, 0, k, PI / 2, 0, true)
  else ctx.arc(k, k, k, PI, -PI / 2)

  ctx.closePath()
}

function wrapText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const resultLines: string[] = []
  const paragraphs = text.split('\n')

  for (const para of paragraphs) {
    const words = para.split(' ')
    let currentLine = ''

    for (const word of words) {
      const testLine = currentLine ? `${currentLine} ${word}` : word
      if (ctx.measureText(testLine).width > maxWidth && currentLine) {
        resultLines.push(currentLine)
        currentLine = word
      } else {
        currentLine = testLine
      }
    }
    if (currentLine) resultLines.push(currentLine)
  }

  return resultLines
}

/**
 * Обрезает текст многоточием, если он не помещается в maxWidth
 */
function fitText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string {
  if (maxWidth <= 0) return ''
  if (ctx.measureText(text).width <= maxWidth) return text

  let result = text
  while (result.length > 1 && ctx.measureText(`${result}…`).width > maxWidth) {
    result = result.slice(0, -1)
  }
  return `${result.trimEnd()}…`
}

/**
 * Поле с подписью. Подпись стоит вплотную над блоком (без зазора).
 */
function drawField(
  ctx: CanvasRenderingContext2D,
  palette: TicketPalette,
  x: number,
  y: number,
  w: number,
  h: number,
  label: string,
  value: string,
  isMultiline = false,
) {
  // 1. Подпись
  ctx.fillStyle = palette.subtitle
  ctx.font = `400 17px ${BODY_FONT}`
  ctx.textAlign = 'left'
  ctx.fillText(label, x, y - 4)

  // 2. Блок значения
  ctx.fillStyle = TICKET_COLORS.white
  ctx.fillRect(x, y, w, h)
  ctx.strokeStyle = palette.frame
  ctx.lineWidth = 1
  ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1)

  // 3. Текст значения
  ctx.fillStyle = TICKET_COLORS.black
  if (!isMultiline) {
    ctx.font = `400 13px ${BODY_FONT}`
    ctx.textAlign = 'center'
    ctx.fillText(fitText(ctx, value, w - 12), x + w / 2, y + h / 2 + 4.5)
    ctx.textAlign = 'left'
  } else {
    ctx.font = `400 11px ${BODY_FONT}`
    const lines = wrapText(ctx, value, w - 16)
    let lineY = y + 17
    for (const line of lines) {
      if (lineY > y + h - 6) break
      ctx.fillText(line, x + 8, lineY)
      lineY += 13
    }
  }
}

/**
 * Строка «год жанры возраст» с круглыми точками 8x8
 */
function drawMetaLine(
  ctx: CanvasRenderingContext2D,
  palette: TicketPalette,
  x: number,
  baseline: number,
  maxWidth: number,
  year: string,
  genres: string,
  age: string,
) {
  const dotSize = 8
  const gap = 8

  ctx.font = `400 14px ${BODY_FONT}`
  ctx.textAlign = 'left'

  const yearW = ctx.measureText(year).width
  const ageW = ctx.measureText(age).width
  const reserved = yearW + ageW + (gap + dotSize + gap) * 2
  const genresText = fitText(ctx, genres, maxWidth - reserved)
  const genresW = ctx.measureText(genresText).width

  const drawDot = (dotX: number) => {
    ctx.beginPath()
    ctx.arc(dotX + dotSize / 2, baseline - 5, dotSize / 2, 0, Math.PI * 2)
    ctx.fillStyle = palette.subtitle
    ctx.fill()
  }

  let cursor = x
  ctx.fillStyle = palette.subtitle
  ctx.fillText(year, cursor, baseline)
  cursor += yearW + gap
  drawDot(cursor)
  cursor += dotSize + gap

  ctx.fillStyle = palette.subtitle
  ctx.fillText(genresText, cursor, baseline)
  cursor += genresW + gap
  drawDot(cursor)
  cursor += dotSize + gap

  ctx.fillStyle = palette.subtitle
  ctx.fillText(age, cursor, baseline)
}

// Параметры узора фона
const PATTERN_GAP = 0.1
const STAR_SIZE = 40
const STAR_ANGLE = (13 * Math.PI) / 180
const TRIANGLE_SIZE = 30
const STRIPE_WIDTH = 5
const STRIPE_PERIOD = 20

function addStarPath(ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number) {
  const outer = size / 2
  const inner = outer * 0.382
  for (let i = 0; i < 10; i += 1) {
    const r = i % 2 === 0 ? outer : inner
    const angle = -Math.PI / 2 + (i * Math.PI) / 5 + STAR_ANGLE
    const x = cx + r * Math.cos(angle)
    const y = cy + r * Math.sin(angle)
    if (i === 0) ctx.moveTo(x, y)
    else ctx.lineTo(x, y)
  }
  ctx.closePath()
}

function addTrianglePath(ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number) {
  ctx.moveTo(cx, cy - size / 2)
  ctx.lineTo(cx + size / 2, cy + size / 2)
  ctx.lineTo(cx - size / 2, cy + size / 2)
  ctx.closePath()
}

/** Плитки в шахматном порядке */
function drawTiledPattern(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  size: number,
  addPath: (ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number) => void,
) {
  const pitch = size * (1 + PATTERN_GAP)
  const rows = Math.ceil(height / pitch) + 1
  const cols = Math.ceil(width / pitch) + 1

  for (let row = -1; row < rows; row += 1) {
    const offset = Math.abs(row % 2) * (pitch / 2)
    for (let col = -1; col < cols; col += 1) {
      ctx.beginPath()
      addPath(ctx, col * pitch + pitch / 2 + offset, row * pitch + pitch / 2, size)
      ctx.fill()
    }
  }
}

/** Диагональные полосы под 45 */
function drawStripes(ctx: CanvasRenderingContext2D, width: number, height: number) {
  const extent = Math.hypot(width, height)
  ctx.save()
  ctx.translate(width / 2, height / 2)
  ctx.rotate(Math.PI / 4)
  for (let x = -extent / 2; x < extent / 2; x += STRIPE_PERIOD) {
    ctx.fillRect(x, -extent / 2, STRIPE_WIDTH, extent)
  }
  ctx.restore()
}

/**
 * Узор на всю форму билета
 */
function drawBackgroundPattern(
  ctx: CanvasRenderingContext2D,
  pattern: TicketPatternId,
  width: number,
  height: number,
  drawShapePath: () => void,
) {
  if (pattern === 'solid') return

  ctx.save()
  drawShapePath()
  ctx.clip()
  ctx.fillStyle = TICKET_PATTERN_COLOR

  if (pattern === 'stars') drawTiledPattern(ctx, width, height, STAR_SIZE, addStarPath)
  else if (pattern === 'triangles') {
    drawTiledPattern(ctx, width, height, TRIANGLE_SIZE, addTrianglePath)
  } else drawStripes(ctx, width, height)

  ctx.restore()
}

const PERFORATION_MARGIN = NOTCH_RADIUS + 6 // отступ линии отрыва от краёв билета
const QR_QUIET_ZONE = 6 // белое поле вокруг QR-кода

/** Пунктирная линия отрыва между вырезами */
function drawPerforation(
  ctx: CanvasRenderingContext2D,
  palette: TicketPalette,
  tearX: number,
  height: number,
) {
  ctx.save()
  ctx.setLineDash?.([6, 6])
  ctx.strokeStyle = palette.frame
  ctx.lineWidth = 1.5
  ctx.beginPath()
  ctx.moveTo(tearX, PERFORATION_MARGIN)
  ctx.lineTo(tearX, height - PERFORATION_MARGIN)
  ctx.stroke()
  ctx.restore()
}

/**
 * QR-код внутри плашки
 */
function drawQrCode(
  ctx: CanvasRenderingContext2D,
  matrix: QrMatrix,
  x: number,
  y: number,
  boxSize: number,
) {
  const modules = matrix.length
  const moduleSize = Math.floor((boxSize - QR_QUIET_ZONE * 2) / modules)
  if (modules === 0 || moduleSize < 1) return

  const total = moduleSize * modules
  const originX = x + Math.floor((boxSize - total) / 2)
  const originY = y + Math.floor((boxSize - total) / 2)

  ctx.fillStyle = TICKET_COLORS.black
  for (let row = 0; row < modules; row += 1) {
    let col = 0
    while (col < modules) {
      if (!matrix[row][col]) {
        col += 1
        continue
      }
      const start = col
      while (col < modules && matrix[row][col]) col += 1
      ctx.fillRect(
        originX + start * moduleSize,
        originY + row * moduleSize,
        (col - start) * moduleSize,
        moduleSize,
      )
    }
  }
}

export function drawTicket(
  ctx: CanvasRenderingContext2D,
  data: TicketDrawData,
  width = TICKET_WIDTH,
  height = TICKET_HEIGHT,
) {
  const style: TicketStyle = { ...DEFAULT_TICKET_STYLE, ...data.style }
  const palette = TICKET_PALETTES[style.palette]
  const headingFont = ticketHeadingFont(style.font)

  ctx.clearRect(0, 0, width, height)

  // 1. Фон билета (форма с круглыми вырезами на линии отрыва)
  drawTicketOuterShape(ctx, width, height, TEAR_X, NOTCH_RADIUS, style.shape)
  ctx.fillStyle = palette.background
  ctx.fill()

  // Узор фона (под рамками, полями и текстом)
  drawBackgroundPattern(ctx, style.pattern, width, height, () =>
    drawTicketOuterShape(ctx, width, height, TEAR_X, NOTCH_RADIUS, style.shape),
  )

  // 2. Внутренние рамки (радиус 30, отступ 30, между рамками 74)
  ctx.strokeStyle = palette.frame
  ctx.lineWidth = 3
  drawRoundedRectPath(ctx, LEFT_FRAME_X, FRAME_TOP, LEFT_FRAME_W, FRAME_HEIGHT, FRAME_RADIUS)
  ctx.stroke()
  drawRoundedRectPath(ctx, RIGHT_FRAME_X, FRAME_TOP, RIGHT_FRAME_W, FRAME_HEIGHT, FRAME_RADIUS)
  ctx.stroke()

  // Линия отрыва между рамками
  drawPerforation(ctx, palette, TEAR_X, height)

  // 3. Заголовок фильма (обрезается многоточием, если не помещается)
  const contentX = LEFT_FRAME_X + CONTENT_INSET
  const contentW = LEFT_FRAME_W - CONTENT_INSET * 2

  ctx.textAlign = 'left'
  ctx.fillStyle = palette.heading
  ctx.font = headingFont
  const titleText = fitText(ctx, (data.title || 'INTERSTELLAR').toUpperCase(), contentW)
  ctx.fillText(titleText, contentX, HEADLINE_BASELINE)

  // 4. Мета-данные
  const genresStr = data.genres && data.genres.length > 0 ? data.genres.join(', ') : 'Приключения'
  const yearStr = data.year ? `${data.year}` : '2024'
  const ageStr = data.ageRating ?? '12+'
  drawMetaLine(ctx, palette, contentX, HEADLINE_BASELINE + 28, contentW, yearStr, genresStr, ageStr)

  // 5. Поля данных слева. Верх блока = базовая линия подписи + 4.
  //    Шаг между рядами 68: подпись (20) + блок (28) + расстояние до следующей подписи (20)
  const row1Y = 156
  const row2Y = row1Y + 68
  const row3Y = row2Y + 68

  const statusVal = data.status ?? 'Любимый'
  const ratingVal = data.rating !== undefined ? `${data.rating}/10` : '—'
  drawField(ctx, palette, contentX, row1Y, 108, 28, 'Статус', statusVal)
  drawField(ctx, palette, contentX + 108 + 8, row1Y, 84, 28, 'Оценка', ratingVal)

  const dateVal = data.dateTime ?? '22.11.2004 | 19:30:28'
  drawField(ctx, palette, contentX, row2Y, 200, 28, 'Дата/Время', dateVal)

  const seatVal = data.seat ?? '22 ряд 55 место'
  drawField(ctx, palette, contentX, row3Y, 200, 28, 'Место', seatVal)

  // 6. Поле отзыва: зазор до блока «Место» 38, правый отступ как у остального содержимого
  const reviewX = contentX + 200 + 38
  const reviewW = LEFT_FRAME_X + LEFT_FRAME_W - CONTENT_INSET - reviewX
  const reviewText = data.review?.trim() || 'Отзыв пока не оставлен'
  drawField(ctx, palette, reviewX, row1Y, reviewW, 173, 'Отзыв', reviewText, true)

  // 7. Корешок
  const stubCenterX = RIGHT_FRAME_X + RIGHT_FRAME_W / 2
  ctx.textAlign = 'center'

  ctx.fillStyle = palette.heading
  ctx.font = headingFont
  ctx.fillText('VIE', stubCenterX, HEADLINE_BASELINE)

  ctx.fillStyle = palette.subtitle
  ctx.font = `400 14px ${BODY_FONT}`
  ctx.fillText('Ретро архив', stubCenterX, HEADLINE_BASELINE + 21)
  ctx.fillText('фильмов', stubCenterX, HEADLINE_BASELINE + 37)

  ctx.fillStyle = palette.heading
  ctx.font = `400 17px ${BODY_FONT}`
  ctx.fillText(window.location.hostname, stubCenterX, row1Y - 4)

  // QR-код на белой плашке
  const qrBoxSize = 104
  const qrX = stubCenterX - qrBoxSize / 2
  ctx.fillStyle = TICKET_COLORS.white
  ctx.fillRect(qrX, row1Y, qrBoxSize, qrBoxSize)
  ctx.strokeStyle = palette.frame
  ctx.lineWidth = 1
  ctx.strokeRect(qrX + 0.5, row1Y + 0.5, qrBoxSize - 1, qrBoxSize - 1)
  if (data.qr) drawQrCode(ctx, data.qr, qrX, row1Y, qrBoxSize)

  ctx.fillStyle = palette.subtitle
  ctx.font = `400 11px ${BODY_FONT}`
  const hintY = row1Y + qrBoxSize + 34
  ctx.fillText('Отсканируй,', stubCenterX, hintY)
  ctx.fillText('чтобы оставить', stubCenterX, hintY + 13)
  ctx.fillText('свой отзыв', stubCenterX, hintY + 26)

  ctx.textAlign = 'left'
}
