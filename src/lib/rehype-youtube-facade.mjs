// Rehype step that turns each YouTube iframe in Markdown (the docs' embeds) into the click-to-load
// facade of src/lib/youtube-facade.mjs. Registered in astro.config.mjs `markdown.rehypePlugins`. An
// iframe can reach this step as an element or, when the pipeline keeps raw HTML as text, as a `raw`
// node; both are handled. Any other iframe is left alone. No dependencies: the tree is walked by hand.
import { replaceYoutubeIframes, youtubeFacadeHtml, youtubeId } from './youtube-facade.mjs'

// An iframe's opening tag, quote-aware (a `>` inside a quoted attribute does not end it).
const IFRAME_TAG = /<iframe\b(?:[^>"']|"[^"]*"|'[^']*')*>?/gi
const YOUTUBE_EMBED = /youtube(?:-nocookie)?\.com\/embed\//i

const classList = (value) => (Array.isArray(value) ? value.join(' ') : typeof value === 'string' ? value : '')

function visit(node, file) {
  if (!Array.isArray(node.children)) {
    return
  }
  node.children = node.children.map((child) => {
    if (child.type === 'raw' && /<iframe\b/i.test(child.value)) {
      const value = replaceYoutubeIframes(child.value)
      // A YouTube iframe the replacer could not parse (inline in a paragraph, unquoted, self-closing)
      // would ship the full player again: fail the build instead.
      if ((value.match(IFRAME_TAG) ?? []).some((tag) => YOUTUBE_EMBED.test(tag))) {
        throw new Error(
          `rehype-youtube-facade: ${file.path}: a YouTube iframe it cannot turn into a facade; write it as its own block, with quoted attributes and a closing tag`,
        )
      }
      return { type: 'raw', value }
    }
    if (child.type === 'element' && child.tagName === 'iframe') {
      const src = String(child.properties?.src ?? '')
      if (youtubeId(src) !== undefined) {
        const title = child.properties?.title
        return {
          type: 'raw',
          value: youtubeFacadeHtml({
            src,
            title: title === undefined ? '' : String(title),
            className: classList(child.properties?.className),
          }),
        }
      }
      return child
    }
    visit(child, file)
    return child
  })
}

export default function rehypeYoutubeFacade() {
  return (tree, file) => visit(tree, file)
}
