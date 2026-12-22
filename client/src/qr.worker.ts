import { generateQrMatrix, type QrWorkerRequest, type QrWorkerResponse } from './lib/qr'

self.onmessage = (event: MessageEvent<QrWorkerRequest>) => {
  const { text } = event.data
  const response: QrWorkerResponse = { text, matrix: generateQrMatrix(text) }
  postMessage(response)
}
