import qrcode from 'qrcode-generator'

/** Матрица QR-кода: true - тёмный модуль. Квадратная, без «тихой зоны» по краям */
export type QrMatrix = boolean[][]

export interface QrWorkerRequest {
  text: string
}

export interface QrWorkerResponse {
  text: string
  matrix: QrMatrix
}

const FILM_URL_BASE = 'https://vie-club.duckdns.org/film'

/** Ссылка на страницу фильма, которую кодирует QR-код на билете */
export function getFilmUrl(movieId: number): string {
  return `${FILM_URL_BASE}/${movieId}`
}

/**
 * Строит матрицу QR-кода
 */
export function generateQrMatrix(text: string): QrMatrix {
  const qr = qrcode(0, 'M')
  qr.addData(text)
  qr.make()

  const size = qr.getModuleCount()
  return Array.from({ length: size }, (_, row) =>
    Array.from({ length: size }, (_, col) => qr.isDark(row, col)),
  )
}
