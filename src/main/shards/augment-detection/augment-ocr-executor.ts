import { app } from 'electron'
import path from 'node:path'
import { type Worker, createWorker } from 'tesseract.js'

import type { AkariLogger } from '../logger-factory'

export type OcrLanguage = 'chi_sim' | 'eng'

// Worker threads cannot be spawned from inside an asar archive, so point at the unpacked copy.
function toUnpackedPath(filePath: string) {
  return filePath.replace('app.asar', 'app.asar.unpacked')
}

function resolveWorkerPath() {
  const packageJson = require.resolve('tesseract.js/package.json')
  return toUnpackedPath(
    path.join(path.dirname(packageJson), 'src', 'worker-script', 'node', 'index.js')
  )
}

function resolveLanguageDirectory(language: OcrLanguage) {
  const packageJson = require.resolve(`@tesseract.js-data/${language}/package.json`)
  return toUnpackedPath(path.join(path.dirname(packageJson), '4.0.0_best_int'))
}

/** Owns the Tesseract worker for one language; recreates it when the language changes. */
export class AugmentOcrExecutor {
  private _worker: Worker | null = null
  private _workerLanguage: OcrLanguage | null = null
  private _pending: Promise<Worker> | null = null

  constructor(private readonly _logger: AkariLogger) {}

  async recognize(png: Buffer, language: OcrLanguage) {
    const worker = await this._getWorker(language)
    const { data } = await worker.recognize(png)
    return { text: data.text, confidence: data.confidence }
  }

  async dispose() {
    const worker = this._worker
    this._worker = null
    this._workerLanguage = null
    this._pending = null
    await worker?.terminate()
  }

  private async _getWorker(language: OcrLanguage) {
    if (this._worker && this._workerLanguage === language) {
      return this._worker
    }

    if (this._pending && this._workerLanguage === language) {
      return this._pending
    }

    await this.dispose()
    this._workerLanguage = language

    this._logger.info(`Starting OCR worker (${language})`)
    this._pending = createWorker(language, 1, {
      workerPath: resolveWorkerPath(),
      langPath: resolveLanguageDirectory(language),
      cachePath: path.join(app.getPath('userData'), 'ocr-cache'),
      gzip: true
    }).then((worker) => {
      this._worker = worker
      this._pending = null
      return worker
    })

    return this._pending
  }
}
