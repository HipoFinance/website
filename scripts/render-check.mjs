#!/usr/bin/env node
// Loads deployed pages in a real browser and fails if they do not actually render.
//
// WHY THIS EXISTS. On 2026-09-08 a one-line import change moved @ton/core into the eagerly loaded
// island chunk, ahead of the Buffer polyfill that lives behind a dynamic import. Every app page
// then served HTTP 200 with a complete HTML shell, threw during hydration, and displayed nothing.
// No status-code check, link check or build step caught it -- the build passed, the deploy passed,
// and the site was broken until a person opened it. This is the check that closes that gap: a page
// is "up" when it has rendered, not when it has responded.
//
// On the night of 2026-12-13 the opposite happened: the pages loaded but GitHub Pages served none
// of their /_astro/ files, so readers got pages with no styles and no app. This check passed all
// along, because the static shell alone holds enough text for --min-text and --expect. So it now
// also fails when any file from the page's own site does not load, and --absent can require the
// island to have replaced the shell.
//
// No dependencies, deliberately. It drives whatever Chrome the runner already has over the
// DevTools Protocol using Node's built-in WebSocket (Node >= 22), so there is no Playwright
// install, no browser download, and nothing to keep in step with a lockfile.
//
//   node scripts/render-check.mjs [options] <url>...
//
//     --min-text=N     fail if document.body.innerText is shorter (default 300)
//     --expect=REGEX   fail unless the rendered text matches (repeatable)
//     --absent=CSS     fail while an element matches this selector (repeatable); for an app page,
//                      '[data-app-loading]' means the island has hydrated and removed the shell
//     --build=SHA      wait until <meta name="build"> starts with SHA, then check
//     --timeout=MS     how long to wait for the above (default 90000)
//
//   Always: every request to the page's own origin (its CSS, JavaScript, fonts, images, JSON)
//   must load with a status below 400 and finish before the deadline, and every stylesheet must be
//   applied. A failed load is retried with up to 3 fresh reloads, 10 s apart, in case the CDN
//   was still settling after the deploy; a failure that outlasts them fails the check, and the
//   ones that cleared are printed as notes.

const args = process.argv.slice(2)
const opt = (name, fallback) => {
    const hit = args.find((a) => a.startsWith(`--${name}=`))
    return hit === undefined ? fallback : hit.slice(name.length + 3)
}
const all = (name) => args.filter((a) => a.startsWith(`--${name}=`)).map((a) => a.slice(name.length + 3))

const urls = args.filter((a) => !a.startsWith('--'))
const minText = Number(opt('min-text', '300'))
const expects = all('expect').map((r) => new RegExp(r))
const absents = all('absent')
const wantBuild = opt('build', '')
const timeoutMs = Number(opt('timeout', '90000'))

if (urls.length === 0) {
    console.error('usage: render-check.mjs [options] <url>...')
    process.exit(2)
}

// The whole point of having no dependencies is the built-in WebSocket, which arrived in Node 22.
// Failing here with the reason beats failing later with "WebSocket is not defined".
if (typeof WebSocket === 'undefined') {
    console.error(`This needs Node 22 or newer for its built-in WebSocket; this is ${process.version}.`)
    console.error('In Actions, add an actions/setup-node step with node-version: 24 before this one.')
    process.exit(2)
}

// Errors that are expected on these sites and say nothing about whether the page rendered. Keep
// this list short and specific: a broad pattern here would hide the very failure this script is for.
const benign = [
    // Both sites are Telegram Mini Apps. Opened in an ordinary browser, the bridge cannot find its
    // launch parameters and rejects. That happens on a fully working page.
    /LaunchParamsRetrieveError/,
    /tgWebAppPlatform/,
]

