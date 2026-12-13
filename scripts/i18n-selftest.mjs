#!/usr/bin/env node
// Dependency-free assertions for src/i18n/format.ts and src/i18n/locale.ts.
//
//   node --experimental-strip-types scripts/i18n-selftest.mjs
//
// (Node >= 22.12; on Node >= 23.6 type stripping is on by default and the flag is accepted as a no-op.)
// The i18n modules import each other with explicit `.ts` extensions precisely so Node can load them
// without a bundler; t.ts is not imported here because it uses import.meta.glob (Vite only).

import assert from 'node:assert/strict'
import { LOCALES, DEFAULT_LOCALE, RESERVED_SEGMENTS, builtLocales, releasedLocales } from '../src/i18n/registry.mjs'
import { localizedPath, stripLocale, langOf, dirOf, intlOf, localeOf, localeParams } from '../src/i18n/locale.ts'
import {
  formatNumber,
  formatNano,
  formatPercent,
  formatSignedPercent,
  formatCompact,
  formatUsd,
  formatRate,
  formatDate,
  formatDuration,
  parseNumberInput,
  isViablePrefix,
  formatInput,
  formatAsciiNano,
  isolate,
} from '../src/i18n/format.ts'

let count = 0
function check(name, fn) {
  try {
    fn()
    count++
  } catch (error) {
    console.error(`FAIL ${name}`)
    throw error
  }
}

const locales = Object.keys(LOCALES)

// --- registry -------------------------------------------------------------------------------------
check('registry', () => {
  assert.equal(DEFAULT_LOCALE, 'en')
  for (const key of locales) assert.ok(!RESERVED_SEGMENTS.includes(key))
  assert.equal(builtLocales()[0], 'en')
  assert.ok(!releasedLocales().includes('en'))
  assert.deepEqual(
    localeParams(),
    releasedLocales().map((locale) => ({ params: { locale } })),
  )
})

// --- locale.ts ------------------------------------------------------------------------------------
check('localeOf', () => {
  assert.equal(localeOf({ params: {} }), 'en')
  assert.equal(localeOf({ params: { locale: 'fa' } }), 'fa')
  assert.throws(() => localeOf({ params: { locale: 'xx' } }))
})

check('stripLocale', () => {
  assert.deepEqual(stripLocale('/fa/stake/'), { locale: 'fa', path: '/stake/' })
  assert.deepEqual(stripLocale('/stake/'), { locale: 'en', path: '/stake/' })
  assert.deepEqual(stripLocale('/'), { locale: 'en', path: '/' })
  assert.deepEqual(stripLocale('/fa/'), { locale: 'fa', path: '/' })
  assert.deepEqual(stripLocale('/fa'), { locale: 'fa', path: '/' })
  assert.deepEqual(stripLocale('/fa?x=1'), { locale: 'fa', path: '/?x=1' })
  assert.deepEqual(stripLocale('/fa/docs/x/#y'), { locale: 'fa', path: '/docs/x/#y' })
  assert.deepEqual(stripLocale('/pt/hpo/'), { locale: 'pt', path: '/hpo/' })
  assert.deepEqual(stripLocale('/faq/'), { locale: 'en', path: '/faq/' })
  assert.deepEqual(stripLocale('/fake/'), { locale: 'en', path: '/fake/' })
})

check('localizedPath', () => {
  assert.equal(localizedPath('/stake/', 'fa'), '/fa/stake/')
  assert.equal(localizedPath('/stake/', 'en'), '/stake/')
  assert.equal(localizedPath('/', 'fa'), '/fa/')
  assert.equal(localizedPath('/', 'en'), '/')
  assert.equal(localizedPath('/fa/stake/', 'fa'), '/fa/stake/')
  assert.equal(localizedPath('/fa/stake/', 'ru'), '/ru/stake/')
  assert.equal(localizedPath('/fa/stake/', 'en'), '/stake/')
  assert.equal(localizedPath('/fa/', 'en'), '/')
  assert.equal(localizedPath('/fa', 'ru'), '/ru/')
  assert.equal(localizedPath('/stake', 'fa'), '/fa/stake')
  assert.equal(localizedPath('/docs/x/#anchor', 'fa'), '/fa/docs/x/#anchor')
  assert.equal(localizedPath('/stake/?a=1', 'fa'), '/fa/stake/?a=1')
  assert.equal(localizedPath('/hpo/', 'pt'), '/pt/hpo/')
  assert.equal(localizedPath('#top', 'fa'), '#top')
  assert.equal(localizedPath('mailto:hi@hipo.finance', 'fa'), 'mailto:hi@hipo.finance')
  assert.equal(localizedPath('tel:+1', 'fa'), 'tel:+1')
  assert.equal(localizedPath('https://hipo.finance/stake/', 'fa'), 'https://hipo.finance/stake/')
  assert.equal(localizedPath('http://x/', 'fa'), 'http://x/')
  assert.equal(localizedPath('//cdn/x', 'fa'), '//cdn/x')
  assert.equal(localizedPath('', 'fa'), '')
  assert.equal(localizedPath('./x/', 'fa'), './x/')
  // round trip used by the language switcher
  assert.equal(localizedPath(stripLocale('/fa/docs/x/').path, 'en'), '/docs/x/')
  assert.equal(localizedPath(stripLocale('/docs/x/').path, 'fa'), '/fa/docs/x/')
})

