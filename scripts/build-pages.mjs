// Create an isolated browser-only build. Never publish the server database or its credentials.
import {
  mkdirSync,
  copyFileSync,
  cpSync,
  writeFileSync,
  readFileSync,
  existsSync,
} from 'node:fs'
import { execFileSync } from 'node:child_process'
import { resolve, join } from 'node:path'
import { fileURLToPath } from 'node:url'
process.chdir(fileURLToPath(new URL('..', import.meta.url)))
import defenseFiles from './defense-files.cjs'
const dest = resolve(process.argv[2] || 'dist')
if (existsSync(dest))
  throw Error(
    'Use a fresh output directory to avoid publishing unrelated files',
  )
const copy = (src, target = src) => {
  const path = join(dest, target)
  mkdirSync(resolve(path, '..'), { recursive: true })
  copyFileSync(src, path)
}
const put = (file, text) => writeFileSync(join(dest, file), text)
const text = (src) => readFileSync(src, 'utf8')
for (const f of [
  'style.css',
  'regular.ttf',
  'bold.ttf',
  'cover.png',
  'OFL.txt',
  'quests.json',
])
  copy(f)
for (const f of [
  'actor.js',
  'art.js',
  'location.js',
  'sim.mjs',
  'world.js',
  'play.js',
  'play.css',
])
  copy('action/' + f, f)
cpSync('action/assets', join(dest, 'assets'), { recursive: true })
for (const f of ['three.core.min.js', 'three.module.min.js'])
  copy('node_modules/three/build/' + f, f)
copy('node_modules/three/LICENSE', 'THREE-LICENSE.txt')
copy(
  'node_modules/three/examples/jsm/loaders/GLTFLoader.js',
  'loaders/GLTFLoader.js',
)
copy(
  'node_modules/three/examples/jsm/utils/BufferGeometryUtils.js',
  'utils/BufferGeometryUtils.js',
)
copy('node_modules/three/examples/jsm/utils/BufferGeometryUtils.js', 'merge.js')
for (const [dest, src] of Object.entries(defenseFiles())) copy(src, dest)
execFileSync(process.execPath, [
  'scripts/build-offline.mjs',
  join(dest, 'Last-Light.zip'),
])
put('.nojekyll', '')
put(
  'index.html',
  text('action/play.html')
    .replace('<html lang="th">', '<html lang="th" data-pages>')
    .replace('href="/style.css"', 'href="./style.css"')
    .replace('/action/play.css', './play.css')
    .replace('/action/play.js', './play.js')
    .replace('href="/defense/"', 'href="./defense/"')
    .replace('/action/three.js', './three.module.min.js')
    .replace('เล่นกับเพื่อน', 'วิธีเล่นกับเพื่อน')
    .replace(
      'href="/">กลับหน้าหลัก',
      'href="https://github.com/niasmin/Zombie-Reset">GitHub',
    ),
)
put(
  'play.css',
  text('action/play.css').replaceAll('url(/cover.png)', 'url(./cover.png)'),
)
// Keep repository history small by publishing short intros only. The full movie stays on Releases.
const quests = JSON.parse(text('quests.json'))
mkdirSync(join(dest, 'clips'))
const source = process.env.STORY_MP4 || 'story.mp4'
function clip(start, duration, name) {
  execFileSync('ffmpeg', [
    '-nostdin',
    '-hide_banner',
    '-loglevel',
    'error',
    '-ss',
    String(start),
    '-i',
    source,
    '-t',
    String(duration),
    '-map',
    '0:v:0',
    '-map',
    '0:a:0',
    '-c:v',
    'libx264',
    '-preset',
    'veryfast',
    '-crf',
    '24',
    '-pix_fmt',
    'yuv420p',
    '-c:a',
    'aac',
    '-b:a',
    '96k',
    '-movflags',
    '+faststart',
    join(dest, 'clips', name + '.mp4'),
  ])
}
quests.forEach((q, i) => clip(q.start, Math.min(13, q.end - q.start), i + 1))
clip(quests.at(-1).end - 20, 20, 'ending')
console.log('Created GitHub Pages site in', dest)
