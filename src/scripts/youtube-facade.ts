// Swaps a YouTube facade (src/lib/youtube-facade.mjs) for the real player when it is tapped. One click
// listener on the document, so it works for facades that arrive later in a ClientRouter swap and runs
// once per tab however many pages import it. A modified click (new tab, new window) is left to the
// browser, which follows the link to YouTube.
document.addEventListener('click', (event) => {
  if (
    event.defaultPrevented ||
    event.button !== 0 ||
    event.metaKey ||
    event.ctrlKey ||
    event.shiftKey ||
    event.altKey
  ) {
    return
  }
  const facade = (event.target as Element | null)?.closest?.<HTMLAnchorElement>('a.yt-facade[data-yt-src]')
  if (!facade) {
    return
  }
  event.preventDefault()
  const url = new URL(facade.dataset.ytSrc!)
  url.searchParams.set('autoplay', '1')
  const iframe = document.createElement('iframe')
  iframe.src = url.href
  iframe.title = facade.dataset.ytTitle ?? ''
  iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share'
  iframe.allowFullscreen = true
  iframe.className = [...facade.classList].filter((c) => c !== 'yt-facade').join(' ')
  facade.replaceWith(iframe)
  iframe.focus()
})

// A video with no 1280 px still gets YouTube's 120 px grey placeholder from the srcset: fall back to the
// 480 px still, which every video has. `load` does not bubble, so the listener captures.
function fallBack(img: HTMLImageElement) {
  if (img.naturalWidth > 0 && img.naturalWidth <= 120 && img.hasAttribute('srcset')) {
    img.removeAttribute('srcset')
  }
}
document.addEventListener(
  'load',
  (event) => {
    const img = event.target
    if (img instanceof HTMLImageElement && img.parentElement?.classList.contains('yt-facade')) {
      fallBack(img)
    }
  },
  true,
)
// Stills that loaded before this module ran.
const checkLoaded = () =>
  document.querySelectorAll<HTMLImageElement>('.yt-facade img').forEach((img) => img.complete && fallBack(img))
checkLoaded()
document.addEventListener('astro:page-load', checkLoaded)
