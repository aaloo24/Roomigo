import { Icon } from '../../components/icon'
import { site } from '../../config/site'
import { ageOn, todayInIndia } from '../../lib/dates'
import type { MyProfile } from './api'
import { CardFace } from './card-face'
import { useVerification } from '../settings/queries'
import { showBudget } from './options'
import { useAreas, usePhoto } from './queries'
import { VerifiedMark } from './verified'

/** The card other people swipe on. Answers that are still missing show as empty bars. */
export function ProfileCard({ data }: { data: MyProfile }) {
  const { profile, details, preferences } = data
  const photo = usePhoto(profile?.photo_path)
  const verification = useVerification().data
  const areas = useAreas().data ?? []
  const firstArea = areas.find((area) => area.id === preferences?.area_ids[0])?.name
  const work = profile?.occupation === 'student' ? 'Student' : profile?.job_title

  const blank = (width: string) => (
    <span className={`inline-block h-[.8em] rounded-full bg-[#f3e4dc] align-middle ${width}`} />
  )

  return (
    <CardFace
      className="w-[min(320px,100%)] rotate-[3deg]"
      photoClassName="aspect-[4/4.4]"
      photo={
        photo ? (
          <img src={photo} alt="" className="absolute inset-0 size-full object-cover object-[50%_25%]" />
        ) : profile ? (
          <span aria-hidden="true">{[...profile.first_name][0]?.toUpperCase()}</span>
        ) : (
          <Icon name="user" className="size-28" />
        )
      }
      title={
        profile && details ? (
          <>
            {profile.first_name}, {ageOn(todayInIndia(), details.date_of_birth)}{' '}
            <VerifiedMark kind={verification?.kind ?? null} />
          </>
        ) : (
          blank('w-36')
        )
      }
      work={
        <>
          {work ?? blank('w-24')} | {site.launchCity}
        </>
      }
      chips={[
        ['wallet', preferences ? showBudget(preferences.budget_min, preferences.budget_max) : blank('w-16')],
        ['pin', firstArea ?? blank('w-16')],
      ]}
      bio={profile?.bio}
    />
  )
}
