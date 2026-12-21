import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'

// Keep the worker, recognition engine and English data on the same origin.
const output = 'dist-public/reader/'
mkdirSync(output, { recursive: true })
for (const file of ['worker.min.js', 'worker.min.js.LICENSE.txt']) {
  copyFileSync('node_modules/tesseract.js/dist/' + file, output + file)
}
copyFileSync('node_modules/tesseract.js-core/tesseract-core-lstm.wasm.js', output + 'core.js')
copyFileSync('node_modules/tesseract.js-core/LICENSE', output + 'LICENSE.txt')
const english = readFileSync('node_modules/@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz')
writeFileSync(output + 'eng.traineddata', gunzipSync(english))

const url = 'https://pillknows.brainycinch2.chatgpt.site/'
const page = readFileSync('../backend/join.html', 'utf8')
  .replace('{{URL}}', url)
  .replace('Join the same Wi-Fi and scan the code.', 'Scan the code or open the link.')
mkdirSync('dist-public/join', { recursive: true })
writeFileSync('dist-public/join/index.html', page)
copyFileSync('../docs/pillknows-qr.svg', 'dist-public/join.svg')
