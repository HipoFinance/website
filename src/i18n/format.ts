// Locale-aware number, date and duration formatting (spec §E, decision 2): every displayed number
// follows the locale's own Intl conventions — digits, grouping, decimal symbol, percent/currency
// placement, compact notation. Persian gets Persian digits and the Jalali calendar, Arabic gets
// Arabic-Indic digits, Hindi lakh grouping, Russian NBSP groups. The Intl tag comes from intlOf(): the
// registry's `lang`, except where an entry pins a numbering system (`ar` → `ar-u-nu-arab`, since plain
// `ar` formats with Latin digits in current ICU — decision 10).
// Pure, dependency-free; used by the island, Astro components and src/scripts/*.js.
import { DEFAULT_LOCALE } from './registry.mjs'
import { intlOf, type Locale } from './locale.ts'
import type { Translator } from './t.ts'

const numberFormats = new Map<string, Intl.NumberFormat>()

function numberFormat(locale: Locale, opts?: Intl.NumberFormatOptions): Intl.NumberFormat {
  const lang = intlOf(locale)
  const key = lang + (opts === undefined ? '' : JSON.stringify(opts))
  let format = numberFormats.get(key)
  if (format === undefined) {
    format = new Intl.NumberFormat(lang, opts)
    numberFormats.set(key, format)
  }
  return format
}

// Locales whose separators differ from Intl's. Persian writes "۱,۲۳۴.۵", not Intl's "۱٬۲۳۴٫۵": the
// momayyez «٫» reads as a comma in most fonts (specs/persian-number-separators.md). Both the display
// and the amount reader use them (symbolsOf), so what the field shows is what it reads; the reader
// still takes «٫» as a decimal and «٬» as a group mark, as for every locale.
const DISPLAY_SEPARATORS: Partial<Record<Locale, { decimal: string; group: string }>> = {
  fa: { decimal: '.', group: ',' },
}

function withSeparators(locale: Locale, text: string): string {
  const own = DISPLAY_SEPARATORS[locale]
  return own === undefined ? text : text.replace(/٫/g, own.decimal).replace(/٬/g, own.group)
}

export function formatNumber(locale: Locale, value: number, opts?: Intl.NumberFormatOptions): string {
  return withSeparators(locale, numberFormat(locale, opts).format(value))
}

// Nanotons → whole tokens (same default as the old Model.formatNano: up to 2 fraction digits).
export function formatNano(locale: Locale, nano: bigint | number, maxFractionDigits = 2): string {
  return formatNumber(locale, Number(nano) / 1e9, { maximumFractionDigits: maxFractionDigits })
}

// 0.032 → "3.2%" (fa "۳.۲٪").
export function formatPercent(locale: Locale, ratio: number, maxFractionDigits = 2): string {
  return formatNumber(locale, ratio, { style: 'percent', maximumFractionDigits: maxFractionDigits })
}

// 0.032 → "+3.2%", -0.032 → "-3.2%", 0 → "0%".
export function formatSignedPercent(locale: Locale, ratio: number): string {
  return formatNumber(locale, ratio, { style: 'percent', maximumFractionDigits: 2, signDisplay: 'exceptZero' })
}

// 1234567 → "1.2M" (fa "۱.۲ میلیون").
export function formatCompact(locale: Locale, value: number, maxFractionDigits = 1): string {
  return formatNumber(locale, value, { notation: 'compact', maximumFractionDigits: maxFractionDigits })
}

// style:'currency' puts the sign where the locale does. Pass e.g. { maximumSignificantDigits: 4 } for
// sub-dollar prices or { notation: 'compact' } for market caps.
export function formatUsd(locale: Locale, value: number, opts?: Intl.NumberFormatOptions): string {
  return formatNumber(locale, value, { style: 'currency', currency: 'USD', maximumFractionDigits: 2, ...opts })
}

// A token's USD price: 4 significant digits below $1 (0.00406304 → "$0.004063"), cents above.
// The same rule as the dApp's Model.formatUsdPrice, so /hpo/ and /stats/ print the same string.
export function formatUsdPrice(locale: Locale, value: number): string {
  if (value < 1) {
    return formatUsd(locale, value, { maximumSignificantDigits: 4 })
  }
  return formatUsd(locale, value, { minimumFractionDigits: 0, maximumFractionDigits: 2 })
}

