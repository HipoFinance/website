// The Borrowing page's loading layout, in eager code (it must not import the lazy chunk): the Suspense
// fallback of BorrowersLoader uses it, and BorrowersPage reuses SourceMetaPlaceholder in its hero (its own
// Skeleton is a copy of BorrowersSkeleton with a translated label). The hero and footer strings come from
// the #borrowers-hero JSON that AppLayout inlines (the catalog is in the chunk). Classes are copied from
// BorrowersPage and ShellBorrowers.astro and must stay copied.
import { observer } from 'mobx-react-lite'
import type { Model } from '../Model'

type Hero = Record<string, string>

const readHero = (): Hero | undefined => {
  try {
    return JSON.parse(document.getElementById('borrowers-hero')?.textContent ?? '') as Hero
  } catch {
    return undefined
  }
}

// Holds the height of the hero's "Last read ... · Block ..." line until the first read.
export const SourceMetaPlaceholder = () => (
  <p className='text-text-muted text-label num' aria-hidden='true'>
    <span className='bg-surface-raised inline-block w-40 max-w-full rounded-sm align-middle motion-safe:animate-pulse'>
      {'\u00a0'}
    </span>
  </p>
)

// No role or label here: the catalog that translates them is not loaded yet.
export const BorrowersSkeleton = () => (
  <div className='flex flex-col gap-6' aria-busy='true'>
    <div className='grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4'>
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className='bg-surface rounded-card h-36 motion-safe:animate-pulse'></div>
      ))}
    </div>
    <div className='bg-surface rounded-card h-72 motion-safe:animate-pulse'></div>
  </div>
)

export const BorrowersLoading = observer(({ model }: { model: Model }) => {
  const hero = readHero()
  return (
    <div className='font-body text-text mx-auto flex w-full max-w-[1232px] min-w-0 flex-col gap-6 px-4 pt-6 pb-8 sm:px-6'>
      {!model.isTelegram && hero?.title !== undefined && (
        <div className='flex flex-col gap-4 pb-3 md:flex-row md:items-end md:justify-between'>
          <div className='min-w-0'>
            <div className='text-caption text-accent pb-2 font-semibold tracking-wide uppercase'>{hero.eyebrow}</div>
            <h1 className='font-display sm:text-display font-heading mb-1.5 text-3xl'>{hero.title}</h1>
            <p className='text-text-muted max-w-2xl text-base'>{hero.subtitle}</p>
          </div>
          <aside className='border-border bg-surface rounded-control flex min-w-0 flex-col gap-1 border px-4 py-3 md:shrink-0'>
            <div className='text-text text-small flex flex-row items-center gap-2 font-semibold'>
              <span className='bg-tone-success-fg size-2 rounded-full' aria-hidden='true'></span>
              {hero.source}
            </div>
            <SourceMetaPlaceholder />
          </aside>
        </div>
      )}
      <BorrowersSkeleton />
      {hero?.footer !== undefined && <p className='text-text-faint text-label'>{hero.footer}</p>}
    </div>
  )
})
