import { RefreshCw } from 'lucide-react'
import { useEffect, useId, useMemo, useRef, useState } from 'react'
import type { KeyboardEvent, PointerEvent, TouchEvent } from 'react'
import type { ChartPoint } from './prometheus'
import { computeDelta, type DeltaFormat, type DeltaUnit } from './delta'

// Presentational only — no Model import, so it stays swappable for a real chart library later
// (see specs/app-stats-charts.md) without dragging the dApp store along.

export interface ChartSeriesInput {
  key: string
  name: string
  color: string
  points: ChartPoint[]
  // Colour class for this series' value in the readout row. Neutral ink by default (see the note on
  // the readout row); the APY chart opts in: text-positive for the APY, text-text-faint for
  // the last round, each matching its line.
  valueClass?: string
}

export type ChartStatus = 'loading' | 'refreshing' | 'error' | 'empty' | 'done'

export interface LineChartProps {
  title: string
  series: ChartSeriesInput[]
  status: ChartStatus
  domainStart: number
  domainEnd: number
  maxGapSeconds: number
  stepped?: boolean
  // Fill under the first series, per the design's TVL card. Omitted elsewhere.
  areaFill?: string
  valueFormat: (v: number) => string
  // The chart passes the fewest fraction digits (1 to 3) that keep every gridline label distinct.
  axisFormat?: (v: number, fractionDigits: number) => string
  deltaUnit: DeltaUnit
  deltaFormat: DeltaFormat
  // Suppress the first-to-last delta in the header. Set it for a series that CYCLES rather than
  // trends: instant liquidity swings between millions and near zero on the round cycle, so a
  // first-to-last comparison picks two arbitrary phases of a wave and reports the gap as a change.
  // It reads as -100% mid-cycle and as a gain of millions of percent six hours later, in the same
  // green/coral the page uses for real trends -- and the delta is the number a glancing reader
  // anchors on. Nothing can make that figure mean something here, so the honest move is to omit
  // it. Leave unset wherever the series genuinely trends.
  hideDelta?: boolean
  // One explanatory line under the title, for a chart whose shape is not self-describing.
  caption?: string
  rangeLabel: string
  // Catalog lookup (model.t) for the chart's own labels; passed in so this file stays Model-free.
  t: (key: string, params?: Record<string, string | number>) => string
  xTickFormat: (t: number) => string
  // Only the <details> data table reads this one now — the on-chart readout uses hoverTimeFormat.
  tableTimeFormat: (t: number) => string
  hoverTimeFormat: (t: number) => string
  hoveredTs: number | null
  onHover: (ts: number | null) => void
  onRetry: () => void
}

interface Size {
  width: number
  height: number
}

// top and bottom are for a 16px root font size; the chart scales them with the reader's root size.
const basePadding = { top: 12, right: 60, bottom: 24, left: 4 }

// Label widths are measured in a hidden span, not on a canvas: the labels are drawn with tabular
// figures, which a canvas cannot apply, and in Persian and Arabic digits tabular figures are about half
// as wide again as the canvas measured (65px against 43px for "۱.۱۹۵۰" at 18px), so the label column
// came out too narrow and the labels ran past the chart's edge.
let measureSpan: HTMLSpanElement | null = null
const measured = new Map<string, number>()

function labelWidth(text: string, font: string): number {
  if (typeof document === 'undefined' || document.body == null) return text.length * 7
  const key = font + '\u0000' + text
  const hit = measured.get(key)
  if (hit != null) return hit
  if (measureSpan == null || !measureSpan.isConnected) {
    measureSpan = document.createElement('span')
    measureSpan.setAttribute('aria-hidden', 'true')
    measureSpan.style.cssText = 'position:absolute;visibility:hidden;white-space:pre;inset-inline-start:0;top:0'
    document.body.appendChild(measureSpan)
  }
  measureSpan.style.font = font
  // After the shorthand, which resets it.
  measureSpan.style.fontVariantNumeric = 'tabular-nums'
  measureSpan.textContent = text
  const width = measureSpan.getBoundingClientRect().width
  // A width taken before the web font arrived is not kept, so it is measured again once it has.
  if (document.fonts == null || document.fonts.status === 'loaded') measured.set(key, width)
  return width
}

