// Adds <link rel="modulepreload"> for the app island's JS files to every built app page, so the browser starts
// fetching the chunks while it still parses the HTML. Without it, the island's imports are found one level at
// a time. See specs/faster-app-page-loads.md. The build fails when an island page cannot be resolved.
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, relative, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const STATIC_IMPORT = /(?:\bfrom|\bimport)\s*(["'])\.\/([^"']+?\.js)\1/g

function listFiles(root, extension) {
  const found = []
  for (const entry of readdirSync(root, { withFileTypes: true })) {
    const path = join(root, entry.name)
    if (entry.isDirectory()) found.push(...listFiles(path, extension))
    else if (entry.name.endsWith(extension)) found.push(path)
  }
  return found
}

// Static imports between the chunks of dist/_astro: file name -> file names. Dynamic import() is left out.
export function readChunkGraph(astroDir) {
  const graph = new Map()
  for (const name of readdirSync(astroDir).filter((file) => file.endsWith('.js'))) {
    const source = readFileSync(join(astroDir, name), 'utf8')
    graph.set(name, [...new Set([...source.matchAll(STATIC_IMPORT)].map((match) => match[2]))])
  }
  return graph
}

function closure(graph, start) {
  const seen = new Set()
  const walk = (name) => {
    if (seen.has(name)) return
    seen.add(name)
    for (const next of graph.get(name) ?? []) walk(next)
  }
  walk(start)
  return [...seen]
}

function onlyChunk(graph, pattern) {
  const matches = [...graph.keys()].filter((name) => pattern.test(name))
  if (matches.length !== 1) {
    throw new Error(`modulepreload: expected one chunk matching ${pattern}, found ${matches.length}`)
  }
  return matches[0]
}

// Preloads the closures of component-url and renderer-url, the page chunk, then the chain chunk.
export function preloadFilesFor(graph, relativePath, html) {
  const segments = relativePath.split(sep)
  const kind = segments[segments.length - 2]
  const component = html.match(/component-url="\/_astro\/(AppIsland\.[^"/]+\.js)"/)?.[1]
  const renderer = html.match(/renderer-url="\/_astro\/([^"/]+\.js)"/)?.[1]
  if (!component || !renderer || !graph.has(component) || !graph.has(renderer)) {
    throw new Error(
      `modulepreload: ${relativePath} has an astro-island whose component-url (${component}) or renderer-url ` +
        `(${renderer}) is missing or not in dist/_astro`,
    )
  }
  const files = [...closure(graph, component), ...closure(graph, renderer)]
  if (kind === 'borrowing') files.push(...closure(graph, onlyChunk(graph, /^BorrowersPage\.[A-Za-z0-9_-]+\.js$/)))
  // /club/ and its tab pages (/club/rewards/, /club/friends/, /club/community/) all render ClubPage.
  if (segments.slice(0, -1).includes('club'))
    files.push(...closure(graph, onlyChunk(graph, /^ClubPage\.[A-Za-z0-9_-]+\.js$/)))
  if (kind !== 'defi' && kind !== 'hpo') files.push(...closure(graph, onlyChunk(graph, /^chain\.[A-Za-z0-9_-]+\.js$/)))
  return [...new Set(files)]
}

export function insertLinks(html, files) {
  const links = files.map((file) => `<link rel="modulepreload" href="/_astro/${file}">`).join('')
  // After the stylesheet, so the CSS that paints the static shell is still asked for first.
  const sheet = html.indexOf('<link rel="stylesheet"')
  const index = sheet >= 0 ? html.indexOf('>', sheet) + 1 : html.indexOf('</head>')
  if (index <= 0) throw new Error('modulepreload: no </head> found')
  return html.slice(0, index) + links + html.slice(index)
}

// Rewrites the given HTML files (absolute paths under distDir), or every HTML file of distDir when omitted.
export function addModulepreload(distDir, htmlPaths = listFiles(distDir, '.html'), outDir = distDir) {
  const graph = readChunkGraph(join(distDir, '_astro'))
  const counts = []
  // Pages that already had a modulepreload link (none today): left as they are, and named in the log.
  const skipped = []
  const result = {}
  for (const path of htmlPaths) {
    const html = readFileSync(path, 'utf8')
    if (!html.includes('<astro-island') || !html.includes('component-url="/_astro/AppIsland.')) continue
    if (html.includes('rel="modulepreload"')) {
      skipped.push(relative(distDir, path))
      continue
    }
    const rel = relative(distDir, path)
    const files = preloadFilesFor(graph, rel, html)
    writeFileSync(join(outDir, rel), insertLinks(html, files))
    result[rel] = files
    counts.push(files.length)
  }
  return { pages: counts.length, min: Math.min(...counts), max: Math.max(...counts), result, skipped }
}

export default function modulepreload() {
  return {
    name: 'hipo:modulepreload',
    hooks: {
      'astro:build:done': ({ dir, logger }) => {
        const { pages, min, max, skipped } = addModulepreload(fileURLToPath(dir))
        if (skipped.length > 0) logger.warn(`modulepreload: left alone, already had links: ${skipped.join(', ')}`)
        // No page at all means the island markup changed and the check above matched nothing.
        if (pages === 0) throw new Error('modulepreload: no app page found in the build')
        logger.info(`modulepreload: ${pages} pages rewritten, ${min}-${max} links per page`)
      },
    },
  }
}