// Exchange rates: 4 fixed fraction digits.
export function formatRate(locale: Locale, value: number): string {
  return formatNumber(locale, value, { minimumFractionDigits: 4, maximumFractionDigits: 4 })
}

const dateFormats = new Map<string, Intl.DateTimeFormat>()

// Locale default calendar and numbering system on purpose (fa → Jalali + Persian digits, decision 9).
export function formatDate(locale: Locale, date: Date | number, opts: Intl.DateTimeFormatOptions): string {
  const lang = intlOf(locale)
  const key = lang + JSON.stringify(opts)
  let format = dateFormats.get(key)
  if (format === undefined) {
    format = new Intl.DateTimeFormat(lang, opts)
    dateFormats.set(key, format)
  }
  return format.format(date)
}

// "3h 20m" from the catalog templates app.format.duration.hm / .m, numbers locale-formatted.
// Replaces Model.formatRemain; note it renders "0m" (not "") when nothing remains.
export function formatDuration(t: Translator, seconds: number): string {
  const total = Math.max(0, Math.floor(seconds))
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const params = { h: formatNumber(t.locale, h), m: formatNumber(t.locale, m) }
  return h === 0 ? t.t('app.format.duration.m', params) : t.t('app.format.duration.hm', params)
}

// Wraps a value in FSI … PDI (U+2068 / U+2069) so `≈ 1,234.5 GRAM` keeps reading order inside RTL text
// composed as a plain string (JSX uses the `num` utility class instead).
export function isolate(s: string): string {
  return '\u2068' + s + '\u2069'
}

// ---------------------------------------------------------------------------------------------------
// Amount input: parse anything a user of the locale might type into the ASCII "1234.5" that toNano()
// accepts, and render that ASCII back in the locale's digits for the controlled input.

interface Symbols {
  digits: string[] // index 0–9 → the locale's digit
  decimal: string
  group: string
}

const symbolCache = new Map<Locale, Symbols>()

function symbolsOf(locale: Locale): Symbols {
  let symbols = symbolCache.get(locale)
  if (symbols === undefined) {
    const lang = intlOf(locale)
    const sample = new Intl.NumberFormat(lang, { useGrouping: false }).format(9876543210)
    const sampleDigits = [...sample]
    const digits = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9']
    if (sampleDigits.length === 10) {
      for (let i = 0; i < 10; i++) {
        digits[Number('9876543210'[i])] = sampleDigits[i]
      }
    }
    const parts = new Intl.NumberFormat(lang).formatToParts(1234567.89)
    symbols = {
      digits,
      decimal: parts.find((part) => part.type === 'decimal')?.value ?? '.',
      group: parts.find((part) => part.type === 'group')?.value ?? ',',
      ...DISPLAY_SEPARATORS[locale],
    }
    symbolCache.set(locale, symbols)
  }
  return symbols
}

// Arabic-Indic U+0660–0669, Extended Arabic-Indic (Persian) U+06F0–06F9, Devanagari U+0966–096F, and
// fullwidth U+FF10–FF19 → ASCII.
const NATIVE_DIGITS = /[\u0660-\u0669\u06f0-\u06f9\u0966-\u096f\uff10-\uff19]/g
const DIGIT_BASES = [0x0660, 0x06f0, 0x0966, 0xff10]

function toAsciiDigit(ch: string): string {
  const code = ch.charCodeAt(0)
  for (const base of DIGIT_BASES) {
    if (code >= base && code <= base + 9) {
      return String(code - base)
    }
  }
  return ch
}

// Bidi control marks, which never mean anything in a number: U+200E/U+200F LRM/RLM, U+061C ALM,
// U+2066–U+2069 isolates, U+202A–U+202E embeddings.
const BIDI_MARKS = /[\u200e\u200f\u061c\u2066-\u2069\u202a-\u202e]/g

