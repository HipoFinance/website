// Copies Partytown's library files into dist/~partytown/ after the build, so src/components/Analytics.astro
// can run Google's gtag.js in a worker (specs/analytics-off-the-main-thread.md). Only the production
// files: the debug copies are not served. Nothing is copied in dev, where Analytics.astro sends nothing.
import { fileURLToPath } from 'node:url'
import { join } from 'node:path'
import { copyLibFiles } from '@qwik.dev/partytown/utils'

export default function partytown() {
  return {
    name: 'hipo:partytown',
    hooks: {
      'astro:build:done': async ({ dir, logger }) => {
        const dest = join(fileURLToPath(dir), '~partytown')
        await copyLibFiles(dest, { debugDir: false })
        logger.info(`Partytown library copied to ${dest}`)
      },
    },
  }
}
