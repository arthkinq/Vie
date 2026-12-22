import { useEffect, useState } from 'react'
import type { QrMatrix, QrWorkerRequest, QrWorkerResponse } from './qr'

/**
 * Генерирует QR-код для текста в фоновом веб-воркере.
 */
export function useQrMatrix(text: string | null): QrMatrix | null {
  const [result, setResult] = useState<QrWorkerResponse | null>(null)

  useEffect(() => {
    if (!text || typeof Worker === 'undefined') return

    const worker = new Worker(new URL('../qr.worker.ts', import.meta.url), { type: 'module' })
    worker.onmessage = (event: MessageEvent<QrWorkerResponse>) => {
      setResult(event.data)
    }

    const request: QrWorkerRequest = { text }
    worker.postMessage(request)

    return () => worker.terminate()
  }, [text])

  // ответ для предыдущего текста (например, другого фильма) не показываем
  return result && result.text === text ? result.matrix : null
}