// Group-only symbols — never a decimal in any locale: whitespace incl. NBSP U+00A0, NNBSP U+202F and
// thin space U+2009 (what ru, fr, … group with) and the ARABIC THOUSANDS SEPARATOR '٬' U+066C (fa, ar).
// Runs of them are normalised to the single GROUP_MARK before tokenising.
const GROUP_ONLY = /[\s\u00a0\u202f\u2009\u066c]+/g
const GROUP_MARK = '\u00a0'
// Leading/trailing whitespace is trimmed first ("12 " is 12); a leading/trailing '٬' is not ("۱٬" is
// an unfinished group, not 1).
const EDGE_WHITESPACE = /^[\s\u00a0\u202f\u2009]+|[\s\u00a0\u202f\u2009]+$/g

// Any other separator a user might type: ASCII '.' and ',', Arabic decimal '٫' U+066B and Arabic comma
// '،' U+060C (used as a decimal separator on Persian keyboards).
const SEPARATORS = new Set(['.', ',', '\u066b', '\u060c'])

// toNano() precision: amounts are integers of 1e-9 GRAM, so more fraction digits than this cannot be sent.
const MAX_FRACTION_DIGITS = 9

// The digits before the first group symbol: 1–3, never leading-zero ("0.123" is a decimal in any locale).
const GROUP_HEAD = /^[1-9][0-9]{0,2}$/

// Returns ASCII "1234.5" (a trailing "." is kept so a controlled input can show "12." mid-typing; a
// leading "." becomes "0."), or undefined for empty input, unknown characters or an unparseable mix of
// separators. Decimal-vs-group rules (spec §E; the money path, so ambiguity resolves to "invalid",
// never to a guess):
//   - whitespace between digits and '٬' U+066C remain unconditional group marks in every locale — they
//     are never read as a decimal, so "fa '۱٬'" / "'۱٬۰'" and "ru '1 0'" stay invalid;
//   - the locale's group symbol is a group only where the string CAN actually be one: "1,000" in en is
//     1000. But a string en's own grouping rules could never produce as a group — "22,22", "0,3", "1,",
//     "1234,5" — has no other possible reading, so the symbol falls through as the decimal instead of
//     being rejected. This matters because a mobile numeric keypad follows the device's region, not the
//     page's: on the English site a device set to a comma-decimal region offers a "," key and no "." at
//     all, so without this fallback such a visitor could never type a decimal amount at all. Likewise
//     "1.5" in de is invalid (de's decimal is ",") — the field shows the invalid colour until fixed;
//   - the locale's decimal symbol, alone, is the decimal ("1,5" de, "1.000" en = 1.000);
//   - a single FOREIGN separator (neither the locale's group nor its decimal: "1.5" ru, "۱،۵" fa)
//     is the decimal too — unless it sits where a thousands group would ("1.500" in ru: a 1–3 digit
//     head, exactly three digits after), which is ambiguous and therefore invalid, not a guess.
//     (fa's own marks are "." and "," since specs/persian-number-separators.md, so "1,500" there is
//     1500 and "۱.۵۰۰" is 1.5, as in en; Intl's «٫» is folded to "." first, see foldIntlDecimal);
//   - the same non-decimal separator repeated is grouping ("1,234,567" en, Hindi "12,34,567"); the
//     locale's decimal symbol repeated is garbage;
//   - two different separators: the last one (occurring once) is the decimal, the other the group
//     ("1,234.5" en, "1.234,5" de); three kinds (or whitespace plus two) is garbage.
// Group symbols must separate plausible groups: head 1–3 digits without a leading zero, middle runs
// 2–3 (Hindi lakh), the last exactly 3, none after the decimal. Rejects "1.2,3", "1,2,3",
// "0,123,456", "1,000,00". More than 9 fraction digits (MAX_FRACTION_DIGITS) is rejected too, since
// toNano could not represent it.
// A locale whose separators replace Intl's (DISPLAY_SEPARATORS) still reads Intl's decimal as its
// decimal: Persian keyboards type «٫», so fa "۱٫۵۰۰" stays 1.5 and is not taken for a thousands group.
// Folded to the locale's own decimal before tokenising. (Intl's group «٬» is group-only already.)
const INTL_DECIMAL = /\u066b/g
function foldIntlDecimal(locale: Locale, text: string): string {
  const own = DISPLAY_SEPARATORS[locale]
  return own === undefined ? text : text.replace(INTL_DECIMAL, own.decimal)
}

