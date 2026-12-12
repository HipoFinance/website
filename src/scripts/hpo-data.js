// Refreshes the live numbers on the HPO page: the hero market card (#hpoPrice
// #hpoMarketCap #hpoCirculating #hpoHolders) and the "Impressive metrics" card (#hpoTvlGram #hpoTvlUsd
// #hpoStakers), re-polled every 5 minutes.
//
// These values are already IN the HTML: src/components/Hpo.astro bakes them at build time via
// src/data/gauge.ts, and this script formats through the very same gaugeValues(), so a refresh
// that finds unchanged numbers writes back exactly what was baked. A field the gauge omits comes
// back undefined and is SKIPPED rather than written, so a partial payload can never blank out a
// good baked value; a failed fetch leaves the page as built and retries.
//
// The tokenomics card's supply bar (#hpoBurned #hpoSupplyCirculating #hpoSupplyHeld, each with a
// `Pct` and a `Bar` element) and the fully diluted value sentence (#hpoFdv) refresh from the same
// payload through hpoSupply(), and the list of where the burned HPO came from (#hpoBurns, with the
// buy-and-burn card's #hpoBurnBuyCard) through hpoBurns() (specs/hpo-burn-breakdown.md). The burned
// count is the one figure with an entrance: it is blanked to zero as soon as this script runs
// (the card is far below the fold) and counted up to the live figure when the card scrolls into
// view; until 2026-10-17 it came from a TON v4 run in the browser instead of the gauge
// (specs/hpo-tokenomics-supply-bar.md).
//
// Numbers follow the page's locale (spec §E): `<html lang>` is mapped back to its registry key and
// every value goes through src/i18n/format.ts, so `/fa/` gets Persian digits without any change here.
//
// Start/stop, not top-level code: /hpo/ runs under Astro's <ClientRouter />, which runs a bundled
// module once per browser tab, while the page's DOM (and locale) is replaced on every visit.
// start() runs at load and on every `astro:page-load`; stop() on `astro:before-swap` clears the
// timers, the observer and the animation frame, and lets a fetch still in flight land nowhere.

import { LOCALES } from '../i18n/registry.mjs'
import { formatNumber } from '../i18n/format.ts'
import { interpolate } from '../i18n/make-t.ts'
import { gaugeValues, hpoBurns, hpoSupply, HPO_SECTION_KEYS } from '../data/gauge.ts'

let locale = 'en'

// Every GaugeValues key that names an element on this page.
const IDS = ['hpoPrice', 'hpoMarketCap', 'hpoCirculating', 'hpoHolders', 'hpoTvlGram', 'hpoTvlUsd', 'hpoStakers']

// The burned count's entrance. The baked figure rides along as data-burned; the text is blanked to
// zero right away (only when there is a figure to count to: with the gauge down at build time the
// em dash stays) and counted up to the target (baked, or the gauge's once a refresh landed) the
// first time the figure itself scrolls fully into view. Reduced-motion users keep the baked figure
// and get each refresh at once. Once shown, refreshes write the figure directly like every other id.
let elBurned = null
let burnedTarget
let burnedSeen = false
let burnedShown = true
// The state of the current run; stop() undoes it. `runId` changes on every start and stop, so a
// fetch or animation frame of an older run sees it is stale.
let current
let runId = 0
let timer
let raf
let io

function start() {
  const root = document.getElementById('hpoPrice')
  if (root == null || root === current) {
    return
  }
  stop()
  current = root
  const id = ++runId
  locale = pageLocale()
  elBurned = document.getElementById('hpoBurned')
  burnedTarget = Number(elBurned?.dataset.burned) > 0 ? Number(elBurned.dataset.burned) : undefined
  burnedSeen = false
  burnedShown = elBurned == null || window.matchMedia('(prefers-reduced-motion: reduce)').matches
  setBurnedText()

  if (!burnedShown) {
    if (burnedTarget !== undefined) {
      SetText(elBurned, formatNumber(locale, 0))
    }
    if (typeof IntersectionObserver === 'function') {
      io = new IntersectionObserver(
        (entries) => {
          if (entries.some((entry) => entry.isIntersecting)) {
            io?.disconnect()
            burnedSeen = true
            countBurnedUp()
          }
        },
        { threshold: 1 },
      )
      io.observe(elBurned)
    } else {
      burnedSeen = true
      countBurnedUp()
    }
  }

  updateHpoData(id)
}

function stop() {
  runId++
  current = undefined
  clearTimeout(timer)
  timer = undefined
  if (raf !== undefined) {
    cancelAnimationFrame(raf)
    raf = undefined
  }
  io?.disconnect()
  io = undefined
}

// The screen-reader copy of the burned figure: always the final number, never a count-up frame.
function setBurnedText() {
  if (burnedTarget !== undefined) {
    SetText(document.getElementById('hpoBurnedText'), formatNumber(locale, Math.round(burnedTarget)))
  }
}

