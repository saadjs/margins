import { build } from 'vite'
import { mkdir, readFile, writeFile } from 'node:fs/promises'

// Keep the distribution portable, including when opened directly via file://.
const bundle = await build({
  base: './',
  publicDir: false,
  build: { write: false, assetsInlineLimit: 200_000, modulePreload: false },
})
const assets = bundle.output
const data = (ext) => assets.find((f) => f.fileName.endsWith(ext)).source
const js = assets.find((f) => f.type === 'chunk' && f.isEntry).code
const licenses = await Promise.all(
  ['caveat', 'patrick-hand'].map((font) =>
    readFile('node_modules/@fontsource/' + font + '/LICENSE', 'utf8'),
  ),
)
const icon = await readFile('public/favicon.svg', 'base64')
const html = data('.html')
  .replace('./favicon.svg', 'data:image/svg+xml;base64,' + icon)
  .replace(
    /<script type="module"[^>]*src="[^"]+"><\/script>/,
    () => '<script type="module">' + js + '</script>',
  )
  .replace(/<link rel="stylesheet"[^>]+>/, () => '<style>' + data('.css') + '</style>')
  .replace(
    '</body>',
    () => '<template id="font-licenses">' + licenses.join('\n\n') + '</template></body>',
  )
if (/src="\.\/assets|href="\.\/assets|url\(\.\/assets/.test(html))
  throw Error('Expected a standalone game')
await mkdir('dist', { recursive: true })
await writeFile('dist/index.html', html)
await writeFile('Margins.html', html)
console.log('Wrote Margins.html (' + Math.round(Buffer.byteLength(html) / 1024) + ' KiB)')
