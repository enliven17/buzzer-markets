// Serves brand/ over localhost and captures pages with headless Edge (or CHROME_PATH), as bell24 does.
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import puppeteer from 'puppeteer-core'

const root = fileURLToPath(new URL('../', import.meta.url))
const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.mjs': 'text/javascript', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.woff': 'font/woff' }

/** jobs: [page, out, width, height, scale, transparent] relative to brand/ */
export async function shoot(jobs) {
  const server = createServer(async (req, res) => {
    const path = decodeURIComponent(new URL(req.url, 'http://x').pathname)
    const body = await readFile(join(root, path)).catch(() => null)
    if (!body) return res.writeHead(404).end()
    res.writeHead(200, { 'content-type': types[extname(path)] ?? 'application/octet-stream' }).end(body)
  }).listen(0)
  const port = server.address().port
  const browser = await puppeteer.launch({
    executablePath: process.env.CHROME_PATH ?? 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    headless: true,
  })
  try {
    for (const [page, out, w, h, scale = 1, transparent = false] of jobs) {
      const tab = await browser.newPage()
      await tab.setViewport({ width: w, height: h, deviceScaleFactor: scale })
      await tab.goto(`http://localhost:${port}/${page}`, { waitUntil: 'networkidle0' })
      await tab.evaluate(() => document.fonts.ready)
      const type = out.endsWith('.jpg') ? 'jpeg' : out.endsWith('.webp') ? 'webp' : 'png'
      await tab.screenshot({ path: join(root, out), type, quality: type === 'png' ? undefined : 90, clip: { x: 0, y: 0, width: w, height: h }, omitBackground: transparent })
      await tab.close()
      console.log('wrote', out)
    }
  } finally {
    await browser.close()
    server.close()
  }
}

/** Opens one page (relative to brand/) and returns its awaited window.result. */
export async function evaluate(page) {
  const server = createServer(async (req, res) => {
    const path = decodeURIComponent(new URL(req.url, 'http://x').pathname)
    const body = await readFile(join(root, path)).catch(() => null)
    if (!body) return res.writeHead(404).end()
    res.writeHead(200, { 'content-type': types[extname(path)] ?? 'application/octet-stream' }).end(body)
  }).listen(0)
  const browser = await puppeteer.launch({ executablePath: process.env.CHROME_PATH ?? 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true })
  try {
    const tab = await browser.newPage()
    await tab.goto(`http://localhost:${server.address().port}/${page}`, { waitUntil: 'networkidle0' })
    return await tab.evaluate(() => window.result)
  } finally {
    await browser.close()
    server.close()
  }
}
