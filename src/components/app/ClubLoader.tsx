import { lazy, Suspense } from 'react'
import { observer } from 'mobx-react-lite'
import { Model } from './Model'
import ClubTitle from './club/ClubTitle.tsx'

interface Props {
  model: Model
}

// The Club is one lazy chunk (specs/club-website.md §1): its UI, its socket client and its payment
// code are fetched only when a Club page renders, so every other page's island stays as it was.
const ClubPage = lazy(() => import('./club/ClubPage.tsx'))

// Holds the page's height while the chunk loads, like the Club's own skeleton cards.
const ClubFallback = observer(({ model }: Props) => (
  <div className='mx-auto flex w-full max-w-[1232px] flex-col gap-4 px-4 pt-2 pb-28 sm:px-6' aria-busy='true'>
    {model.isTelegram ? (
      <div className='bg-surface h-11 w-full max-w-md rounded-full motion-safe:animate-pulse'></div>
    ) : (
      <ClubTitle model={model} />
    )}
    <div className='bg-surface rounded-card h-24 motion-safe:animate-pulse'></div>
    <div className='grid gap-4 md:grid-cols-2'>
      <div className='bg-surface rounded-card h-56 motion-safe:animate-pulse'></div>
      <div className='bg-surface rounded-card h-56 motion-safe:animate-pulse'></div>
    </div>
  </div>
))

const ClubLoader = observer(({ model }: Props) => (
  <Suspense fallback={<ClubFallback model={model} />}>
    <ClubPage model={model} />
  </Suspense>
))

export default ClubLoader
