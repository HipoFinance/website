// A YouTube embed that loads only when tapped. Until then the page shows the video's still image as a
// link to the video on YouTube (which is what a reader without JavaScript gets), and
// src/scripts/youtube-facade.ts swaps the link for the real iframe on a tap. An iframe costs 0.5 to
// 1.2 MB of YouTube's player on load, even below the screen; the still image is 6 to 10 KB (480 px), or
// 25 to 55 KB on a wide or sharp screen (1280 px). Not every video has the 1280 px still; where it is
// missing YouTube answers with a 120 px grey one, and the script falls back to the 480 px image.
//
// Used by src/components/Hpo.astro, src/components/starlight/Hero.astro (the docs home's video, which
// comes from frontmatter) and src/lib/rehype-youtube-facade.mjs (iframes in Markdown). The styles are
// `.yt-facade` in src/styles/tokens.css, which both the site and the docs load. Plain JavaScript, so
// astro.config.mjs can import the rehype step.

// youtube.com, www.youtube.com and www.youtube-nocookie.com embed URLs; the id is 11 characters.
const EMBED = /^https:\/\/(?:www\.)?youtube(?:-nocookie)?\.com\/embed\/([A-Za-z0-9_-]{11})(?:[?#].*)?$/

const escapeHtml = (value) =>
  String(value).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

/** The video id of a YouTube embed URL, or undefined for any other URL. */
export function youtubeId(src) {
  const id = EMBED.exec(src)?.[1]
  // A playlist embed (`embed/videoseries?list=…`) has no one video, so no still image: not handled.
  return id === 'videoseries' ? undefined : id
}

/**
 * The facade's HTML for an embed URL. `className` is the class list the iframe had: the facade wears it,
 * so it takes the iframe's place in the layout, and the script hands it on to the iframe. Throws for a
 * URL that is not a YouTube embed, so a changed embed fails the build instead of shipping a dead link.
 */
export function youtubeFacadeHtml({ src, title, className = '' }) {
  const id = youtubeId(src)
  if (id === undefined) {
    throw new Error(`youtube-facade: not a YouTube embed URL: ${src}`)
  }
  const label = escapeHtml(title ?? '')
  return (
    `<a class="yt-facade ${escapeHtml(className)}" href="https://www.youtube.com/watch?v=${id}"` +
    ` data-yt-src="${escapeHtml(src)}" data-yt-title="${label}" aria-label="${label}"` +
    ` target="_blank" rel="noopener">` +
    `<img src="https://i.ytimg.com/vi/${id}/hqdefault.jpg"` +
    ` srcset="https://i.ytimg.com/vi/${id}/hqdefault.jpg 480w, https://i.ytimg.com/vi/${id}/maxresdefault.jpg 1280w"` +
    ` sizes="(min-width: 1024px) 50vw, 100vw" alt="" width="480" height="360"` +
    ` loading="lazy" decoding="async">` +
    `<span class="yt-facade-play" aria-hidden="true">` +
    `<svg viewBox="0 0 24 24" width="28" height="28"><path d="M8 5.5v13l11-6.5z" fill="currentColor"/></svg>` +
    `</span></a>`
  )
}

// One iframe tag with a YouTube embed `src` (attributes in any order, either quote style).
const IFRAME = /<iframe\b[^>]*>\s*<\/iframe>/gi
const attr = (tag, name) => new RegExp(`\\s${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`, 'i').exec(tag)
const attrValue = (tag, name) => {
  const m = attr(tag, name)
  return m ? (m[1] ?? m[2]) : undefined
}
// Decodes the named entities HTML attributes commonly carry and every numeric one, so a title such as
// `it&#x27;s` is not escaped a second time.
const NAMED = { quot: '"', apos: "'", lt: '<', gt: '>', amp: '&', nbsp: '\u00a0' }
const codePoint = (n) => (n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : '\ufffd')
const unescapeHtml = (value) =>
  value.replace(/&(?:#x([0-9a-f]+)|#(\d+)|([a-z]+));/gi, (whole, hex, dec, name) =>
    hex !== undefined
      ? codePoint(parseInt(hex, 16))
      : dec !== undefined
        ? codePoint(Number(dec))
        : Object.hasOwn(NAMED, name.toLowerCase())
          ? NAMED[name.toLowerCase()]
          : whole,
  )

/**
 * `html` with each YouTube iframe replaced by its facade; any other markup, other iframes included, is
 * left as it is. For HTML that arrives as a string: the docs home's frontmatter and raw HTML in Markdown.
 */
export function replaceYoutubeIframes(html) {
  return html.replace(IFRAME, (tag) => {
    const src = attrValue(tag, 'src')
    if (src === undefined || youtubeId(unescapeHtml(src)) === undefined) {
      return tag
    }
    const title = attrValue(tag, 'title')
    return youtubeFacadeHtml({
      src: unescapeHtml(src),
      title: title === undefined ? '' : unescapeHtml(title),
      className: unescapeHtml(attrValue(tag, 'class') ?? ''),
    })
  })
}
