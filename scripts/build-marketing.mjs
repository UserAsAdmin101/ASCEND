import { cp, mkdir, copyFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'

const source = fileURLToPath(new URL('../site/', import.meta.url))
const out = fileURLToPath(new URL('../dist/', import.meta.url))

await mkdir(out, { recursive: true })
for (const file of ['index.html', '404.html', 'style.css', 'story.js', 'robots.txt', 'sitemap.xml', 'sw.js']) {
  await copyFile(source + file, out + file)
}
await cp(source + 'assets', out + 'assets', { recursive: true })
console.log('ASCEND marketing site ready in dist/; no Android build ran.')
