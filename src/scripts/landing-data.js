// Refreshes the live numbers on the landing page in the visitor's browser: the hero APY pill, the
// hero holders count, the stats row, and the HPO panel stats (#hpoMarketCap #hpoCirculating #hpoHolders
// — the same ids hpo-data.js fills on the HPO page).
//
// These values are already IN the HTML: src/components/Landing.astro bakes them at build time via
// src/data/gauge.ts, so crawlers and the first paint see real figures instead of em dashes. This
// script exists to correct them for a visitor arriving between scheduled rebuilds, and it formats
// through the very same gaugeValues(), so what it writes is character-identical to what was baked
// whenever the numbers have not moved — no flash, no drift between two copies of the rounding rules.
//
// A field the gauge omits comes back undefined and is SKIPPED rather than written, so a partial
// payload can never blank out a good baked value; a failed fetch leaves the page exactly as built.
//
// This module script is deferred by the browser, so the DOM is already parsed by the time it runs —
// no need to wait for window 'load', which would also block on images.
import { LOCALES } from '../i18n/registry.mjs'
import { gaugeValues } from '../data/gauge.ts'

const locale = pageLocale()

// Every GaugeValues key that names an element on this page. `stakedExact` is handled separately —
// it is a tooltip and the screen-reader number (#statStakedExact), not an element of its own.
const IDS = [
  'heroApy',
  'heroFee',
  'heroHolders',
  'statStaked',
  'statStakedUsd',
  'statApy',
  'statFee',
  'statHolders',
  'hpoMarketCap',
  'hpoCirculating',
  'hpoHolders',
]

let updateLandingData = () => {
  fetch('https://gauge.hipo.finance/data')
    .then((res) => res.json())
    .then((res) => {
      if (!res.ok) {
        return
      }
      const values = gaugeValues(locale, res.result)
      for (const id of IDS) {
        SetText(document.getElementById(id), values[id])
      }
      // The compact staked figure renders; the exact amount rides along as a hover tooltip (the
      // Stats page shows it as selectable text for copying).
      SetTitle(document.getElementById('statStaked'), values.stakedExact)
      SetTitle(document.getElementById('statStakedUsd'), values.stakedExact)
      // Screen readers get the exact number without the trailing " GRAM", which the caption supplies.
      SetText(document.getElementById('statStakedExact'), values.stakedExact?.replace(/ GRAM$/, ''))
      fitStatFigures()
    })
    .catch(() => {})
}

let SetText = (el, text) => {
  if (el != null && text !== undefined) {
    el.textContent = text
  }
}

let SetTitle = (el, text) => {
  if (el != null && text !== undefined) {
    el.title = text
  }
}

// The four big figures never wrap (accessibility round 6): a figure too wide for its tile steps its
// font size down by 2px at a time, to a floor of 1.5rem. When one still does not fit at the floor
// (Arabic and Ukrainian "8 million US$" at 390px), the tiles go to one column, as they do below 384px,
// and the figures are fitted again. Every call starts from the CSS sizes, so a wider screen regrows them.
const FIT_IDS = ['statStakedUsd', 'statApy', 'statHolders', 'statFee']
const FIT_STEP_PX = 2
const FIT_FLOOR_REM = 1.5

function fitStatFigures() {
  const section = document.getElementById('statStakedUsd')?.closest('section')
  if (section == null) {
    return
  }
  section.style.gridTemplateColumns = ''
  // Only the two-column phone layout falls back to one column; the four-column desktop row is left alone.
  const twoColumns = getComputedStyle(section).gridTemplateColumns.trim().split(/\s+/).length === 2
  if (!fitFigures() && twoColumns) {
    section.style.gridTemplateColumns = '1fr'
    fitFigures()
  }
}

// Shrinks each figure that overflows; false when one still overflows at the floor.
function fitFigures() {
  const rootPx = parseFloat(getComputedStyle(document.documentElement).fontSize)
  let fits = true
  for (const id of FIT_IDS) {
    const el = document.getElementById(id)
    if (el == null) {
      continue
    }
    el.style.fontSize = ''
    let px = parseFloat(getComputedStyle(el).fontSize)
    while (el.scrollWidth > el.clientWidth && px - FIT_STEP_PX >= FIT_FLOOR_REM * rootPx) {
      px -= FIT_STEP_PX
      el.style.fontSize = px / rootPx + 'rem'
    }
    if (el.scrollWidth > el.clientWidth) {
      fits = false
    }
  }
  return fits
}

// The registry key whose `lang` matches <html lang> (e.g. lang="fa" → 'fa'); English otherwise.
function pageLocale() {
  const lang = document.documentElement.lang
  const match = Object.entries(LOCALES).find(([, info]) => info.lang === lang)
  return match === undefined ? 'en' : match[0]
}

let fitQueued = false
let queueFit = () => {
  if (!fitQueued) {
    fitQueued = true
    requestAnimationFrame(() => {
      fitQueued = false
      fitStatFigures()
    })
  }
}

fitStatFigures()
document.fonts?.ready.then(fitStatFigures)
// The window's resize, not a ResizeObserver on the section: the section's own size changes when the
// fit moves the tiles to one column.
window.addEventListener('resize', queueFit)

updateLandingData()
