// The optional single-file build populates this map with local Blob URLs.
export function resource(path) {
  return (
    globalThis.outpostFiles?.[path] ??
    new URL('./' + path, import.meta.url).href
  )
}
