import { afterEach, describe, expect, it, vi } from 'vitest'
import { generateQrMatrix, getFilmUrl } from './qr'
import '../qr.worker'

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('getFilmUrl', () => {
  it('builds a link to the film page', () => {
    expect(getFilmUrl(16)).toBe('https://vie-club.duckdns.org/film/16')
  })
})

describe('generateQrMatrix', () => {
  const matrix = generateQrMatrix(getFilmUrl(16))

  it('returns a square matrix of a valid QR size', () => {
    expect(matrix.length).toBeGreaterThanOrEqual(21)
    expect((matrix.length - 21) % 4).toBe(0) // размеры QR: 21, 25, 29, ...
    for (const row of matrix) {
      expect(row).toHaveLength(matrix.length)
    }
  })

  it('has finder patterns in three corners', () => {
    const size = matrix.length
    const isFinder = (top: number, left: number) => {
      for (let r = 0; r < 7; r += 1) {
        for (let c = 0; c < 7; c += 1) {
          const onBorder = r === 0 || r === 6 || c === 0 || c === 6
          const inCenter = r >= 2 && r <= 4 && c >= 2 && c <= 4
          if (matrix[top + r][left + c] !== (onBorder || inCenter)) return false
        }
      }
      return true
    }

    expect(isFinder(0, 0)).toBe(true)
    expect(isFinder(0, size - 7)).toBe(true)
    expect(isFinder(size - 7, 0)).toBe(true)
  })

  it('is deterministic and depends on the text', () => {
    expect(generateQrMatrix(getFilmUrl(16))).toEqual(matrix)
    expect(generateQrMatrix(getFilmUrl(17))).not.toEqual(matrix)
  })
})

describe('qr worker', () => {
  it('sends the matrix back with the requested text', () => {
    const postMessage = vi.fn()
    vi.stubGlobal('postMessage', postMessage)
    const text = getFilmUrl(5)

    self.onmessage?.(new MessageEvent('message', { data: { text } }))

    expect(postMessage).toHaveBeenCalledWith({ text, matrix: generateQrMatrix(text) })
  })
})
