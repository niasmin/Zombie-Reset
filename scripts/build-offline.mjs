// Embed every asset. Double-click the resulting HTML, even on a machine
// without Node, Python, an internet connection, or a local web server.
import { zipSync } from 'three/addons/libs/fflate.module.js'
import { build } from 'esbuild'
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { dirname, resolve, extname } from 'node:path'
import { fileURLToPath } from 'node:url'
import defenseFiles from './defense-files.cjs'

process.chdir(fileURLToPath(new URL('..', import.meta.url)))
const out = resolve(process.argv[2] || 'dist/Last-Light.html')
const read = (p) => readFileSync(p, 'utf8')
const mime = {
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
  '.glb': 'model/gltf-binary',
  '.mp3': 'audio/mpeg',
  '.bin': 'application/octet-stream',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
}
const sources = defenseFiles()
function uri(path) {
  const file = sources['defense/' + path.replace(/^\.\//, '')]
  if (!file) throw Error('Unknown offline asset ' + path)
  return (
    'data:' +
    mime[extname(file)] +
    ';base64,' +
    readFileSync(file).toString('base64')
  )
}
const result = await build({
  entryPoints: ['defense/main.js'],
  write: false,
  bundle: true,
  minify: true,
  format: 'esm',
  target: 'es2021',
  legalComments: 'inline',
})
let css = read('defense/style.css').replace(
  /url\(['"]?([^'")]+)['"]?\)/g,
  (_, p) => 'url("' + uri(p) + '")',
)
const assets = {},
  licenses = []
for (const [key, src] of Object.entries(sources)) {
  const path = key.slice(8)
  const type = mime[extname(path)]
  if (/\.txt$/.test(path)) licenses.push(path + '\n\n' + read(src))
  if (
    !type ||
    !/^((assets|sound)\/)/.test(path) ||
    path.endsWith('lookout.jpg') ||
    type.startsWith('font')
  )
    continue
  assets[path] = [type, readFileSync(src).toString('base64')]
}
const credits = [read('defense/CREDITS.md'), ...licenses].join('\n\n')
const payload = `
globalThis.outpostFiles={}
function inject(list) {
 for(const [k,[mime,b64]] of Object.entries(list)){
  const bytes=atob(b64)
  const a=new Uint8Array(bytes.length)
  for(let i=0;i<bytes.length;i++)a[i]=bytes.charCodeAt(i)
  outpostFiles[k]=URL.createObjectURL(new Blob([a],{type:mime}))
 }
}
inject(${JSON.stringify(assets)})
document.querySelector('#foot a').href=URL.createObjectURL(new Blob([${JSON.stringify(credits)}],{type:'text/plain;charset=utf-8'}))
`
const html = read('defense/index.html')
  .replace(/<script type="importmap">[\s\S]*?<\/script>/, '')
  .replace(/<link\s+rel="preload"[^>]+>/g, '')
  .replaceAll('./sigil.svg', uri('sigil.svg'))
  .replace(
    /<link\s+rel="stylesheet"\s+href="\.\/style\.css"\s*\/?\s*>/,
    () => '<style>' + css + '</style>',
  )
  .replace(
    /<script\s+type="module"\s+src="\.\/main\.js"\s*>\s*<\/script>/,
    () =>
      '<script type="module">' +
      (payload + result.outputFiles[0].text).replaceAll(
        '</script',
        '<\\/script',
      ) +
      '</script>',
  )
// Reject a broken standalone build if the page template changes.
if (
  !html.includes('<style>') ||
  !html.includes('globalThis.outpostFiles={}') ||
  /<(?:link|img|script)\b[^>]*\b(?:href|src)="(?!data:|#)/i.test(html)
) {
  throw Error('Standalone output still depends on external resources')
}
mkdirSync(dirname(out), { recursive: true })
if (extname(out) === '.zip') {
  const zip = zipSync(
    {
      'Last-Light.html': Buffer.from(html),
      'CREDITS.txt': Buffer.from(credits),
    },
    { level: 6 },
  )
  writeFileSync(out, zip)
} else writeFileSync(out, html)
console.log('Saved', out)