function countBurnedUp() {
  if (burnedShown || !burnedSeen || burnedTarget === undefined) {
    return
  }
  burnedShown = true
  const target = burnedTarget
  const duration = 1400
  const t0 = performance.now()
  const id = runId
  const tick = (now) => {
    if (id !== runId) {
      return
    }
    const p = Math.min((now - t0) / duration, 1)
    const eased = 1 - Math.pow(1 - p, 3)
    // The gauge may have refreshed the target mid-count; the last frame lands on the latest.
    SetText(elBurned, formatNumber(locale, Math.round((p < 1 ? target : burnedTarget) * eased)))
    if (p < 1) {
      raf = requestAnimationFrame(tick)
    }
  }
  raf = requestAnimationFrame(tick)
}

// The supply bar: the two compact figures and the three percentages and segment widths are
// written like the other ids; the burned count goes through the entrance above.
let updateSupply = (data) => {
  const supply = hpoSupply(locale, data)
  if (supply === undefined) {
    return
  }
  burnedTarget = supply.burnedExact
  setBurnedText()
  if (burnedShown) {
    SetText(elBurned, supply.burned)
  } else {
    countBurnedUp()
  }
  // The fully diluted value sentence: its template rides along in data-template.
  // Hidden when the payload has no price, rather than left saying the old figures beside a bar
  // that moved on.
  const elFdv = document.getElementById('hpoFdv')
  if (elFdv != null) {
    elFdv.hidden = supply.fdv === undefined
    if (supply.fdv !== undefined) {
      elFdv.textContent = interpolate(elFdv.dataset.template ?? '', {
        total: supply.total,
        fdv: supply.fdv,
        circulating: supply.circulating,
      })
    }
  }
  for (const [stem, value, pct, share] of [
    ['hpoBurned', undefined, supply.burnedPct, supply.burnedShare],
    ['hpoSupplyCirculating', supply.circulating, supply.circulatingPct, supply.circulatingShare],
    ['hpoSupplyHeld', supply.held, supply.heldPct, supply.heldShare],
  ]) {
    if (stem === 'hpoSupplyHeld' && supply.sections !== undefined) {
      SetText(document.getElementById(stem), value)
      SetText(document.getElementById(stem + 'Pct'), pct)
      const heldBar = document.getElementById(stem + 'Bar')
      if (heldBar != null) {
        heldBar.hidden = true
      }
      continue
    }
    SetText(document.getElementById(stem), value)
    SetText(document.getElementById(stem + 'Pct'), pct)
    const bar = document.getElementById(stem + 'Bar')
    if (bar != null) {
      bar.hidden = false
      bar.style.width = share + '%'
    }
  }
  // The held figure's swatch is hatched like its segments when the split is drawn, solid otherwise.
  const swatch = document.getElementById('hpoSupplyHeldSwatch')
  if (swatch != null) {
    const split = supply.sections !== undefined
    swatch.classList.toggle('hatch', split)
    swatch.classList.toggle('bg-border-strong', !split)
    if (split) {
      swatch.style.setProperty('--hatch-color', 'var(--color-border-strong)')
    } else {
      swatch.style.removeProperty('--hatch-color')
    }
  }
  // The held total split by wallet: the section bars and list rows when the payload has the split,
  // otherwise the sections leave the layout and the single held segment above is drawn.
  const list = document.getElementById('hpoHeldSections')
  if (list != null) {
    list.hidden = supply.sections === undefined
  }
  for (const key of [...HPO_SECTION_KEYS, 'other']) {
    const stem = 'hpoHeld' + key.charAt(0).toUpperCase() + key.slice(1)
    const section = supply.sections?.find((s) => s.key === key)
    const bar = document.getElementById(stem + 'Bar')
    if (bar != null) {
      bar.hidden = section === undefined
      if (section !== undefined) {
        bar.style.width = section.share + '%'
      }
    }
    const row = document.getElementById(stem)?.closest('li')
    if (row != null) {
      row.hidden = section === undefined
    }
    if (section !== undefined) {
      SetText(document.getElementById(stem), section.amount)
      SetText(document.getElementById(stem + 'Pct'), section.pct)
    }
  }
  // The bar's accessible label follows the figures; its two templates ride along in data attributes.
  const elBar = document.getElementById('hpoSupplyBar')
  if (elBar != null) {
    const d = elBar.dataset
    const labels = JSON.parse(d.labels ?? '{}')
    const sections = (supply.sections ?? [])
      .map((s) => interpolate(d.sectionItem ?? '', { label: labels[s.key] ?? s.key, amount: s.amount, pct: s.pct }))
      .join(d.separator ?? ', ')
    elBar.setAttribute(
      'aria-label',
      interpolate((supply.sections === undefined ? d.template : d.templateSections) ?? '', {
        minted: d.minted ?? '',
        burned: supply.burned,
        circulating: supply.circulating,
        held: supply.held,
        sections,
      }),
    )
  }
}

