// Keep unchanged binaries reusable across code releases. Bump only the affected entry.
const versions = {
  library: '20261215-1',
  boy: '20261215-1',
  lower: '20261215-1',
  middle: '20261215-1',
  upper: '20261215-1',
  surfaces: '20261215-1',
}
export function asset(path) {
  const url = new URL(path, import.meta.url)
  const key = path.endsWith('.glb') ? path.split('/').pop().slice(0, -4) : 'surfaces'
  url.searchParams.set('v', versions[key])
  return url.href
}

// Start before Three.js has finished importing. Count decoded GLB bytes, not
// Content-Length (a CDN may compress the response or omit the header).
const sizes = { library: 3946020, boy: 3002412 }
const total = sizes.library + sizes.boy
let received = 0
const mb = (n) => (n / 1e6).toFixed(2)
function progress(bytes) {
  received += bytes
  const percent = Math.min(100, Math.floor((received * 100) / total))
  document.getElementById('meter').style.width = percent + '%'
  document.getElementById('amount').textContent = `模型 ${mb(received)} / ${mb(total)} MB · ${percent}%`
}
async function download(name) {
  const response = await fetch(asset(`./public/${name}.glb`))
  if (!response.ok) throw new Error(`${name}: HTTP ${response.status}`)
  if (!response.body) {
    const data = await response.arrayBuffer()
    progress(data.byteLength)
    return data
  }
  const reader = response.body.getReader()
  const parts = []
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    parts.push(value)
    progress(value.byteLength)
  }
  return new Blob(parts).arrayBuffer()
}
export const stage = (text) => {
  document.getElementById('stage').textContent = text
}
stage('正在下载图书馆与人物模型')
progress(0)
export const models = Promise.all(['library', 'boy'].map(download)).then((data) => {
  stage('正在准备校园场景')
  return data
})