export function parseNumberInput(locale: Locale, raw: string): string | undefined {
  const symbols = symbolsOf(locale)
  const cleaned = foldIntlDecimal(locale, raw)
    .replace(NATIVE_DIGITS, toAsciiDigit)
    .replace(BIDI_MARKS, '')
    .replace(EDGE_WHITESPACE, '')
    .replace(GROUP_ONLY, GROUP_MARK)
  if (cleaned === '') {
    return undefined
  }
  // Tokenise into digits and separators; anything else is rejected.
  const separators: { ch: string; index: number }[] = []
  for (let i = 0; i < cleaned.length; i++) {
    const ch = cleaned[i]
    if (ch >= '0' && ch <= '9') {
      continue
    }
    if (ch === GROUP_MARK || SEPARATORS.has(ch) || ch === symbols.decimal || ch === symbols.group) {
      separators.push({ ch, index: i })
      continue
    }
    return undefined
  }
  if (!/[0-9]/.test(cleaned)) {
    return undefined
  }
  const spaced = separators.some((s) => s.ch === GROUP_MARK)
  const distinct = [...new Set(separators.map((s) => s.ch))].filter((ch) => ch !== GROUP_MARK)
  const count = (ch: string) => separators.filter((s) => s.ch === ch).length
  let decimal: string | undefined
  if (distinct.length === 0) {
    decimal = undefined
  } else if (distinct.length === 1) {
    const ch = distinct[0]
    if (count(ch) === 1) {
      // Whether the whole string reads exactly as one thousands group ("1,000", never "0,3" or "1,5").
      const { index } = separators[0]
      const looksGrouped = GROUP_HEAD.test(cleaned.slice(0, index)) && cleaned.length - index - 1 === 3
      if (spaced || ch === symbols.decimal) {
        // Group-only marks already group, so anything else is the decimal; the locale's decimal always is.
        decimal = ch
      } else if (ch === symbols.group) {
        // The locale's group symbol groups only where it CAN be a group: "1,000" is 1000 on the
        // English page, whatever device typed it. A single one in a string that cannot be a thousands
        // group ("22,22", "0,3", "1,", "1234,5") has no other possible reading, so it is the decimal.
        decimal = looksGrouped ? undefined : ch
      } else if (looksGrouped) {
        // A foreign separator that looks exactly like a thousands group: ambiguous, so not a guess.
        return undefined
      } else {
        decimal = ch
      }
    } else {
      if (spaced || (ch === symbols.decimal && ch !== symbols.group)) {
        return undefined
      }
      decimal = undefined
    }
  } else if (distinct.length === 2 && !spaced) {
    const last = separators[separators.length - 1]
    if (count(last.ch) !== 1) {
      return undefined
    }
    decimal = last.ch
  } else {
    return undefined
  }
  const decimalAt = decimal === undefined ? -1 : cleaned.indexOf(decimal)
  const groups = separators.filter((s) => s.ch !== decimal)
  if (groups.length > 0) {
    // Exactly one group symbol kind (whitespace or the one derived above), all before the decimal.
    const group = groups[0].ch
    if (groups.some((s) => s.ch !== group || (decimalAt !== -1 && s.index > decimalAt))) {
      return undefined
    }
    const integer = decimalAt === -1 ? cleaned : cleaned.slice(0, decimalAt)
    const runs = integer.split(group)
    const middle = runs.slice(1, -1)
    if (
      !GROUP_HEAD.test(runs[0]) ||
      runs[runs.length - 1].length !== 3 ||
      middle.some((run) => run.length < 2 || run.length > 3)
    ) {
      return undefined
    }
  }
  let result = ''
  for (const ch of cleaned) {
    if (ch >= '0' && ch <= '9') {
      result += ch
    } else if (ch === decimal) {
      result += '.'
    }
    // group symbols are dropped
  }
  if (result.startsWith('.')) {
    result = '0' + result
  }
  // A leading-zero integer part ("0123", "00") is garbage, not 123.
  if (/^0[0-9]/.test(result)) {
    return undefined
  }
  const fraction = result.indexOf('.')
  if (fraction !== -1 && result.length - fraction - 1 > MAX_FRACTION_DIGITS) {
    return undefined
  }
  return result
}