function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n))
}

// D3-style "nice numbers" so gridlines land on round values instead of raw fractions.
function niceNum(range: number, round: boolean): number {
  if (range === 0) {
    return 1
  }
  const exponent = Math.floor(Math.log10(range))
  const fraction = range / Math.pow(10, exponent)
  let niceFraction: number
  if (round) {
    if (fraction < 1.5) niceFraction = 1
    else if (fraction < 3) niceFraction = 2
    else if (fraction < 7) niceFraction = 5
    else niceFraction = 10
  } else {
    if (fraction <= 1) niceFraction = 1
    else if (fraction <= 2) niceFraction = 2
    else if (fraction <= 5) niceFraction = 5
    else niceFraction = 10
  }
  return niceFraction * Math.pow(10, exponent)
}

function niceTicks(min: number, max: number, count: number): number[] {
  if (min === max) {
    const step = niceNum(Math.abs(min) || 1, true)
    return [min - step, min, min + step]
  }
  const range = niceNum(max - min, false)
  const step = niceNum(range / (count - 1), true)
  const niceMin = Math.floor(min / step) * step
  const niceMax = Math.ceil(max / step) * step
  const ticks: number[] = []
  for (let v = niceMin; v <= niceMax + step * 0.5; v += step) {
    ticks.push(v)
  }
  return ticks
}

function buildPath(
  points: ChartPoint[],
  xScale: (t: number) => number,
  yScale: (v: number) => number,
  stepped: boolean,
  maxGapSeconds: number,
): string {
  let d = ''
  let prev: ChartPoint | null = null
  for (const p of points) {
    if (!Number.isFinite(p.v)) {
      continue
    }
    const x = xScale(p.t)
    const y = yScale(p.v)
    if (prev == null || p.t - prev.t > maxGapSeconds) {
      d += `M${x.toFixed(2)},${y.toFixed(2)} `
    } else if (stepped) {
      d += `H${x.toFixed(2)} V${y.toFixed(2)} `
    } else {
      d += `L${x.toFixed(2)},${y.toFixed(2)} `
    }
    prev = p
  }
  return d.trim()
}

// Area under the line, built per contiguous run so a data gap leaves a hole in the fill instead
// of a wedge spanning it. Each run is closed down to the plot's baseline.
function buildAreaPath(
  points: ChartPoint[],
  xScale: (t: number) => number,
  yScale: (v: number) => number,
  stepped: boolean,
  maxGapSeconds: number,
  baseline: number,
): string {
  let d = ''
  let run: ChartPoint[] = []

  const flush = () => {
    if (run.length < 2) {
      run = []
      return
    }
    const firstX = xScale(run[0].t)
    d += `M${firstX.toFixed(2)},${baseline.toFixed(2)} L${firstX.toFixed(2)},${yScale(run[0].v).toFixed(2)} `
    for (let i = 1; i < run.length; i++) {
      const x = xScale(run[i].t)
      const y = yScale(run[i].v)
      d += stepped ? `H${x.toFixed(2)} V${y.toFixed(2)} ` : `L${x.toFixed(2)},${y.toFixed(2)} `
    }
    d += `L${xScale(run[run.length - 1].t).toFixed(2)},${baseline.toFixed(2)} Z `
    run = []
  }

  for (const p of points) {
    if (!Number.isFinite(p.v)) {
      continue
    }
    const prev = run[run.length - 1]
    if (prev != null && p.t - prev.t > maxGapSeconds) {
      flush()
    }
    run.push(p)
  }
  flush()

  return d.trim()
}

function nearestPoint(points: ChartPoint[], ts: number): ChartPoint | undefined {
  const finite = points.filter((p) => Number.isFinite(p.v))
  if (finite.length === 0) {
    return undefined
  }
  let lo = 0
  let hi = finite.length - 1
  while (lo < hi) {
    const mid = (lo + hi) >> 1
    if (finite[mid].t < ts) {
      lo = mid + 1
    } else {
      hi = mid
    }
  }
  let best = finite[lo]
  if (lo > 0 && Math.abs(finite[lo - 1].t - ts) < Math.abs(best.t - ts)) {
    best = finite[lo - 1]
  }
  return best
}