check('langOf/dirOf/intlOf', () => {
  assert.equal(langOf('pt'), 'pt')
  // `lang` stays the plain tag for <html lang>/hreflang; only Intl sees the numbering-system override.
  assert.equal(langOf('ar'), 'ar')
  assert.equal(intlOf('ar'), 'ar-u-nu-arab')
  assert.equal(intlOf('fa'), 'fa')
  assert.equal(intlOf('en'), 'en')
  assert.equal(dirOf('fa'), 'rtl')
  assert.equal(dirOf('ar'), 'rtl')
  assert.equal(dirOf('en'), 'ltr')
})

// --- format.ts ------------------------------------------------------------------------------------
check('formatNumber en unchanged', () => {
  assert.equal(formatNumber('en', 1234567.891), '1,234,567.891')
  assert.equal(formatNumber('en', 1234.5, { maximumFractionDigits: 2 }), (1234.5).toLocaleString('en-US'))
  assert.equal(formatNano('en', 1234500000000n), '1,234.5')
  assert.equal(formatNano('en', 1234567n), '0')
  assert.equal(formatNano('en', 1050000000n, 4), '1.05')
  assert.equal(formatPercent('en', 0.032), '3.2%')
  assert.equal(formatSignedPercent('en', 0.032), '+3.2%')
  assert.equal(formatSignedPercent('en', -0.032), '-3.2%')
  assert.equal(formatSignedPercent('en', 0), '0%')
  assert.equal(formatCompact('en', 1234567), '1.2M')
  assert.equal(formatUsd('en', 1234.5), '$1,234.50')
  assert.equal(formatUsd('en', 0.002345, { maximumSignificantDigits: 4 }), '$0.002345')
  assert.equal(formatRate('en', 1.05), '1.0500')
})

check('formatNumber native conventions', () => {
  // fa writes "," and "." instead of Intl's «٬» «٫» (specs/persian-number-separators.md); ar keeps Intl's.
  assert.equal(formatNumber('fa', 1234.5), '۱,۲۳۴.۵')
  assert.equal(formatNumber('fa', 1234567.89, { maximumFractionDigits: 2 }), '۱,۲۳۴,۵۶۷.۸۹')
  assert.equal(formatNumber('ru', 1234.5), '1 234,5')
  assert.equal(formatNumber('de', 1234.5), '1.234,5')
  assert.equal(formatNumber('ar', 1234.5), '١٬٢٣٤٫٥')
  // es does not group a 4-digit number (CLDR minimumGroupingDigits 2), unlike de.
  assert.equal(formatNumber('es', 1234.5), '1234,5')
  assert.equal(formatNumber('es', 1234567.89), '1.234.567,89')
  // fr groups with U+202F (narrow no-break space), uk with U+00A0 like ru. Both reach the parser as
  // group marks today because GROUP_ONLY folds whitespace; these pin the Intl output itself.
  assert.equal(formatNumber('fr', 1234567.89), '1\u202f234\u202f567,89')
  assert.equal(formatNumber('uk', 1234567.89), '1\u00a0234\u00a0567,89')
  assert.equal(formatPercent('fa', 0.032), '۳.۲٪')
  assert.equal(formatPercent('fa', 0.1749), '۱۷.۴۹٪')
  assert.ok(formatCompact('fa', 1234567).startsWith('۱.۲'))
  assert.ok(formatUsd('de', 1234.5).includes('1.234,50'))
})

