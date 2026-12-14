import { lazy, Suspense } from 'react'
import type { Model } from './Model'

interface Props {
  model: Model
}

// /borrowers/ is one lazy chunk, like the Club: its UI and its English catalog are fetched only when the
// page renders, so every other page's island stays as it was. The fallback holds the page's height with
// the placeholders the page's own skeleton uses, and carries no text (the catalog is in the chunk).
const BorrowersPage = lazy(() => import('./borrowers/BorrowersPage.tsx'))

const BorrowersLoader = ({ model }: Props) => (
  <Suspense
    fallback={
      <div className='mx-auto flex w-full max-w-[1232px] flex-col gap-4 px-4 pt-6 pb-28 sm:px-6' aria-busy='true'>
        <div className='bg-surface rounded-card h-20 motion-safe:animate-pulse'></div>
        <div className='grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4'>
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className='bg-surface rounded-card h-28 motion-safe:animate-pulse'></div>
          ))}
        </div>
        <div className='bg-surface rounded-card h-56 motion-safe:animate-pulse'></div>
      </div>
    }
  >
    <BorrowersPage model={model} />
  </Suspense>
)

export default BorrowersLoader
