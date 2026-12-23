// Run from frontend with node build-reminder-demo.mjs. No server or deployment required.
import { build } from 'vite'
import { mkdir, readFile, writeFile } from 'node:fs/promises'

const { output } = await build({
  mode: 'public-demo',
  define: { localStorage: 'sessionStorage' },
  build: {
    write: false, assetsInlineLimit: 100000, cssCodeSplit: false,
    rolldownOptions: { input: 'reminder-demo.tsx', output: { codeSplitting: false } },
  },
})
const icon = 'data:image/svg+xml;base64,' + (await readFile('public/favicon.svg')).toString('base64')
const code = output.find(item => item.isEntry).code.replaceAll('/favicon.svg', icon)
const styles = output.find(item => item.fileName.endsWith('.css')).source
if (code.includes('localStorage') || !code.includes('sessionStorage')) throw Error('Check test storage isolation')
await mkdir('../work', { recursive: true })
await writeFile('../work/PillKnows-Reminder-Test.html', `<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>PillKnows • Reminder test</title><link rel="icon" href="${icon}">
<style>${styles}
.demoBar{background:#133f34;color:#fffdf8;padding:12px 5%;display:flex;justify-content:center;align-items:center;gap:12px 24px;flex-wrap:wrap}
.demoBar button{border:1px solid #ffffff80;border-radius:14px;padding:8px 14px;background:transparent}
.demoBar button[aria-pressed=true]{background:#dcefe2;color:#14362b}
@media(max-width:600px){.demoBar{font-size:16px;gap:6px;text-align:center}.demoBar button{padding:6px 8px;gap:4px}}
</style></head><body><div id="root"></div>
<script type="module">${code.replace(/<\/script/gi, '<\\/script')}</script></body></html>`)
