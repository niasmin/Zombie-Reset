// This allowlist is shared by the Node server and the portable Pages build.
const fs = require('node:fs')
module.exports = function defenseFiles() {
  const files = {}
  for (const dir of ['defense', 'defense/assets', 'defense/sound']) {
    if (!fs.existsSync(dir)) continue
    for (const name of fs.readdirSync(dir)) {
      if (
        /^[\w-]+\.(js|mjs|bin|css|html|glb|webp|jpg|woff2|mp3|md|txt|svg)$/.test(
          name,
        )
      ) {
        files[dir + '/' + name] = dir + '/' + name
      }
    }
  }
  for (const name of ['regular.ttf', 'bold.ttf', 'OFL.txt'])
    files['defense/' + name] = name
  for (const name of ['three.module.min.js', 'three.core.min.js'])
    files['defense/lib/' + name] = 'node_modules/three/build/' + name
  files['defense/lib/LICENSE.txt'] = 'node_modules/three/LICENSE'
  for (const name of [
    'loaders/GLTFLoader',
    'utils/BufferGeometryUtils',
    'utils/SkeletonUtils',
  ]) {
    files['defense/lib/' + name + '.js'] =
      'node_modules/three/examples/jsm/' + name + '.js'
  }
  return files
}