// Where the burned HPO came from. A payload whose breakdown does not add up hides the list and the
// card's sentence rather than leave parts beside a total they no longer match.
const BURN_ROWS = {
  buy: 'hpoBurnBuy',
  team: 'hpoBurnTeam',
  club: 'hpoBurnClub',
  ad: 'hpoBurnAd',
  other: 'hpoBurnOther',
}

function updateBurns(data) {
  const burns = hpoBurns(locale, data)
  const box = document.getElementById('hpoBurns')
  const list = document.getElementById('hpoBurnsList')
  const card = document.getElementById('hpoBurnBuyCard')
  if (box != null) {
    box.hidden = burns === undefined
  }
  const buy = burns?.find((b) => b.key === 'buy')
  if (card != null) {
    card.hidden = buy === undefined
    if (buy !== undefined) {
      card.textContent = '🔥 ' + interpolate(card.dataset.template ?? '', { amount: buy.amount })
    }
  }
  if (burns === undefined || list == null) {
    return
  }
  const labels = JSON.parse(list.dataset.labels ?? '{}')
  for (const [key, stem] of Object.entries(BURN_ROWS)) {
    const source = burns.find((b) => b.key === key)
    const row = document.getElementById(stem + 'Row')
    if (row != null) {
      row.hidden = source === undefined
    }
    if (source === undefined) {
      continue
    }
    SetText(document.getElementById(stem), source.amount)
    const txs = document.getElementById(stem + 'Txs')
    if (txs != null) {
      txs.hidden = source.transactions.length === 0
      // The links are rebuilt only when the set changed; hpoBurns() passes 64-hex hashes only.
      const anchors = [...txs.querySelectorAll('a')].map((a) => a.href)
      if (anchors.join() !== source.transactions.join()) {
        const intro = txs.firstChild?.nodeType === Node.TEXT_NODE ? txs.firstChild.textContent : ''
        txs.replaceChildren(document.createTextNode(intro))
        source.transactions.forEach((href, i) => {
          if (i > 0) {
            txs.append(' · ')
          }
          const a = document.createElement('a')
          a.href = href
          a.target = '_blank'
          a.rel = 'noopener noreferrer'
          a.className = 'text-accent underline underline-offset-2'
          a.setAttribute('aria-label', interpolate(list.dataset.txLabel ?? '', { n: i + 1 }))
          a.textContent = formatNumber(locale, i + 1)
          txs.append(a)
        })
      }
    }
  }
  list.setAttribute(
    'aria-label',
    interpolate(list.dataset.template ?? '', {
      items: burns.map((b) => `${labels[b.key] ?? b.key} ${b.amount}`).join(list.dataset.separator ?? ', '),
    }),
  )
}

function updateHpoData(id) {
  if (id !== runId) {
    return
  }
  clearTimeout(timer)
  timer = setTimeout(() => updateHpoData(id), 300000)

  fetch('https://gauge.hipo.finance/data')
    .then((res) => res.json())
    .then((res) => {
      // A fetch of an earlier run must not write into a later page.
      if (id !== runId || !res.ok) {
        return
      }
      // The chart (hpo-sparkline.ts) ends its line at this point, so it matches the price card.
      const usd = res.result?.hpo?.market?.current_price?.usd
      if (Number.isFinite(usd) && usd > 0) {
        window.hpoLivePrice = { t: Math.floor(Date.now() / 1000), v: usd }
        window.dispatchEvent(new CustomEvent('hpo:live-price', { detail: window.hpoLivePrice }))
      }
      const values = gaugeValues(locale, res.result)
      for (const id of IDS) {
        const el = document.getElementById(id)
        // While the chart's readout holds the price figure (hpo-sparkline.ts), a refreshed price
        // goes to data-live and the readout restores it when the pointer leaves.
        if (id === 'hpoPrice' && el?.dataset.inspecting === '1') {
          if (values[id] !== undefined) {
            el.dataset.live = values[id]
          }
          continue
        }
        SetText(el, values[id])
      }
      updateSupply(res.result)
      updateBurns(res.result)
    })
    .catch(() => {
      if (id !== runId) {
        return
      }
      clearTimeout(timer)
      timer = setTimeout(() => updateHpoData(id), 5000)
    })
}

// A function declaration, hoisted.
function SetText(el, text) {
  if (el != null && text !== undefined) {
    el.textContent = text
  }
}

// The registry key whose `lang` matches <html lang> (e.g. lang="fa" → 'fa'); English otherwise.
function pageLocale() {
  const lang = document.documentElement.lang
  const match = Object.entries(LOCALES).find(([, info]) => info.lang === lang)
  return match === undefined ? 'en' : match[0]
}

start()
document.addEventListener('astro:page-load', start)
document.addEventListener('astro:before-swap', stop)
