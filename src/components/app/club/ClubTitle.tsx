// The Club's title block (h1 and the current tab's line) for the stages before the Club chunk is
// ready, and ClubLoading, the one loading layout of ClubLoader's fallback and ClubPage's loading state.
// The strings come from the #club-title JSON that AppLayout inlines on Club pages (the English Club
// catalog ships only in the lazy chunk). The classes are Header's in ClubPage.tsx, and the row is
// Header's row, so the title does not move when Header arrives.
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
      {/* Holds the room of Header's pills (ClubPage.tsx). Skeleton's markup is inlined: ui.tsx pulls in more
          than this eager file should. */}
      <div className='ms-auto flex min-w-0 flex-wrap items-center justify-end gap-2.5'>
        <div
          className='bg-surface-deep h-10 w-48 rounded-full rounded-xl motion-safe:animate-pulse'
          aria-hidden='true'
        ></div>
      </div>
    </div>
  )
})

// Heights measured on the live page 2026-12-15; ShellClubTitle.astro carries the same markup. The card is
// the Overview card of a visitor without a wallet: 237px on a 390px phone, 97px at 1280px.
export const ClubLoading = observer(({ model }: { model: Model }) => (
  <div
    className={
      'font-body text-text mx-auto flex w-full max-w-[1232px] min-w-0 flex-col px-4 pt-2 pb-28 sm:px-6 lg:pb-12 ' +
      (model.isTelegram ? 'gap-3.5' : 'gap-6')
    }
  >
    {model.isTelegram ? (
      <>
        <div className='bg-surface h-11 w-full max-w-md rounded-full motion-safe:animate-pulse'></div>
        <div className='flex flex-col gap-4' aria-busy='true'>
          <div className='bg-surface rounded-card h-24 motion-safe:animate-pulse'></div>
        </div>
      </>
    ) : (
      <>
        <ClubTitle model={model} />
        {/* Phones: the 50px segmented switch. From md: the underline tabs' bottom rule, 44px. */}
        <div
          className='bg-surface border-border h-[3.125rem] rounded-full max-md:motion-safe:animate-pulse md:h-11 md:rounded-none md:border-b md:bg-transparent'
          aria-hidden='true'
        ></div>
        <div aria-busy='true'>
          <div className='bg-surface rounded-card h-60 motion-safe:animate-pulse md:h-24'></div>
        </div>
      </>
    )}
  </div>
))

export default ClubTitle