check('formatDate', () => {
  const d = new Date(Date.UTC(2026, 7, 22, 12))
  assert.equal(formatDate('en', d, { month: 'long', day: '2-digit', timeZone: 'UTC' }), 'August 22')
  const fa = formatDate('fa', d, { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' })
  assert.ok(/۱۴۰۵/.test(fa), 'fa uses the Jalali calendar by default: ' + fa)
  assert.ok(/۳۱/.test(fa) && /مرداد/.test(fa), fa)
})

check('formatDuration', () => {
  const en = {
    locale: 'en',
    t: (key, params) => (key === 'app.format.duration.hm' ? `${params.h}h ${params.m}m` : `${params.m}m`),
    tHtml: () => '',
    has: () => true,
  }
  assert.equal(formatDuration(en, 3 * 3600 + 20 * 60 + 5), '3h 20m')
  assert.equal(formatDuration(en, 20 * 60), '20m')
  assert.equal(formatDuration(en, 3 * 3600), '3h 0m')
  assert.equal(formatDuration(en, 0), '0m')
  assert.equal(formatDuration(en, -10), '0m')
  const fa = {
    ...en,
    locale: 'fa',
    t: (key, params) => (key === 'app.format.duration.hm' ? `${params.h} س ${params.m} د` : `${params.m} د`),
  }
  assert.equal(formatDuration(fa, 3 * 3600 + 20 * 60), '۳ س ۲۰ د')
})

check('isolate', () => {
  assert.equal(isolate('x'), '⁨x⁩')
})

check('parseNumberInput', () => {
  const p = parseNumberInput
  // ASCII in any locale. "1234.5" / "1234,5" used to be undefined on the locales whose group symbol
  // was the character used ("." for de/tr/id/pt, "," for en): a 4-digit head can never be a
  // valid thousands group, so it now has no other reading and falls back to the decimal — the same
  // fallback that makes "22,22" work on the English page (see below).
  for (const l of locales) {
    assert.equal(p(l, '1234.5'), '1234.5', l)
    assert.equal(p(l, '1234,5'), '1234.5', l)
    assert.equal(p(l, '1234'), '1234', l)
    assert.equal(p(l, ' 12 '), '12', l)
    assert.equal(p(l, '0.5'), '0.5', l)
    assert.equal(p(l, '0,5'), '0.5', l)
    assert.equal(p(l, ''), undefined, l)
    assert.equal(p(l, '   '), undefined, l)
    assert.equal(p(l, 'abc'), undefined, l)
    assert.equal(p(l, '12a'), undefined, l)
    assert.equal(p(l, '1.2.3'), undefined, l)
    assert.equal(p(l, '1,2.3,4'), undefined, l)
    assert.equal(p(l, '1.2,3'), undefined, 'multiple decimals ' + l)
    assert.equal(p(l, '-1'), undefined, l)
    assert.equal(p(l, '1e5'), undefined, l)
    assert.equal(p(l, '.'), undefined, l)
    assert.equal(p(l, '‎۱۲۳۴٫۵‏'), '1234.5', l)
    assert.equal(p(l, '۱۲۳۴٫۵'), '1234.5', l)
    assert.equal(p(l, '۱٬۲۳۴٫۵'), '1234.5', l)
    assert.equal(p(l, '١٢٣٤٫٥'), '1234.5', l)
    assert.equal(p(l, '۱۲۳۴،۵'), '1234.5', 'arabic comma ' + l)
    assert.equal(p(l, '१२३४.५'), '1234.5', 'devanagari ' + l)
  }
  // Separators that are neither the locale's decimal nor its group symbol are decimals.
  assert.equal(p('en', '1234.5'), '1234.5')
  assert.equal(p('ru', '1234.5'), '1234.5')
  assert.equal(p('ru', '1234,5'), '1234.5')
  assert.equal(p('fa', '1234.5'), '1234.5')
  assert.equal(p('fa', '1234,5'), '1234.5')
  assert.equal(p('fa', '1.5'), '1.5')
  assert.equal(p('ar', '1.5'), '1.5')
  assert.equal(p('ru', '1.5'), '1.5')
  assert.equal(p('ru', '1,000'), '1.000')
  assert.equal(p('en', '1.000'), '1.000')
  assert.equal(p('en', '.5'), '0.5')
  assert.equal(p('en', '12.'), '12.')
  assert.equal(p('de', ',5'), '0.5')
  assert.equal(p('de', '12,'), '12.')
  assert.equal(p('de', '1,5'), '1.5')
  // locale-specific grouping
  assert.equal(p('en', '1,234.5'), '1234.5')
  assert.equal(p('en', '1,234,567.89'), '1234567.89')
  assert.equal(p('en', '1,000'), '1000')
  // One digit either side of the cliff: "1,000" is exactly a group (1000); "1,0000" has 4 digits after
  // the comma, which no thousands group is, so it falls back to the decimal instead of being rejected.
  assert.equal(p('en', '1,0000'), '1.0000')
  // The same cliff one keystroke earlier: 2 digits after the separator can only be a decimal reading,
  // 3 digits can only be a group — this is what makes normalizeAmount's blur snap jump 1000x in Model.ts.
  assert.equal(p('de', '1.50'), '1.50')
  assert.equal(p('de', '1.500'), '1500')
  assert.equal(p('en', '12,34'), '12.34')
  assert.equal(p('en', '12,345'), '12345')
  assert.equal(p('ru', '1 234,5'), '1234.5')
  assert.equal(p('ru', '1 234,5'), '1234.5')
  assert.equal(p('ru', '1 234,5'), '1234.5')
  assert.equal(p('ru', '1 234 567,89'), '1234567.89')
  assert.equal(p('ru', '1,234.5'), '1234.5')
  assert.equal(p('de', '1.234,5'), '1234.5')
  assert.equal(p('de', '1.000'), '1000')
  assert.equal(p('de', '1.234.567,89'), '1234567.89')
  assert.equal(p('fa', '۱٬۲۳۴٬۵۶۷٫۸۹'), '1234567.89')
  assert.equal(p('fa', '۱٬۰۰۰'), '1000')
  assert.equal(p('ar', '١٬٢٣٤٫٥'), '1234.5')
  // Whitespace between digits groups in every locale (what ru formats with; also "1 000" pasted in en).
  assert.equal(p('en', '1 000'), '1000')
  assert.equal(p('en', '1 000.5'), '1000.5')
  assert.equal(p('en', '1 000,5'), '1000.5')
  assert.equal(p('fa', '۱ ۰۰۰'), '1000')
  // U+066C ARABIC THOUSANDS SEPARATOR is a group in every locale (it is never a decimal anywhere).
  assert.equal(p('en', '١٬٥٠٠'), '1500')
  assert.equal(p('en', '۱٬۵۰۰'), '1500')
  assert.equal(p('ru', '١٬٥٠٠'), '1500')
  assert.equal(p('ru', '۱٬۵۰۰'), '1500')
  assert.equal(p('de', '١٬٥٠٠'), '1500')
  assert.equal(p('de', '۱٬۵۰۰'), '1500')
  assert.equal(p('en', '۱٬۵۰۰٫۵'), '1500.5')
  assert.equal(p('en', '۱٬۵'), undefined)
  // A foreign single separator placed exactly like a thousands group is ambiguous → invalid, not 1.5.
  // Unaffected by this change: these separators are foreign to fa/ru, not their own group symbol, so
  // they never reach the fallback rule below.
  assert.equal(p('ar', '1,500'), undefined)
  // fa is no longer such a locale: since specs/persian-number-separators.md "," is fa's own group and
  // "." its decimal (as in en), so "1,500" is a finished group, 1500, and "." before three digits is a
  // decimal, where both used to be refused as unclear.
  assert.equal(p('fa', '1,500'), '1500')
  assert.equal(p('fa', '1,234'), '1234')
  assert.equal(p('fa', '۱,۲۳۴'), '1234')
  assert.equal(p('fa', '۱.۵۰۰'), '1.500')
  assert.equal(p('fa', '۱۲.۳۴۵'), '12.345')
  assert.equal(p('fa', '۱,۲۳۴.۵'), '1234.5')
  // two different separators: the last is the decimal, as in every locale (en reads '1.234,5' the same)
  assert.equal(p('fa', '۱.۲۳۴,۵'), p('en', '1.234,5'))
  assert.equal(p('ru', '1.500'), undefined)
  assert.equal(p('fa', '1,50'), '1.50')
  assert.equal(p('fa', '1,5000'), '1.5000')
  assert.equal(p('fa', '0,500'), '0.500')
  // …but the locale's own decimal symbol never is.
  assert.equal(p('en', '1.000'), '1.000')
  assert.equal(p('ru', '1,000'), '1.000')
  assert.equal(p('de', '1.500'), '1500')
  assert.equal(p('de', '1,500'), '1.500')
  // The locale's OWN group symbol groups only where the string CAN actually be a thousands group.
  // Short of that — an unfinished group, a leading-zero head, or one digit too many after it — there is
  // no other possible reading, so the symbol falls back to being the decimal instead of being rejected.
  // This is the fix: a mobile keypad follows the device's region, not the page's, so a comma-decimal
  // phone on the English site has no "." key at all and, before this, could not type a decimal amount —
  // reported from the stake form as "22,22" refusing to parse (2026-08-29).
  assert.equal(p('en', '1,'), '1.')
  assert.equal(p('en', '1,0'), '1.0')
  assert.equal(p('en', '1,00'), '1.00')
  assert.equal(p('en', '1,5'), '1.5')
  assert.equal(p('en', '1234,5'), '1234.5')
  assert.equal(p('en', '22,22'), '22.22', 'the reported bug')
  assert.equal(p('en', ',234'), '0.234')
  assert.equal(p('en', '0,000'), '0.000')
  assert.equal(p('de', '1.5'), '1.5')
  assert.equal(p('de', '12.'), '12.')
  assert.equal(p('de', '.5'), '0.5')
  // Group-only marks (whitespace, U+066C) are different: they are NEVER a decimal in any locale, so a
  // lone one still leaves an unfinished group invalid rather than falling back like the ASCII separators
  // above — unaffected by this change.
  assert.equal(p('fa', '۱٬'), undefined)
  assert.equal(p('fa', '۱٬۰'), undefined)
  assert.equal(p('fa', '۱٬۰۰'), undefined)
  assert.equal(p('ru', '1 0'), undefined)
  assert.equal(p('ru', '1 00'), undefined)
  // A leading-zero head is never a thousands group, whatever the locale's group symbol is — so it too
  // has no group reading and falls back to the decimal.
  assert.equal(p('de', '0,123'), '0.123')
  assert.equal(p('de', '0.123'), '0.123')
  assert.equal(p('en', '0.123'), '0.123')
  assert.equal(p('en', '0,123'), '0.123')
  assert.equal(p('de', '12.345'), '12345')
  assert.equal(p('en', '0.001'), '0.001')
  // Implausible groupings are rejected, not silently renumbered.
  assert.equal(p('en', '1,000,00'), undefined)
  assert.equal(p('en', '0,123,456'), undefined)
  assert.equal(p('en', '1,000.5,0'), undefined)
  assert.equal(p('ru', '1 000 0'), undefined)
  assert.equal(p('ru', '1 000,000 000'), undefined)
  assert.equal(p('ru', '1 000.5,0'), undefined)
  assert.equal(p('en', '1,234,567'), '1234567')
  // A leading-zero integer part is rejected ("0123" is not 123); "0", "0." and "0.5" are fine.
  assert.equal(p('en', '0123'), undefined)
  assert.equal(p('en', '00'), undefined)
  assert.equal(p('ru', '0 123'), undefined)
  assert.equal(p('en', '0'), '0')
  assert.equal(p('en', '0.'), '0.')
  assert.equal(p('fa', '۰٫۵'), '0.5')
  // toNano precision: at most 9 fraction digits.
  assert.equal(p('en', '0.000000001'), '0.000000001')
  assert.equal(p('en', '1.234567891'), '1.234567891')
  assert.equal(p('en', '1.2345678901'), undefined)
  assert.equal(p('fa', '۱٫۲۳۴۵۶۷۸۹۰۱'), undefined)
  // The reported bug, spelled out: every prefix of "0,3" now reads on the English page, whatever
  // keypad typed it — there is no longer a device-specific code path, so this holds for every visitor.
  assert.equal(p('en', '0,3'), '0.3')
  assert.equal(p('en', '0,'), '0.')
  assert.equal(p('en', '0,000000001'), '0.000000001')
  assert.equal(p('de', '0.3'), '0.3')
  // What must NOT change, confirmed still exact: a string that reads exactly as one thousands group is
  // still a group ("1,000" en, "1.000" de, "1,234,567" en — all asserted above), and
  // real garbage stays garbage.
  assert.equal(p('en', '1,2,3'), undefined)
  assert.equal(p('en', '1,2345678901'), undefined)
  assert.equal(p('en', 'a,3'), undefined)
})

// Keystroke sequences through the amount input. Model.setAmount keeps the typed text verbatim and
// derives `amount` = parseNumberInput(locale, text) ?? '' with `amountInvalid` = (parse failed), and
// amountInNano is undefined (not sendable) whenever amountInvalid — so these prefix tables are exactly
// what the model sees after each keystroke. (Model.ts itself imports Astro/TON modules and cannot be
// loaded here.) Every prefix must be either invalid or the number the digits so far read as in the
// locale — never a thousand-fold smaller reading of a half-typed group — and the full string must
// reach the same nano in every locale.
check('amount input keystrokes', () => {
  const toNano = (ascii) => {
    const [int, frac = ''] = ascii.split('.')
    return BigInt(int + (frac + '000000000').slice(0, 9))
  }
  const sequence = (locale, typed, expected) => {
    const chars = [...typed]
    assert.equal(chars.length, expected.length, `${locale} ${typed}: table length`)
    for (let i = 1; i <= chars.length; i++) {
      const prefix = chars.slice(0, i).join('')
      assert.equal(parseNumberInput(locale, prefix), expected[i - 1], `${locale} typed "${prefix}"`)
    }
    return parseNumberInput(locale, typed)
  }
  const u = undefined
  const finals = [
    // Every prefix before the 4th digit after the separator now reads as the decimal it can only be
    // ("1." "1.0" "1.00"), then flips to the group once a 3-digit run completes it — the same cliff
    // Model.normalizeAmount documents.
    sequence('en', '1,000.5', ['1', '1.', '1.0', '1.00', '1000', '1000.', '1000.5']),
    sequence('de', '1.000,5', ['1', '1.', '1.0', '1.00', '1000', '1000.', '1000.5']),
    // fa's group mark is U+066C, unconditional in every locale — unaffected by this change.
    sequence('fa', '۱٬۰۰۰٫۵', ['1', u, u, u, '1000', '1000.', '1000.5']),
    // (a trailing space is trimmed, so "1 " still reads as 1 — the right number for what is typed)
    // ru groups with whitespace, also unconditional — unaffected by this change.
    sequence('ru', '1 000,5', ['1', '1', u, u, '1000', '1000.', '1000.5']),
    sequence('ru', '1 000,5', ['1', '1', u, u, '1000', '1000.', '1000.5']),
  ]
  for (const final of finals) assert.equal(toNano(final), 1000_500_000_000n)
  // fa's group mark, typed alone then digits, never reads as a decimal — unaffected by this change.
  assert.equal(sequence('fa', '۱٬۵', ['1', u, u]), u)
  // The bug this session fixes: en's group symbol, typed alone then one digit, cannot become a group
  // ("1,5" can never grow into "1,500"), so it now falls back to the decimal instead of staying invalid
  // — reported from the stake form as "22,22" refusing to parse on a comma-only keypad (2026-08-29).
  assert.equal(sequence('en', '1,5', ['1', '1.', '1.5']), '1.5')
  // The locale's decimal mark is a decimal from the first keystroke.
  assert.equal(sequence('en', '1.5', ['1', '1.', '1.5']), '1.5')
  assert.equal(sequence('de', '1,5', ['1', '1.', '1.5']), '1.5')
  assert.equal(sequence('fa', '۱٫۵', ['1', '1.', '1.5']), '1.5')
  assert.equal(sequence('fa', '۱،۵', ['1', '1.', '1.5']), '1.5')
  assert.equal(sequence('ru', '1,5', ['1', '1.', '1.5']), '1.5')
  // Empty and pasted strings agree with the typed ones.
  assert.equal(parseNumberInput('en', ''), u)
  assert.equal(parseNumberInput('fa', '۱٬۰۰۰'), '1000')
  assert.equal(parseNumberInput('en', '1,000'), '1000')
  // formatInput is what Max / a locale switch write back into the field; it re-parses to the same value.
  assert.equal(parseNumberInput('fa', formatInput('fa', '1000.5')), '1000.5')
  assert.equal(parseNumberInput('de', formatInput('de', '1000.5')), '1000.5')
  // en "1,000" (a finished group, 1000) and "1,0000" (four digits after the comma can never be a
  // thousands group, so it falls through to the decimal reading, 1.0000 — the same fallback that
  // makes "22,22" parse above) are BOTH viable, so isViablePrefix does not touch the 1000× cliff:
  // normalizeAmount on blur remains the only guard for it.
  assert.equal(isViablePrefix('en', '1,000'), true)
  assert.equal(isViablePrefix('en', '1,0000'), true)
})

// ---------------------------------------------------------------------------------------------------
// isViablePrefix: could `raw` still become a valid amount by typing more? This is the predicate
// setAmount's guard uses to drop a keystroke the field can never recover from (see the comment above
// setAmount in Model.ts and above isViablePrefix in format.ts).
check('isViablePrefix — the states the amount input accepts', () => {
  const v = (locale, s) => isViablePrefix(locale, s)
  // The report (2026-09-01): the field accumulated "0,,,546164,", red and unsendable. A head of "0"
  // can never be a GROUP_HEAD, so the moment a second symbol forces one of them to group, no
  // completion exists at all — the first comma is the last viable keystroke.
  assert.equal(v('en', '0'), true)
  assert.equal(v('en', '0,'), true) // "0,5" is 0.5
  assert.equal(v('en', '0,,'), false) // <- the keystroke the input now drops
  assert.equal(v('en', '0,546164'), true) // 0.546164
  assert.equal(v('en', '0,546164,'), false)
  assert.equal(v('en', '0,,,546164,'), false)
  // Mid-typing states on the way to a real amount: every one of these must survive.
  for (const s of ['', ',', '.', '1', '1,', '1,2', '1,23', '1,234', '1,234,', '1,234,5', '1,234,56', '1,234,567'])
    assert.equal(v('en', s), true, `en "${s}"`)
  for (const s of ['1,234.', '1,234.5', '1.', '.5', '12.', '22,22', '1,0000', '1.234567890']) {
    assert.equal(v('en', s), true, `en "${s}"`)
  }
  // A second decimal is dead as soon as the digits between the symbols cannot be a thousands group.
  assert.equal(v('en', '1.'), true)
  assert.equal(v('en', '1..'), false)
  assert.equal(v('en', '1.5.'), false)
  // …but not before: en reads "1.234.567,8" as 1234567.8, so "1.50." is still on its way there.
  assert.equal(v('en', '1.50.'), true)
  assert.equal(v('en', '1.500.000,'), true)
  // A middle run may be 2 or 3 digits (the "1.50." case above is the 2), never 4 — the upper bound of
  // the grouping rule in format.ts. This was pinned only by a Hindi lakh case until `hi` was removed
  // (2026-09-20); a mutation test showed nothing else catches it, so it is re-pinned here on `en`,
  // which has the same separator symbols Hindi did.
  assert.equal(v('en', '1,2345,'), false)
  // Leading zeros, unknown characters, more than MAX_FRACTION_DIGITS.
  assert.equal(v('en', '01'), false)
  assert.equal(v('en', '00'), false)
  assert.equal(v('en', '1a'), false)
  assert.equal(v('en', '1.2345678901'), false)
  // de groups with "." — "1.500." is on the way to 1.500.000, "1,5," is not on the way to anything.
  assert.equal(v('de', '1.500.'), true)
  assert.equal(v('de', '1,5,'), false)
  // fa/ar group with U+066C and ru with whitespace: unconditional group marks, so they can never
  // follow a "0" head or open the string, and runs of them collapse (so a repeat is NOT dead).
  assert.equal(v('fa', '۱٬'), true)
  assert.equal(v('fa', '۱٬٬'), true) // collapses to one mark: still on the way to "۱٬٬۰۰۰"
  assert.equal(v('fa', '۰٬'), false)
  assert.equal(v('fa', '٬۱'), false)
  assert.equal(v('fa', '۱٫٫'), false)
  assert.equal(v('ru', '1 '), true)
  assert.equal(v('ru', '1 0'), true)
  assert.equal(v('ru', '1 0 '), false) // a middle run of one digit is closed and wrong
  assert.equal(v('ru', '1 ,'), false)
  assert.equal(v('ru', '0 '), true) // "0 " itself parses as 0, so it is viable by definition
})

// Alphabet: one representative per class the tokeniser distinguishes (a zero, a non-zero digit, the
// four separators, whitespace, and the narrow no-break space); locales: one per (decimal, group) pair
// in the registry — en, de/tr/id/pt/es, fa/ar, ru/uk, fr.
const VIABLE_ALPHABET = ['0', '5', '.', ',', '٫', '،', ' ', '\u202f']
// One locale per separator shape. fr and U+202F are a tripwire, not new coverage: fr's Intl group
// separator is a NARROW no-break space, but JS `\s` already matches it and GROUP_ONLY (format.ts)
// folds it to U+00A0 before tokenising, so fr is behaviourally identical to ru here and the
// round trip is already covered by the group that loops the whole registry. These two lines fail
// loudly if GROUP_ONLY is ever narrowed to literal spaces. es shares de's shape, uk shares ru's.
const VIABLE_SHAPES = ['en', 'de', 'fa', 'ru', 'fr']

check('isViablePrefix — never blocks a prefix of a valid amount', () => {
  // Exhaustive to length 6: every string with a valid continuation must be viable. A predicate that
  // blocked one would make a reachable amount untypeable — strictly worse than the bug it fixes.
  const blocked = []
  for (const locale of VIABLE_SHAPES) {
    const walk = (s, depth) => {
      let reachesValid = parseNumberInput(locale, s) !== undefined
      if (depth < 6) for (const ch of VIABLE_ALPHABET) if (walk(s + ch, depth + 1)) reachesValid = true
      if (reachesValid && !isViablePrefix(locale, s)) blocked.push(`${locale} ${JSON.stringify(s)}`)
      return reachesValid
    }
    walk('', 0)
  }
  assert.deepEqual(blocked, [])
})

check('isViablePrefix — never allows a string with no completion', () => {
  // The converse, on the strings the exhaustive sweep blocks: appending up to 4 characters (the
  // longest completion any viable prefix needs — "1.234." reaches "1.234.567," in exactly 4) must
  // find nothing that parses.
  const completes = (locale, s, budget) => {
    if (parseNumberInput(locale, s) !== undefined) return true
    if (budget === 0) return false
    for (const ch of VIABLE_ALPHABET) if (completes(locale, s + ch, budget - 1)) return true
    return false
  }
  const wrong = []
  let tested = 0
  for (const locale of VIABLE_SHAPES) {
    const walk = (s, depth) => {
      if (!isViablePrefix(locale, s)) {
        tested++
        if (completes(locale, s, 4)) wrong.push(`${locale} ${JSON.stringify(s)}`)
        return // every extension of a dead string is dead too; no need to walk into it
      }
      if (depth < 3) for (const ch of VIABLE_ALPHABET) walk(s + ch, depth + 1)
    }
    walk('', 0)
  }
  assert.deepEqual(wrong, [])
  assert.ok(tested > 400, `only ${tested} blocked strings tested`)
})

check('formatAsciiNano', () => {
  assert.equal(formatAsciiNano(100_000_000n), '0.1')
  assert.equal(formatAsciiNano(1_234_567_000_000_000n), '1234567')
  assert.equal(formatAsciiNano(1_234_567_890_000n, 9), '1234.56789')
  // Exact by default: a Max amount with nine decimals is copied as it is, not rounded to two.
  assert.equal(formatAsciiNano(12_345_678_912n), '12.345678912')
  assert.equal(formatAsciiNano(12_445_678_912n), '12.445678912')
  assert.equal(formatAsciiNano(1n), '0.000000001')
  assert.equal(formatAsciiNano(0n), '0')
  // Above 2^53 nano (about 9 million GRAM) a float would round; the bigint path does not.
  assert.equal(formatAsciiNano(12_345_678_123_456_789n), '12345678.123456789')
  // A smaller limit rounds half up.
  assert.equal(formatAsciiNano(12_345_678_912n, 2), '12.35')
  assert.equal(formatAsciiNano(12_344_999_999n, 2), '12.34')
  assert.equal(formatAsciiNano(999_999_999n, 2), '1')
})

check('formatInput', () => {
  assert.equal(formatInput('en', '1234.5'), '1234.5')
  assert.equal(formatInput('fa', '1234.5'), '۱۲۳۴.۵')
  // Arabic-Indic digits via the registry's `intl: 'ar-u-nu-arab'` (plain `ar` formats with Latin digits in current ICU).
  assert.equal(formatInput('ar', '1234.5'), '١٢٣٤٫٥')
  assert.equal(formatInput('ru', '1234.5'), '1234,5')
  assert.equal(formatInput('de', '1234.5'), '1234,5')
  assert.equal(formatInput('fa', '12.'), '۱۲.')
  assert.equal(formatInput('fa', ''), '')
})

// specs/persian-number-separators.md: fa shows and reads "," for thousands and "." for decimals; what fa
// shows (grouped or not, from the page or the field) reads back as the same amount, Intl's «٬» «٫» still
// read as before, and ar keeps Intl's marks.
check('fa separators: display reads back', () => {
  for (const x of [0.5, 1, 12.345, 100.1, 1234, 1234.5, 1000000, 1234567.891]) {
    const shown = formatNumber('fa', x, { maximumFractionDigits: 3 })
    assert.equal(Number(parseNumberInput('fa', shown)), x, shown)
    const plain = formatNumber('fa', x, { useGrouping: false, maximumFractionDigits: 3 })
    assert.equal(Number(parseNumberInput('fa', plain)), x, plain)
    assert.equal(Number(parseNumberInput('fa', formatInput('fa', String(x)))), x)
  }
  assert.equal(formatInput('fa', '12.345'), '۱۲.۳۴۵')
  assert.equal(parseNumberInput('fa', '۱,۵۰۰.۵'), '1500.5')
  assert.equal(parseNumberInput('fa', '۱٬۵۰۰٫۵'), '1500.5')
  assert.equal(parseNumberInput('fa', '۱.۵'), '1.5')
  assert.equal(parseNumberInput('fa', '۱,۵'), '1.5')
  assert.equal(parseNumberInput('fa', '۱٫۵۰۰'), '1.500')
  assert.equal(formatNumber('ar', 1234.5), '١٬٢٣٤٫٥')
})

check('formatInput/parseNumberInput round trip', () => {
  const samples = [
    '0',
    '1',
    '12',
    '1234',
    '1234.5',
    '1234567.89',
    '0.5',
    '0.000000001',
    '12.',
    '1000',
    '1000000',
    '100.100',
  ]
  for (const l of locales) {
    for (const s of samples) {
      const shown = formatInput(l, s)
      assert.equal(parseNumberInput(l, shown), s, `${l}: ${s} -> ${shown}`)
      // what Max would write (the locale's grouped display) also parses
      const grouped = formatNumber(l, Number(s), { maximumFractionDigits: 9 })
      const parsed = parseNumberInput(l, grouped)
      assert.ok(parsed !== undefined && Number(parsed) === Number(s), `${l}: grouped ${grouped} -> ${parsed}`)
    }
  }
})

console.log(`i18n selftest: ${count} groups passed`)