// Leading whitespace is trimmed the way parseNumberInput trims it; TRAILING whitespace is not, and
// that difference is the whole subtlety of the predicate below — see isViablePrefix.
const LEAD_WHITESPACE = /^[\s\u00a0\u202f\u2009]+/
const GROUP_ONLY_CHAR = /[\s\u00a0\u202f\u2009\u066c]/

// Could `raw` still become a number by typing more? The amount input drops a keystroke that appends
// a character no continuation can rescue, so the field stops accumulating text that is only ever
// rejected ("0,,,546164," was reported sitting in it, red, on 2026-09-01). "0," is viable — it is on
// its way to "0,5" — but "0,," is not, and neither is "0,546164,": a head of "0" can never satisfy
// GROUP_HEAD, so as soon as a second symbol forces one of them to group, nothing can save it.
//
// The predicate is exact, not a heuristic, and both directions are brute-forced in
// scripts/i18n-selftest.mjs: EVERY prefix of EVERY string parseNumberInput accepts is viable (a
// filter that blocked one would make a reachable amount untypeable — strictly worse than the bug it
// fixes), and every string it rejects really has no completion.
//
// Note the asymmetry with parseNumberInput's normalisation: a trailing whitespace run is trimmed
// there ("1 " is 1) but must be kept here, because the moment anything follows it, it is a group
// mark ("1 " + "000" is 1000, "1 " + "," is dead). parseNumberInput is therefore consulted first, so
// a string that already parses is always viable whatever its trailing whitespace does.
export function isViablePrefix(locale: Locale, raw: string): boolean {
  if (parseNumberInput(locale, raw) !== undefined) {
    return true
  }
  const symbols = symbolsOf(locale)
  const cleaned = foldIntlDecimal(locale, raw)
    .replace(NATIVE_DIGITS, toAsciiDigit)
    .replace(BIDI_MARKS, '')
    .replace(LEAD_WHITESPACE, '')
    .replace(GROUP_ONLY, GROUP_MARK)
  if (cleaned === '') {
    return true
  }
  const separators: { ch: string; index: number }[] = []
  for (let i = 0; i < cleaned.length; i++) {
    const ch = cleaned[i]
    if (ch >= '0' && ch <= '9') {
      continue
    }
    if (ch === GROUP_MARK || SEPARATORS.has(ch) || ch === symbols.decimal || ch === symbols.group) {
      separators.push({ ch, index: i })
      continue
    }
    return false // an unknown character: the tokeniser's `return undefined`, and no append undoes it
  }
  // What parseNumberInput will make of the finished string comes down to two choices: which symbol
  // groups, and which one is the decimal. Try every pair this locale could end up with — the prefix
  // is viable if a completion exists under any one of them.
  const decimals = [...new Set([...SEPARATORS, symbols.decimal, symbols.group])].filter(
    (ch) => !GROUP_ONLY_CHAR.test(ch),
  )
  for (const group of [undefined, GROUP_MARK, ...decimals]) {
    for (const decimal of [undefined, ...decimals]) {
      if ((group === undefined || group !== decimal) && canComplete(cleaned, separators, group, decimal, symbols)) {
        return true
      }
    }
  }
  return false
}

