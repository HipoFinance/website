// Keeps the previous deploys' /_astro/ files online after a deploy.
//
// GitHub Pages publishes each build whole, so a deploy removes every hashed file the last build had and
// this one does not. A page's HTML can stay cached for up to ten minutes (in the browser or at the
// CDN), and a reader holding the old HTML then asks for a stylesheet or script that is gone: the page
// shows without styles, or the app fails to load a chunk, until the cache expires. Seen on 2026-12-15.
//
// Run after `npm run build`, before the Pages artifact is uploaded (.github/workflows/deploy.yml):
//
//   node scripts/keep-previous-assets.mjs [--dist=dist] [--base=https://hipo.finance] [--previous=<manifest>]
//
// It reads the manifest of the deploy before (/_astro-manifest.txt, from the live site and from the copy
// the last build cached: one `<removedAt> <file>` line per file in /_astro/; removedAt is 0 for a file of
// that build, otherwise the Unix time in seconds of the deploy that first lacked it), downloads each file this build lacks that was removed less than
// KEEP_SECONDS ago into dist/_astro/, and writes the new manifest: this build's files at 0, carried
// files with their time (a file removed by this deploy gets the current time). A removed file therefore
// stays online for a day, however many deploys come in between.
//
// It never fails or holds up the deploy over the old files: no manifest (the first run, or the site is
// down), a download that fails or stalls, a size limit or the overall deadline are reported and
// skipped, and the build ships as it is, exactly as before this script existed. It does fail on a bad
// argument or an unreadable dist/.
import fs from 'node:fs'
import path from 'node:path'

const KEEP_SECONDS = 24 * 60 * 60 // how long a removed file stays online
const MAX_FILES = 400 // carried files at most, as a guard against a runaway manifest
const MAX_BYTES = 80 * 1024 * 1024 // carried bytes at most
const REQUEST_MS = 20_000 // one request, body included
const DEADLINE_MS = 3 * 60_000 // the whole run; after it, the rest is skipped
const PARALLEL = 8
const MANIFEST = '_astro-manifest.txt'
const NAME = /^[A-Za-z0-9][A-Za-z0-9._-]*$/ // a flat, hashed file name; no paths, no dot-files

const args = Object.fromEntries(
  process.argv.slice(2).map((a) => {
    const m = /^--(dist|base|previous)=(.+)$/.exec(a)
    if (!m) {
      console.error(`keep-previous-assets: unknown argument ${a}`)
      process.exit(2)
    }
    return [m[1], m[2]]
  }),
)
const dist = path.resolve(args.dist ?? 'dist')
const base = (args.base ?? 'https://hipo.finance').replace(/\/$/, '')
const astroDir = path.join(dist, '_astro')
const started = Date.now()
const now = Math.floor(started / 1000)

// This build's own files: the flat, hashed names at the top of dist/_astro/. Nothing else is listed,
// carried or overwritten.
const own = new Set(
  fs
    .readdirSync(astroDir, { withFileTypes: true })
    .filter((e) => e.isFile() && NAME.test(e.name))
    .map((e) => e.name),
)
if (own.size === 0) {
  console.error(`keep-previous-assets: ${astroDir} has no files; is this a built site?`)
  process.exit(2)
}

// One GET, body included, under one timer: a server that sends headers and then stalls is cut off too.
async function get(url) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(new Error('timed out')), REQUEST_MS)
  try {
    const res = await fetch(url, { signal: controller.signal, headers: { 'user-agent': 'hipo-deploy-keep-assets' } })
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`)
    }
    return Buffer.from(await res.arrayBuffer())
  } finally {
    clearTimeout(timer)
  }
}

// The previous manifests, merged as name → removedAt (0 counts as now, and the later time wins, so a file
// is never dropped earlier than either copy says). Two copies, because neither is enough alone:
// - the one the last build left in the Actions cache (--previous), which the CDN cannot hold back. The
//   CDN keeps the live manifest up to ten minutes and ignores the query string, so two deploys minutes
//   apart would otherwise read the manifest from before the last one and lose that build's files;
// - the live one, for a run with no cache (the first, or after the cache was evicted). Retried once.
// A file listed by a build that never went live just fails to download and is skipped.
const previous = new Map()
function merge(text, source) {
  let count = 0
  for (const line of text.split('\n')) {
    const m = /^(\d+) (\S+)$/.exec(line.trim())
    if (m && NAME.test(m[2])) {
      const t = Number(m[1]) || now
      previous.set(m[2], Math.max(previous.get(m[2]) ?? 0, t))
      count++
    }
  }
  console.log(`keep-previous-assets: ${source} lists ${count} files`)
}
if (args.previous) {
  try {
    merge(fs.readFileSync(args.previous, 'utf8'), 'the cached manifest')
  } catch (error) {
    console.warn(`keep-previous-assets: no cached manifest (${error.code ?? error.message})`)
  }
}
for (let attempt = 1; attempt <= 2; attempt++) {
  try {
    merge((await get(`${base}/${MANIFEST}`)).toString('utf8'), 'the live manifest')
    break
  } catch (error) {
    console.warn(`keep-previous-assets: live manifest, attempt ${attempt}: ${error.message}`)
  }
}
if (previous.size === 0) {
  console.warn('keep-previous-assets: no previous manifest; carrying nothing')
}

// What to carry: each listed file this build lacks, removed less than KEEP_SECONDS ago (or by this
// deploy), newest first so the limits drop the oldest.
const wanted = [...previous]
  .filter(([name]) => !own.has(name))
  .filter(([, removedAt]) => now - removedAt < KEEP_SECONDS)
  .sort((a, b) => b[1] - a[1])

const carried = new Map() // name → removedAt
let bytes = 0
let skipped = 0
const queue = wanted.slice(0, MAX_FILES)
skipped += wanted.length - queue.length
async function worker() {
  for (let next = queue.shift(); next; next = queue.shift()) {
    const [name, removedAt] = next
    if (Date.now() - started > DEADLINE_MS || bytes >= MAX_BYTES) {
      skipped++
      continue
    }
    try {
      // One retry: a file that fails to come back is gone for readers still holding old HTML.
      const body = await get(`${base}/_astro/${name}`).catch(() => get(`${base}/_astro/${name}`))
      fs.writeFileSync(path.join(astroDir, name), body, { flag: 'wx' }) // never overwrite a file of this build
      carried.set(name, removedAt)
      bytes += body.length
    } catch (error) {
      skipped++
      console.warn(`keep-previous-assets: could not carry ${name} (${error.message})`)
    }
  }
}
await Promise.all(Array.from({ length: PARALLEL }, worker))

const lines = [...[...own].sort().map((n) => `0 ${n}`), ...[...carried].sort().map(([n, t]) => `${t} ${n}`)]
fs.writeFileSync(path.join(dist, MANIFEST), lines.join('\n') + '\n')
console.log(
  `keep-previous-assets: ${own.size} own files, ${carried.size} carried (${(bytes / 1024).toFixed(0)} KB), ${skipped} skipped, ${((Date.now() - started) / 1000).toFixed(1)} s`,
)
