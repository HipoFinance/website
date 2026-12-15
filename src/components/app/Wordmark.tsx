// The word "Hipo" beside the mascot in the app header (see ../wordmark.ts). Same markup as
// Wordmark.astro, which the static shell's header uses, so the two stay identical.
import { WORDMARK_HEIGHT, WORDMARK_PATH, WORDMARK_WIDTH } from '../wordmark'

export function Wordmark({ className }: { className?: string }) {
  return (
    <svg
      className={className ? `block ${className}` : 'block'}
      viewBox={`0 0 ${WORDMARK_WIDTH} ${WORDMARK_HEIGHT}`}
      width={WORDMARK_WIDTH}
      height={WORDMARK_HEIGHT}
      fill='currentColor'
      role='img'
      aria-label='Hipo'
    >
      <path d={WORDMARK_PATH} />
    </svg>
  )
}
