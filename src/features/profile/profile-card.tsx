import { Icon, type IconName } from '../../components/icon'
import { site } from '../../config/site'
import { ageOn, todayInIndia } from '../../lib/dates'
import type { MyProfile } from './api'
import { showBudget } from './options'
import { useAreas, usePhoto } from './queries'

/** The card other people will swipe on. Answers that are still missing show as empty bars. */
export function ProfileCard({ data }: { data: MyProfile }) {
  const { profile, details, preferences } = data
  const photo = usePhoto(profile?.photo_path)
  const areas = useAreas().data ?? []
  const firstArea = areas.find((area) => area.id === preferences?.area_ids[0])?.name
  const work = profile?.occupation === 'student' ? 'Student' : profile?.job_title

  const blank = (width: string) => (
    <span className={`inline-block h-[.8em] rounded-full bg-[#f3e4dc] align-middle ${width}`} />
  )
  const chip = (icon: IconName, text: string | undefined) => (
    <span className="inline-flex min-h-8 items-center gap-1.5 rounded-[11px] bg-[#f7efec] px-2.5">
      <Icon name={icon} className="size-4" />
      {text ?? blank('w-16')}
    </span>
  )

  return (
    <article className="flex w-[min(320px,100%)] rotate-[3deg] flex-col rounded-[30px] bg-white p-2 shadow-[0_26px_44px_-22px_rgba(120,60,30,.45),0_4px_14px_-6px_rgba(120,60,30,.16)]">
      <div className="relative grid aspect-[4/4.4] place-items-center overflow-hidden rounded-[23px_23px_4px_4px] bg-[linear-gradient(150deg,#fdcfae,#fb9a63)] text-[110px] font-extrabold text-white">
        {photo ? (
          <img src={photo} alt="" className="absolute inset-0 size-full object-cover object-[50%_25%]" />
        ) : profile ? (
          <span aria-hidden="true">{[...profile.first_name][0]?.toUpperCase()}</span>
        ) : (
          <Icon name="user" className="size-28" />
        )}
      </div>
      <div className="grid gap-2 px-3 pt-3 pb-3 text-left">
        <h2 className="text-[25px] break-words">
          {profile && details
            ? `${profile.first_name}, ${ageOn(todayInIndia(), details.date_of_birth)}`
            : blank('w-36')}
        </h2>
        <p className="text-[14.5px] font-semibold text-[#33303a]">
          {work ?? blank('w-24')} | {site.launchCity}
        </p>
        <p className="flex flex-wrap gap-2 text-sm font-semibold">
          {chip('wallet', preferences ? showBudget(preferences.budget_min, preferences.budget_max) : undefined)}
          {chip('pin', firstArea)}
        </p>
        {profile?.bio && <p className="line-clamp-3 text-[14.5px] leading-snug break-words">{profile.bio}</p>}
      </div>
    </article>
  )
}
