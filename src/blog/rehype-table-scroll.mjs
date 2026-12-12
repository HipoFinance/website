// Rehype plugin: wraps every table in a blog post in a focusable, named scroll region, so a keyboard
// user can scroll a table that is wider than the column (axe `scrollable-region-focusable`,
// specs/accessibility-round-4.md). The region is named after the nearest heading above the table. Runs
// after rehype-heading-anchors.mjs, whose anchor link it leaves out of that name. Blog posts only, like the other
// blog plugins.
const BLOG_FILE = /\/src\/content\/blog\//
const HEADING = /^h[2-6]$/

// The heading's text, without the "Link to this section" anchor rehype-heading-anchors.mjs appends.
function text(node) {
  if (node.type === 'text') return node.value
  if (node.type !== 'element' || node.properties?.className?.includes?.('heading-anchor')) return ''
  return (node.children ?? []).map(text).join('')
}

function wrap(parent, state) {
  if (!Array.isArray(parent.children)) return
  parent.children = parent.children.map((node) => {
    if (node.type !== 'element') return node
    if (HEADING.test(node.tagName)) state.heading = text(node).trim() || undefined
    if (node.tagName === 'table') {
      const properties = { className: ['table-scroll'], tabIndex: 0, role: 'region' }
      if (state.heading) properties.ariaLabel = state.heading
      return { type: 'element', tagName: 'div', properties, children: [node] }
    }
    wrap(node, state)
    return node
  })
}

export default function rehypeTableScroll() {
  return (tree, file) => {
    if (!BLOG_FILE.test(file.path ?? file.history?.[0] ?? '')) return
    wrap(tree, { heading: undefined })
  }
}