const noPoints: ChartPoint[] = []

const LineChart = ({
  title,
  series,
  status,
  domainStart,
  domainEnd,
  maxGapSeconds,
  stepped = false,
  areaFill,
  valueFormat,
  axisFormat,
  deltaUnit,
  deltaFormat,
  hideDelta = false,
  caption,
  rangeLabel,
  t,
  xTickFormat,
  tableTimeFormat,
  hoverTimeFormat,
  hoveredTs,
  onHover,
  onRetry,
}: LineChartProps) => {
  const containerRef = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState<Size>({ width: 0, height: 0 })
  const [rootPx, setRootPx] = useState(16)
  const touchStateRef = useRef<{ x: number; y: number; decided: boolean; horizontal: boolean } | null>(null)
  const touchDismissTimer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const hintId = useId()
  // The spoken readout for keyboard moves only: pointer hover must not make a screen reader chatter.
  const [keyReadout, setKeyReadout] = useState('')
  // The data table is built only while its <details> is open: 8 charts × ~360 rows, built closed, cost /stats/ over a second of main thread on a slow phone and were redrawn on every hover.
  const [tableOpen, setTableOpen] = useState(false)

  useEffect(() => {
    const el = containerRef.current
    if (el == null) {
      return
    }
    const observer = new ResizeObserver((entries) => {
      const entry = entries[0]
      if (entry != null) {
        const box = entry.contentRect
        setSize({ width: box.width, height: box.height })
        const root = parseFloat(getComputedStyle(document.documentElement).fontSize)
        setRootPx(Number.isFinite(root) && root > 0 ? root : 16)
      }
    })
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  // Label widths taken before a web font arrived are wrong for it; draw again once fonts have loaded.
  const [fontsTick, setFontsLoaded] = useState(0)
  useEffect(() => {
    if (document.fonts == null) {
      return
    }
    const redraw = () => setFontsLoaded((n) => n + 1)
    document.fonts.addEventListener('loadingdone', redraw)
    void document.fonts.ready.then(redraw)
    return () => document.fonts.removeEventListener('loadingdone', redraw)
  }, [])

  useEffect(() => () => clearTimeout(touchDismissTimer.current), [])

  // Hover changes none of these, so a pointer move reuses the layout.
  const layout = useMemo(() => {
    const allValues = series.flatMap((s) => s.points.map((p) => p.v)).filter((v) => Number.isFinite(v))
    const rawMin = allValues.length > 0 ? Math.min(...allValues) : 0
    const rawMax = allValues.length > 0 ? Math.max(...allValues) : 1
    const ticks = niceTicks(rawMin, rawMax, 4)
    // Compact labels can collide on a narrow range (23,180 and 23,210 both print "23.2K"), so add
    // fraction digits until every gridline reads differently; past 3 the collision is accepted.
    const tickLabels = (() => {
      if (axisFormat == null) return ticks.map((v) => valueFormat(v))
      let labels: string[] = []
      for (let digits = 1; digits <= 3; digits++) {
        labels = ticks.map((v) => axisFormat(v, digits))
        if (new Set(labels).size === labels.length) break
      }
      return labels
    })()
    // The gutter grows to fit the widest label: long compact forms such as "23,24 тыс." would
    // otherwise be clipped at the card's edge.
    // Accessibility round 6: the axis labels follow the reader's root font size (0.75rem, 12px at 16px),
    // and the bands around them scale with it.
    const scale = rootPx / 16
    const labelPx = 0.75 * rootPx
    const padding = { ...basePadding, top: basePadding.top * scale, bottom: basePadding.bottom * scale }
    const labelFont = `${labelPx}px ${containerRef.current ? getComputedStyle(containerRef.current).fontFamily : 'sans-serif'}`
    const padRight = Math.max(
      padding.right,
      Math.ceil(Math.max(0, ...tickLabels.map((l) => labelWidth(l, labelFont)))) + 6 + 4,
    )

    const plotWidth = Math.max(1, size.width - padding.left - padRight)
    const plotHeight = Math.max(1, size.height - padding.top - padding.bottom)
    const domainSpan = domainEnd - domainStart || 1

    const xScale = (t: number) => padding.left + ((t - domainStart) / domainSpan) * plotWidth
    const xInvert = (px: number) => domainStart + ((px - padding.left) / plotWidth) * domainSpan

    const tickMin = ticks[0]
    const tickMax = ticks[ticks.length - 1]
    const tickSpan = tickMax - tickMin || Math.abs(tickMax) || 1
    const yPad = tickSpan * 0.08
    const yMin = tickMin - yPad
    const yMax = tickMax + yPad
    const yScale = (v: number) => padding.top + (1 - (v - yMin) / (yMax - yMin || 1)) * plotHeight

    // Where an x label is drawn: the first label's centre is at least half its width in from the chart's
    // edge, so it never starts left of it (a long first date such as "13 нояб." at the default size, or any
    // first date at a large text size, was cut off), and at least 16px scaled, as before round 6.
    const xLabelX = (t: number) =>
      clamp(
        xScale(t),
        Math.max(padding.left + 16 * scale, labelWidth(xTickFormat(t), labelFont) / 2 + 1),
        size.width - padRight - 16 * scale,
      )
    // At the default root size the chart's width alone picks five labels or three, as before. Above it
    // the count is the largest of five, three and two whose labels, where they are drawn, keep a gap of
    // one label height between them: long dates ("13. Nov.") at a large text size do not fit three
    // across a phone's chart.
    const xTickCount = (() => {
      const counts = size.width < 400 ? [3] : [5, 3]
      if (scale <= 1) return counts[0]
      const fits = (count: number) => {
        const boxes = Array.from({ length: count }, (_, i) => {
          const t = domainStart + (domainSpan * i) / (count - 1)
          const half = labelWidth(xTickFormat(t), labelFont) / 2
          const x = xLabelX(t)
          return [x - half, x + half]
        })
        return boxes.every((b, i) => i === 0 || b[0] - boxes[i - 1][1] >= labelPx)
      }
      return counts.find(fits) ?? 2
    })()
    const xTicks: number[] = []
    for (let i = 0; i < xTickCount; i++) {
      xTicks.push(domainStart + (domainSpan * i) / (xTickCount - 1))
    }
    return { ticks, tickLabels, scale, labelPx, padding, padRight, plotWidth, xScale, xInvert, yScale, xLabelX, xTicks }
  }, [series, valueFormat, axisFormat, size, rootPx, fontsTick, domainStart, domainEnd, xTickFormat])
  const { ticks, tickLabels, scale, labelPx, padding, padRight, plotWidth, xScale, xInvert, yScale, xLabelX, xTicks } =
    layout

  const primaryPoints = series[0]?.points ?? noPoints
  const finitePrimary = useMemo(() => primaryPoints.filter((p) => Number.isFinite(p.v)), [primaryPoints])

  const ariaLabel = useMemo(() => {
    if (finitePrimary.length === 0) {
      return t('app.chart.ariaNoData', { title, range: rangeLabel })
    }
    const values = finitePrimary.map((p) => p.v)
    const min = Math.min(...values)
    const max = Math.max(...values)
    const first = finitePrimary[0]
    const last = finitePrimary[finitePrimary.length - 1]
    return t('app.chart.ariaSummary', {
      title,
      range: rangeLabel,
      first: valueFormat(first.v),
      last: valueFormat(last.v),
      min: valueFormat(min),
      max: valueFormat(max),
    })
  }, [finitePrimary, title, rangeLabel, valueFormat, t])

  const handleHoverAt = (clientX: number, rect: DOMRect) => {
    const px = clientX - rect.left
    onHover(clamp(xInvert(px), domainStart, domainEnd))
  }

  const handlePointerMove = (e: PointerEvent<SVGSVGElement>) => {
    if (e.pointerType === 'touch') {
      return
    }
    handleHoverAt(e.clientX, e.currentTarget.getBoundingClientRect())
  }

  const handlePointerLeave = () => onHover(null)

  const handleTouchStart = (e: TouchEvent<SVGSVGElement>) => {
    const touch = e.touches[0]
    if (touch == null) {
      return
    }
    touchStateRef.current = { x: touch.clientX, y: touch.clientY, decided: false, horizontal: false }
    clearTimeout(touchDismissTimer.current)
  }

  const handleTouchMove = (e: TouchEvent<SVGSVGElement>) => {
    const state = touchStateRef.current
    const touch = e.touches[0]
    if (state == null || touch == null) {
      return
    }
    if (!state.decided) {
      const dx = touch.clientX - state.x
      const dy = touch.clientY - state.y
      if (Math.abs(dx) > 6 || Math.abs(dy) > 6) {
        state.decided = true
        state.horizontal = Math.abs(dx) > Math.abs(dy)
      }
    }
    if (state.horizontal) {
      // Only block scroll once the gesture is clearly horizontal — vertical page scroll must
      // survive over the chart.
      e.preventDefault()
      handleHoverAt(touch.clientX, e.currentTarget.getBoundingClientRect())
    }
  }

  // Load-bearing: a touch has no hover/blur to clear it, so without this timer a finger lifted off
  // the chart would leave every card's readout frozen on that sample with nothing on screen
  // pointing at it.
  const handleTouchEnd = () => {
    touchStateRef.current = null
    touchDismissTimer.current = setTimeout(() => onHover(null), 2000)
  }

  const keyMoveTo = (ts: number) => {
    onHover(ts)
    const values = series.map((s) => {
      const near = nearestPoint(s.points, ts)
      const text = near == null || Math.abs(near.t - ts) > maxGapSeconds ? '—' : valueFormat(near.v)
      return series.length > 1 ? `${s.name} ${text}` : text
    })
    setKeyReadout(`${hoverTimeFormat(ts)}, ${values.join(', ')}`)
  }

  const handleKeyDown = (e: KeyboardEvent<SVGSVGElement>) => {
    if (finitePrimary.length === 0) {
      return
    }
    if (e.key === 'Home') {
      e.preventDefault()
      keyMoveTo(finitePrimary[0].t)
      return
    }
    if (e.key === 'End') {
      e.preventDefault()
      keyMoveTo(finitePrimary[finitePrimary.length - 1].t)
      return
    }
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') {
      return
    }
    e.preventDefault()
    const currentTs = hoveredTs ?? finitePrimary[finitePrimary.length - 1].t
    let index = finitePrimary.findIndex((p) => p.t >= currentTs)
    if (index === -1) {
      index = finitePrimary.length - 1
    }
    if (e.key === 'ArrowLeft') {
      index = Math.max(0, index - 1)
    } else {
      index = Math.min(finitePrimary.length - 1, index + 1)
    }
    keyMoveTo(finitePrimary[index].t)
  }

  const showHairline = hoveredTs != null && hoveredTs >= domainStart && hoveredTs <= domainEnd
  const hairlineX = showHairline ? xScale(hoveredTs as number) : 0

  // Paint order for the overlay passes, reversed once rather than per pass. See the note on the
  // path pass below.
  const painted = useMemo(() => [...series].reverse(), [series])

  const tableRows = useMemo(() => {
    const tsSet = new Set<number>()
    const maps = series.map((s) => {
      const m = new Map<number, number>()
      for (const p of s.points) {
        if (Number.isFinite(p.v)) {
          m.set(p.t, p.v)
          tsSet.add(p.t)
        }
      }
      return m
    })
    // Newest first. The table lists every sample in the range -- 360 rows at 30d, 289 at 24h -- in a
    // 256px scroll box, so only the first handful are visible when it opens. Ascending put the
    // OLDEST of those on top, which reads as a table that stopped updating a month ago: reported
    // 2026-10-04 as "the tables are from Sep 4-5", when the data was current to the minute. The
    // chart above still runs left to right; this is a record of samples, and a record opens on the
    // most recent one.
    const timestamps = Array.from(tsSet).sort((a, b) => b - a)
    return timestamps.map((t) => ({ t, values: maps.map((m) => m.get(t)) }))
  }, [series])

  const showChart = status === 'done' || status === 'refreshing'
  // Both need to be true: showHairline alone fires while the chart is still loading (hoveredTs can
  // be set from another card before this one has data), and showChart alone says nothing about the
  // pointer. Gates the title-slot swap, the readout plate and which values the readout shows.
  const inspecting = showChart && showHairline

  // Each series' current value, for the readout row under the title. This is the number the in-plot
  // label used to carry at 12px in --chart-ink, in the same band as the y-axis ticks, where it was
  // indistinguishable from one -- and, on the GRAM and HPO-price charts, clipped by the SVG's right
  // edge ("8.3M GRAM" needs 67px against 54px of room, and far more in fa/ar).
  const readouts = useMemo(
    () =>
      series.map((s) => {
        const finite = s.points.filter((p) => Number.isFinite(p.v))
        const last = finite[finite.length - 1]
        // A last sample older than the gap threshold is an outage, not "now". The line already breaks
        // at the gap; the headline must not promote a figure the data cannot support.
        const fresh = last != null && domainEnd - last.t <= maxGapSeconds
        const delta = hideDelta ? undefined : computeDelta(s.points, deltaUnit)
        return {
          key: s.key,
          name: s.name,
          color: s.color,
          valueClass: s.valueClass ?? 'text-text',
          // A missing series reads as nothing to show (the \u00a0 placeholder below); a series that
          // HAS samples but none fresh enough reads as a dash, same as a hovered gap -- the two
          // cases look different to the code but must not look different to the reader.
          value: last == null ? undefined : fresh ? valueFormat(last.v) : '—',
          delta: delta != null && delta.direction !== 'flat' ? delta : undefined,
        }
      }),
    [series, domainEnd, maxGapSeconds, valueFormat, hideDelta, deltaUnit],
  )

  // The sample under the hairline, per series, by the SAME gap test the plot's hover dots use -- so a
  // dash in the readout and a missing dot are always the same fact. Undefined when nothing is hovered.
  const hoverValues = useMemo(() => {
    if (!inspecting) {
      return undefined
    }
    const ts = hoveredTs as number
    return series.map((s) => {
      const near = nearestPoint(s.points, ts)
      return near == null || Math.abs(near.t - ts) > maxGapSeconds ? undefined : valueFormat(near.v)
    })
  }, [series, inspecting, hoveredTs, maxGapSeconds, valueFormat])

  const staticLayer = useMemo(
    () => (
      <>
        {ticks.map((tick, i) => {
          const y = yScale(tick)
          return (
            <g key={tick}>
              <line
                x1={padding.left}
                x2={size.width - padRight}
                y1={y}
                y2={y}
                stroke='var(--chart-grid)'
                strokeWidth={1}
              />
              <text
                x={size.width - padRight + 6}
                y={y}
                dy='0.32em'
                fontSize={labelPx}
                className='tabular-nums'
                fill='var(--chart-ink)'
              >
                {tickLabels[i]}
              </text>
            </g>
          )
        })}

        {xTicks.map((t) => (
          <text
            key={t}
            x={xLabelX(t)}
            y={size.height - 6 * scale}
            fontSize={labelPx}
            textAnchor='middle'
            className='tabular-nums'
            fill='var(--chart-ink)'
          >
            {xTickFormat(t)}
          </text>
        ))}

        {areaFill != null && series[0] != null && (
          <path
            d={buildAreaPath(series[0].points, xScale, yScale, stepped, maxGapSeconds, size.height - padding.bottom)}
            fill={areaFill}
            stroke='none'
          />
        )}

        {/* Back to front, so series[0] is drawn LAST and nothing is painted over it. It is the
                      primary series everywhere else in this component — the accessible summary, the delta
                      line, the area fill and keyboard navigation all read series[0] — and it was the one
                      series a later line could hide. On /stats/ that is exactly what happened: the
                      per-round APY, added second to sit UNDER the published average, was drawn on top of
                      it instead (2026-09-21). Order in the array stays meaning-order; only paint order
                      is reversed. */}
        {painted.map((s) => (
          <path
            key={s.key}
            d={buildPath(s.points, xScale, yScale, stepped, maxGapSeconds)}
            fill='none'
            stroke={s.color}
            strokeWidth={2.5}
            strokeLinejoin='round'
          />
        ))}

        {/* Same reason as the paths above: the primary series' end dot on top. Its value used to be
                      drawn here too; it now lives in the readout row under the title. */}
        {painted.map((s) => {
          const finite = s.points.filter((p) => Number.isFinite(p.v))
          const last = finite[finite.length - 1]
          if (last == null) {
            return null
          }
          const x = xScale(last.t)
          const y = yScale(last.v)
          return (
            <g key={s.key + '-last'}>
              <circle cx={x} cy={y} r={5} className='fill-surface' />
              <circle cx={x} cy={y} r={3} fill={s.color} />
            </g>
          )
        })}
      </>
    ),
    [layout, size, painted, areaFill, series, stepped, maxGapSeconds, xTickFormat],
  )

  return (
    // physical on purpose: chart is dir="ltr" — SVG coordinates, the padding object, and the
    // pointer-derived tooltip position below stay physical regardless of page direction.
    <div dir='ltr' className='border-border bg-surface text-text rounded-card border p-6'>
      <div className='flex flex-row flex-wrap items-baseline'>
        <h2 className='font-display font-heading text-[1.125rem]'>{title}</h2>
        {status === 'refreshing' && <RefreshCw className='text-text-faint ms-2 size-4 animate-spin' />}
        {/* Both labels share ONE grid cell, so the slot is always as wide as the wider of the two and the
            title's wrap never changes when a pointer enters a chart. Reserving that width is not fussiness:
            at 390px "Available for instant unstaking" plus a timestamp does not fit on one line, so without
            it, hovering would reflow the title to two lines and push the whole card down. */}
        <span className='text-label ms-auto grid shrink-0 ps-3'>
          <span className={'num col-start-1 row-start-1 text-end ' + (inspecting ? 'text-text-muted' : 'invisible')}>
            {hoverTimeFormat(hoveredTs ?? domainEnd)}
          </span>
          <span className={'text-text-faint col-start-1 row-start-1 text-end ' + (inspecting ? 'invisible' : '')}>
            {rangeLabel}
          </span>
        </span>
      </div>

      {caption != null && <p className='text-text-faint text-label mt-1'>{caption}</p>}

      {/* The readout row replaces both the old single-series delta line and the multi-series legend, so
          there is one shape for one series and for two: every line's current value, in that line's
          colour, with its change over the selected range. For a single series the title already names it,
          so the dot and the name are dropped and the value stands alone. A non-breaking space holds the
          row's height before any data has arrived, so seven cards do not jump when the history lands --
          the same rule the static shell follows for its chain-gated rows.

          The caption sits ABOVE this row on purpose. Only the liquidity and price charts have one, and in
          both it qualifies how to read the number -- "near zero once the next round is funded" has to be
          read before the figure it explains, not after. The value is neutral by default for the same reason:
          a near-zero liquidity figure in neutral ink under that caption is a fact, the same figure in
          text-accent is an alarm. A series opts in with valueClass; only the APY does (2026-12-09). */}
      {/* The padding is cancelled by equal negative margins so hovering only ever changes a colour,
          never the box: mt-0.5 (2px) + pt-1 (4px) reproduces the 6px mt-1.5 gave under the title,
          -mb-1 + pb-1 nets 0 so the plot's own mt-3 still gives 12px down to the chart, and -mx-2
          px-2 nets 0 while bleeding 8px into the card's p-6 so the plate's corners don't clip. */}
      <div
        className={
          '-mx-2 mt-0.5 -mb-1 flex flex-row flex-wrap items-baseline gap-x-5 gap-y-1 rounded-lg px-2 py-1 ' +
          'transition-colors duration-150 ' +
          (inspecting ? 'bg-surface-deep' : '')
        }
      >
        {readouts.map((r, i) => {
          const value = hoverValues != null ? (hoverValues[i] ?? '—') : r.value
          return (
            <div key={r.key} className='flex min-w-0 flex-row flex-wrap items-baseline gap-x-2'>
              {series.length > 1 && (
                <span className='size-2 shrink-0 self-center rounded-full' style={{ backgroundColor: r.color }} />
              )}
              <span className={'font-display num text-title font-heading ' + r.valueClass}>{value ?? '\u00a0'}</span>
              {series.length > 1 && <span className='text-text-muted text-label'>{r.name}</span>}
              {/* The delta is first-to-last over the whole range, and the only thing on the card that said
                  so -- the range label -- has just been replaced by the hovered timestamp. Left visible
                  it would read as the change AT that point, which it is not. `invisible` rather than
                  unmounting: `visibility: hidden` keeps the box so a two-series card cannot reflow
                  mid-scrub, and it drops the text from the accessibility tree while hidden. */}
              {r.delta != null && (
                <span
                  className={
                    'num text-label font-medium ' +
                    (hoverValues != null ? 'invisible ' : '') +
                    (r.delta.direction === 'up' ? 'text-positive' : 'text-accent')
                  }
                >
                  {deltaFormat(r.delta)}
                </span>
              )}
            </div>
          )
        })}
      </div>

      <div ref={containerRef} className='relative mt-3 h-[200px] sm:h-[220px]'>
        {status === 'loading' && (
          <div className='bg-surface-deep absolute inset-0 rounded-xl motion-safe:animate-pulse' />
        )}

        {status === 'error' && (
          <div className='text-text-muted flex h-full flex-col items-center justify-center gap-2 text-sm'>
            <p>{t('app.chart.loadError')}</p>
            <button
              type='button'
              className='border-border hover:text-accent cursor-pointer rounded-lg border px-3 py-1'
              onClick={onRetry}
            >
              {t('app.chart.retry')}
            </button>
          </div>
        )}

        {status === 'empty' && (
          <div className='text-text-muted flex h-full items-center justify-center text-sm'>{t('app.chart.noData')}</div>
        )}

        {showChart && size.width > 0 && (
          <svg
            width={size.width}
            height={size.height}
            viewBox={`0 0 ${size.width} ${size.height}`}
            className={
              'focus-visible:outline-accent rounded-input touch-pan-y outline-none select-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-solid' +
              (status === 'refreshing' ? ' opacity-60' : '')
            }
            tabIndex={0}
            role='img'
            aria-label={ariaLabel}
            aria-describedby={hintId}
            onPointerMove={handlePointerMove}
            onPointerLeave={handlePointerLeave}
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
            onKeyDown={handleKeyDown}
            // Load-bearing: a keyboard user who arrows to a point and then tabs away has no pointer
            // on screen to clear the hover. Without this, all seven readouts would stay frozen on
            // that historical sample.
            onBlur={() => {
              onHover(null)
              setKeyReadout('')
            }}
          >
            {staticLayer}

            {showHairline && (
              <g>
                <line
                  x1={hairlineX}
                  x2={hairlineX}
                  y1={padding.top}
                  y2={size.height - padding.bottom}
                  stroke='var(--chart-ink)'
                  strokeWidth={1}
                  opacity={0.5}
                />
                {series.map((s) => {
                  const near = nearestPoint(s.points, hoveredTs as number)
                  if (near == null || Math.abs(near.t - (hoveredTs as number)) > maxGapSeconds) {
                    return null
                  }
                  const x = xScale(near.t)
                  const y = yScale(near.v)
                  return (
                    <g key={s.key + '-hover'}>
                      <circle cx={x} cy={y} r={5} className='fill-surface' />
                      <circle cx={x} cy={y} r={3} fill={s.color} />
                    </g>
                  )
                })}
              </g>
            )}
          </svg>
        )}
      </div>

      <p id={hintId} className='sr-only'>
        {t('app.chart.keysHint')}
      </p>
      <p className='sr-only' role='status'>
        {keyReadout}
      </p>

      <details className='text-text-muted mt-2 text-xs' onToggle={(e) => setTableOpen(e.currentTarget.open)}>
        <summary className='text-text-faint hover:text-accent cursor-pointer'>{t('app.chart.showTable')}</summary>
        {tableOpen && (
          <div tabIndex={0} className='mt-2 max-h-64 overflow-auto'>
            <table className='w-full text-start tabular-nums'>
              <thead>
                <tr>
                  <th className='pe-4'>{t('app.chart.time')}</th>
                  {series.map((s) => (
                    <th key={s.key} className='pe-4'>
                      {s.name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {tableRows.map((row) => (
                  <tr key={row.t}>
                    <td className='num pe-4'>{tableTimeFormat(row.t)}</td>
                    {row.values.map((v, i) => (
                      <td key={series[i].key} className='num pe-4'>
                        {v != null ? valueFormat(v) : '—'}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </details>
    </div>
  )
}

export default LineChart
