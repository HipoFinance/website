// Adds src/scripts/prefetch-when-settled.ts to every page, the way Astro adds its own prefetch init: the
// viewport prefetch starts only once the page has settled. See specs/faster-app-page-loads.md.
import { fileURLToPath } from 'node:url'

const SCRIPT = fileURLToPath(new URL('../scripts/prefetch-when-settled.ts', import.meta.url))

export default function prefetchWhenSettled() {
  return {
    name: 'hipo:prefetch-when-settled',
    hooks: {
      'astro:config:setup': ({ injectScript }) => {
        injectScript('page', `import ${JSON.stringify(SCRIPT)}`)
      },
    },
  }
}
