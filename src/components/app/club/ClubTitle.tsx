// The Club's title block (h1 and the current tab's line) for the stages before the Club chunk is
// ready: ClubFallback and ClubPage's loading skeleton. The strings come from the #club-title JSON that
// AppLayout inlines on Club pages (the English Club catalog ships only in the lazy chunk). The classes are
// Header's in ClubPage.tsx, and the row is Header's row, so the title does not move when Header arrives.
import { observer } from 'mobx-react-lite'
import type { Model } from '../Model'

type Titles = Record<string, string>

const readTitles = (): Titles | undefined => {
  try {
    return JSON.parse(document.getElementById('club-title')?.textContent ?? '') as Titles
  } catch {
    return undefined
  }
}

const ClubTitle = observer(({ model }: { model: Model }) => {
  const titles = readTitles()
  if (titles?.title === undefined || model.isTelegram) {
    return null
  }
  return (
    <div className='flex min-w-0 flex-wrap items-end justify-between gap-x-6 gap-y-4'>
      <div className='flex min-w-0 flex-col gap-1.5'>
        <h1 className='font-display text-display leading-[1.1] font-extrabold'>{titles.title}</h1>
        <p className='text-text-muted text-lead leading-normal'>{titles[model.clubTab] ?? titles.overview}</p>
      </div>
    </div>
  )
})

export default ClubTitle