// Can `cleaned` be finished into a string parseNumberInput reads with this group symbol (undefined:
// no grouping at all) and this decimal symbol (undefined: no decimal)? Every clause below is a rule
// parseNumberInput applies to the finished string, checked against the part already typed.
function canComplete(
  cleaned: string,
  separators: { ch: string; index: number }[],
  group: string | undefined,
  decimal: string | undefined,
  symbols: Symbols,
): boolean {
  // Every symbol typed so far has to play one of the two roles: a third kind is rejected outright,
  // and so is a group mark next to a second kind (`distinct.length === 2 && !spaced`).
  if (separators.some((s) => s.ch !== group && s.ch !== decimal)) {
    return false
  }
  const decimalCount = decimal === undefined ? 0 : separators.filter((s) => s.ch === decimal).length
  // The decimal occurs exactly once (`count(ch) !== 1` never yields a decimal) and is the last
  // symbol in the string: a group after it fails `s.index > decimalAt`.
  if (decimalCount > 1 || (decimalCount === 1 && separators[separators.length - 1].ch !== decimal)) {
    return false
  }
  // …which also means a group symbol not typed yet can no longer be added once the decimal is in.
  const groupCount = group === undefined ? 0 : separators.filter((s) => s.ch === group).length
  if (group !== undefined && groupCount === 0 && decimalCount === 1) {
    return false
  }
  // The locale's own decimal symbol, alone in the string, is always read as the decimal (`ch ===
  // symbols.decimal`) and repeated it is rejected — so it can only group if a second kind arrives to
  // take the decimal role ("1.234.567,8" in en).
  if (group !== undefined && group !== GROUP_MARK && decimal === undefined && group === symbols.decimal) {
    return false
  }
  const decimalAt = decimalCount === 1 ? separators[separators.length - 1].index : -1
  if (decimalAt !== -1 && cleaned.length - decimalAt - 1 > MAX_FRACTION_DIGITS) {
    return false
  }
  const integer = decimalAt === -1 ? cleaned : cleaned.slice(0, decimalAt)
  if (group === undefined) {
    return !/^0[0-9]/.test(integer) // the leading-zero rejection, applied to the result
  }
  const runs = integer.split(group)
  const head = runs[0]
  if (runs.length === 1) {
    // No group symbol typed yet, so the head is still open: it has to be able to reach GROUP_HEAD.
    return head.length <= 3 && head[0] !== '0'
  }
  // Closed runs are fixed for good: GROUP_HEAD on the head, 2–3 (Hindi lakh) in the middle. The last
  // run is either closed by the decimal, and must already be 3, or still open, and must be able to
  // reach 3 — as a middle run of a longer number, or as the last one.
  return (
    GROUP_HEAD.test(head) &&
    !runs.slice(1, -1).some((run) => run.length < 2 || run.length > 3) &&
    (decimalAt === -1 ? runs[runs.length - 1].length <= 3 : runs[runs.length - 1].length === 3)
  )
}

// ASCII "1234.5" → the locale's digits and decimal symbol, no grouping (for the amount input display).
// English is returned unchanged. Round-trips through parseNumberInput for every registry locale.
export function formatInput(locale: Locale, ascii: string): string {
  const symbols = symbolsOf(locale)
  let result = ''
  for (const ch of ascii) {
    if (ch >= '0' && ch <= '9') {
      result += symbols.digits[Number(ch)]
    } else if (ch === '.') {
      result += symbols.decimal
    } else {
      result += ch
    }
  }
  return result
}

// Plain ASCII "1234.5" for amounts the user must retype into another tool (the multisig transfer
// amount): English formatting, no grouping, so every locale gets "0.1", not "۰٫۱" or "0,1". Note that
// `numberingSystem: 'latn'` alone is not enough — de/ru keep their "," decimal under it.
// Exact by default: all nine decimals, trailing zeros cut, computed on the bigint so amounts above
// 2^53 nano are not rounded through a float. A rounded copy would differ from the deep link and from
// what the page says (12.345678912 copied as "12.35" after Max). A smaller maxFractionDigits rounds
// half up.
export function formatAsciiNano(nano: bigint | number, maxFractionDigits = 9): string {
  let n = typeof nano === 'bigint' ? nano : BigInt(Math.round(nano))
  const sign = n < 0n ? '-' : ''
  if (n < 0n) {
    n = -n
  }
  const digits = Math.max(0, Math.min(9, Math.floor(maxFractionDigits)))
  const unit = 10n ** BigInt(9 - digits)
  n = ((n + unit / 2n) / unit) * unit
  const whole = (n / 1_000_000_000n).toString()
  const fraction = (n % 1_000_000_000n).toString().padStart(9, '0').slice(0, digits).replace(/0+$/, '')
  return sign + whole + (fraction === '' ? '' : '.' + fraction)
}
