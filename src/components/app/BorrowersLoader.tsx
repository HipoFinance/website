import { lazy, Suspense } from 'react'
import type { Model } from './Model'
import { BorrowersLoading } from './borrowers/BorrowersLoading.tsx'

interface Props {
  model: Model
}

// /borrowing/ is one lazy chunk, like the Club: its UI and its English catalog are fetched only when the
// page renders, so every other page's island stays as it was. The fallback shows the same hero and skeleton
// as the static shell and the page's own loading state; the hero text comes from #borrowers-hero because
// the catalog is in the chunk.
const BorrowersPage = lazy(() => import('./borrowers/BorrowersPage.tsx'))

const BorrowersLoader = ({ model }: Props) => (
  <Suspense fallback={<BorrowersLoading model={model} />}>
    <BorrowersPage model={model} />
  </Suspense>
)

export default BorrowersLoader
