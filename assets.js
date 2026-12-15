// Models and textures are loaded by URL, outside the browser's import map.
export function asset(path) {
  const url = new URL(path, import.meta.url)
  url.search = new URL(import.meta.url).search
  return url.href
}