import { spawn } from 'node:child_process'
import { existsSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'

function findChrome() {
    const candidates = [
        process.env.CHROME_PATH,
        '/usr/bin/google-chrome',
        '/usr/bin/google-chrome-stable',
        '/usr/bin/chromium',
        '/usr/bin/chromium-browser',
        // Playwright's download, if someone has run `npx playwright install chromium` locally. The
        // headless shell is used rather than the full binary on purpose: it needs no libcups,
        // libcairo or libpango, so it runs on machines where the headed build will not start.
        ...['chromium_headless_shell-1234', 'chromium-1234'].flatMap((d) => [
            join(homedir(), '.cache/ms-playwright', d, 'chrome-headless-shell-linux64/chrome-headless-shell'),
            join(homedir(), '.cache/ms-playwright', d, 'chrome-linux64/chrome'),
        ]),
    ].filter(Boolean)
    const found = candidates.find((p) => existsSync(p))
    if (found === undefined) {
        console.error('No Chrome found. Set CHROME_PATH, or install chromium.')
        process.exit(2)
    }
    return found
}

const port = 9500 + Math.floor(Math.random() * 400)
const chrome = spawn(
    findChrome(),
    [
        '--headless',
        '--disable-gpu',
        '--no-sandbox',
        '--hide-scrollbars',
        '--disable-dev-shm-usage',
        `--remote-debugging-port=${String(port)}`,
        `--user-data-dir=/tmp/render-check-${String(port)}`,
        'about:blank',
    ],
    { stdio: 'ignore' },
)
process.on('exit', () => chrome.kill('SIGKILL'))

async function waitForBrowser() {
    for (let i = 0; i < 60; i++) {
        try {
            const r = await fetch(`http://127.0.0.1:${String(port)}/json/version`)
            if (r.ok) return
        } catch {
            /* not up yet */
        }
        await new Promise((r) => setTimeout(r, 500))
    }
    throw new Error('Chrome did not open its debugging port')
}

// One fresh tab per URL, so state and errors never leak between pages.
async function render(url) {
    const origin = new URL(url).origin
    const target = await (
        await fetch(`http://127.0.0.1:${String(port)}/json/new?about:blank`, { method: 'PUT' })
    ).json()
    const ws = new WebSocket(target.webSocketDebuggerUrl)
    await new Promise((resolve, reject) => {
        ws.onopen = resolve
        ws.onerror = reject
    })

    let id = 0
    const pending = new Map()
    let errors = []
    // Requests to the page's own origin: those still loading, and those that failed.
    let inflight = new Map()
    let failedFiles = []
    const own = (u) => typeof u === 'string' && u.startsWith(`${origin}/`)
    ws.onmessage = (e) => {
        const m = JSON.parse(e.data)
        if (m.id !== undefined && pending.has(m.id)) {
            pending.get(m.id)(m.result)
            pending.delete(m.id)
        }
        if (m.method === 'Runtime.exceptionThrown') {
            const d = m.params.exceptionDetails
            errors.push(String(d.exception?.description ?? d.text))
        }
        if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') {
            errors.push(m.params.args.map((a) => String(a.description ?? a.value)).join(' '))
        }
        if (m.method === 'Network.requestWillBeSent' && own(m.params.request.url)) {
            inflight.set(m.params.requestId, m.params.request.url)
        }
        if (m.method === 'Network.responseReceived' && own(m.params.response.url) && m.params.response.status >= 400) {
            failedFiles.push(`${String(m.params.response.status)} ${m.params.response.url}`)
        }
        if (m.method === 'Network.loadingFinished') inflight.delete(m.params.requestId)
        if (m.method === 'Network.loadingFailed') {
            const u = inflight.get(m.params.requestId)
            inflight.delete(m.params.requestId)
            // A request cut off by a navigation (a reload, the page's own stale-file reload) is
            // not a failure of the file.
            if (u !== undefined && m.params.canceled !== true) failedFiles.push(`${m.params.errorText} ${u}`)
        }
    }
    const send = (method, params = {}) =>
        new Promise((resolve) => {
            const i = ++id
            pending.set(i, resolve)
            ws.send(JSON.stringify({ id: i, method, params }))
        })
    const evaluate = async (expression) =>
        (await send('Runtime.evaluate', { expression, returnByValue: true })).result?.value

    await send('Runtime.enable')
    await send('Network.enable')
    await send('Page.enable')
    await send('Page.navigate', { url })

    // Poll rather than sleep a fixed time: hydration and, for a just-published site, Pages
    // propagation both finish when they finish. Reloads pick up a newly deployed build.
    const deadline = Date.now() + timeoutMs
    let text = ''
    let build = ''
    let present = []
    let unstyled = []
    let reloads = 0
    let retries = 0
    let lastRetry = 0
    let passes = 0
    const cleared = []
    for (;;) {
        await new Promise((r) => setTimeout(r, 2000))
        text = String((await evaluate('document.body ? document.body.innerText : ""')) ?? '')
        build = String(
            (await evaluate(`document.querySelector('meta[name="build"]')?.content ?? ''`)) ?? '',
        )
        present = (await evaluate(`${JSON.stringify(absents)}.filter((s) => document.querySelector(s))`)) ?? absents
        // A stylesheet that answered 200 with the wrong content type is never applied, and Chrome
        // reports it only as a canceled load, which the network events above ignore. Its <link>
        // then has no sheet, or (own origin) a sheet whose rules cannot be read.
        unstyled =
            (await evaluate(
                `[...document.querySelectorAll('link[rel="stylesheet"]')].filter((l) => {
                    if (!l.sheet) return true
                    if (new URL(l.href).origin !== location.origin) return false
                    try { l.sheet.cssRules; return false } catch (e) { return true }
                }).map((l) => l.href)`,
            )) ?? []
        const buildOk = wantBuild === '' || wantBuild.startsWith(build) || build.startsWith(wantBuild)
        const filesOk = failedFiles.length === 0
        const ok =
            text.length >= minText &&
            expects.every((re) => re.test(text)) &&
            buildOk &&
            present.length === 0 &&
            unstyled.length === 0 &&
            filesOk &&
            inflight.size === 0
        // Two passing polls in a row, so the files the page fetches after hydrating (the chain
        // and wallet chunks) have had time to start and are checked too.
        passes = ok ? passes + 1 : 0
        if (passes >= 2 || Date.now() > deadline) break
        // A stale build means the deploy has not propagated; a short page may just still be
        // hydrating, so only reload for the former.
        if (!buildOk && reloads < 20) {
            reloads++
            await send('Page.reload', { ignoreCache: true })
        } else if (!filesOk && retries < 3 && Date.now() - lastRetry > 10000) {
            // At most one retry every 10 s, so the CDN gets about half a minute to settle.
            lastRetry = Date.now()
            retries++
            cleared.push(...failedFiles, ...errors)
            failedFiles = []
            errors = []
            inflight = new Map()
            await send('Page.reload', { ignoreCache: true })
        }
    }

    ws.close()
    return { url, text, build, errors, present, unstyled, failedFiles, loading: [...inflight.values()], cleared }
}

