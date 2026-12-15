import { lazy, Suspense } from 'react'
import { observer } from 'mobx-react-lite'
import { Model } from './Model'
import { ClubLoading } from './club/ClubTitle.tsx'

interface Props {
  model: Model
}

// The Club is one lazy chunk (specs/club-website.md §1): its UI, its socket client and its payment
// code are fetched only when a Club page renders, so every other page's island stays as it was.
const ClubPage = lazy(() => import('./club/ClubPage.tsx'))

// While the chunk loads, the fallback is the same layout the Club shows in its own loading state.
const ClubLoader = observer(({ model }: Props) => (
  <Suspense fallback={<ClubLoading model={model} />}>
    <ClubPage model={model} />
  </Suspense>
))

export default ClubLoader
