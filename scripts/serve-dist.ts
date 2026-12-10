import { createServer } from 'node:http'
import { createReadStream, existsSync, statSync } from 'node:fs'
import { extname, join, normalize, resolve } from 'node:path'

const ROOT = resolve('dist')
const argPort = process.argv.indexOf('--port')
const PORT = Number(argPort > -1 ? process.argv[argPort + 1] : process.env.PORT ?? 4173)

const TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.woff2': 'font/woff2',
}

/** `/skills` -> `skills.html`, `/es` -> `es.html`, `/` -> `index.html`.
 *  Unknown paths fall back to `404.html` with a real 404 status, like Vercel. */
function toFile(urlPath: string): string | null {
  const clean = decodeURIComponent(urlPath.split('?')[0].split('#')[0])
  const rel = normalize(clean).replace(/^(\.\.[/\\])+/, '').replace(/^\/+/, '')
  if (rel.includes('..')) return null
  const candidates = rel === '' ? ['index.html'] : [rel, `${rel}.html`, join(rel, 'index.html')]
  for (const c of candidates) {
    const file = join(ROOT, c)
    if (existsSync(file) && statSync(file).isFile()) return file
  }
  return null
}

createServer((req, res) => {
  const url = req.url ?? '/'
  const file = toFile(url)
  if (!file) {
    const notFound = join(ROOT, '404.html')
    if (existsSync(notFound)) {
      res.writeHead(404, { 'content-type': TYPES['.html'] })
      createReadStream(notFound).pipe(res)
      return
    }
    res.writeHead(404, { 'content-type': 'text/plain' })
    res.end('Not found')
    return
  }
  res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' })
  createReadStream(file).pipe(res)
}).listen(PORT, () => {
  console.log(`serving dist on http://localhost:${PORT}`)
})