await waitForBrowser()

let failed = false
for (const url of urls) {
    const r = await render(url)
    const real = r.errors.filter((e) => !benign.some((b) => b.test(e)))
    const missing = expects.filter((re) => !re.test(r.text))
    const buildOk = wantBuild === '' || wantBuild.startsWith(r.build) || r.build.startsWith(wantBuild)

    const problems = []
    if (r.text.length < minText) problems.push(`rendered only ${String(r.text.length)} chars (need ${String(minText)})`)
    if (missing.length > 0) problems.push(`missing from the page: ${missing.map(String).join(', ')}`)
    if (!buildOk) problems.push(`build stamp is "${r.build}", expected "${wantBuild}"`)
    if (r.present.length > 0) problems.push(`still on the page: ${r.present.join(', ')}`)
    const files = [...new Set(r.failedFiles)]
    if (files.length > 0) problems.push(`files that did not load:\n    ${files.slice(0, 10).join('\n    ')}`)
    // The loop only ends with files still loading when it ran out of time.
    if (r.loading.length > 0) problems.push(`files still loading at the deadline:\n    ${r.loading.slice(0, 10).join('\n    ')}`)
    if (r.unstyled.length > 0) problems.push(`stylesheets not applied:\n    ${r.unstyled.slice(0, 10).join('\n    ')}`)
    if (real.length > 0) problems.push(`uncaught errors:\n    ${real.slice(0, 5).join('\n    ')}`)

    if (problems.length === 0) {
        console.info(`PASS  ${url}  (${String(r.text.length)} chars${r.build ? `, build ${r.build}` : ''})`)
        const notes = [...new Set(r.cleared)]
        if (notes.length > 0) console.info(`  note: cleared after a reload:\n    ${notes.slice(0, 10).join('\n    ')}`)
    } else {
        failed = true
        console.error(`FAIL  ${url}`)
        for (const p of problems) console.error(`  - ${p}`)
        console.error(`  first 200 chars: ${r.text.replace(/\s+/g, ' ').slice(0, 200)}`)
    }
}

chrome.kill('SIGKILL')
process.exit(failed ? 1 : 0)
