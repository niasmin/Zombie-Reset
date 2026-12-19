import { mkdirSync, copyFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import defenseFiles from './defense-files.cjs'
process.chdir(fileURLToPath(new URL('..', import.meta.url)))
const dest = resolve(process.argv[2] || 'dist')
for (const [url, file] of Object.entries(defenseFiles())) {
  const target = resolve(dest, url)
  mkdirSync(dirname(target), { recursive: true })
  copyFileSync(file, target)
}
console.log('Defense build ready at', dest + '/defense/')
