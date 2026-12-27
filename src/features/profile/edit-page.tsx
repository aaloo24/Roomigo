import { Link, Navigate, useNavigate, useParams } from 'react-router'
import { track } from '../../analytics/analytics'
import { Icon } from '../../components/icon'
import { LoadFailed } from '../../components/load-failed'
import { Loading } from '../../components/loading'
import { PageHeader } from '../../components/page-header'
import { sections } from './options'
import { useMyProfile } from './queries'
import { Section } from './section'

export default function EditPage() {
  const { section: id } = useParams()
  const navigate = useNavigate()
  const { data, isError, refetch } = useMyProfile()
  const section = sections.find((candidate) => candidate.id === id)

  if (!section) return <Navigate to="/profile" replace />
  if (!data) return isError ? <LoadFailed onRetry={() => void refetch()} /> : <Loading />
  if (!data.profile?.completed_at) return <Navigate to="/welcome" replace />

  return (
    <div className="min-h-dvh bg-[linear-gradient(140deg,#fff9f8,#fff3ee_45%,#fee6d9)]">
      <PageHeader>
        <Link to="/profile" className="flex items-center gap-2 rounded-xl px-3.5 py-2.5 font-bold">
          <Icon name="left" />
          My profile
        </Link>
      </PageHeader>
      <main className="mx-auto max-w-[720px] px-4 pb-16 sm:px-5">
        <div className="grid gap-7 rounded-[34px] bg-white p-6 shadow-[0_26px_44px_-26px_rgba(120,60,30,.4)] sm:p-9">
          <h1 className="text-[clamp(28px,4.4vw,40px)]">{section.short}</h1>
          <Section
            id={section.id}
            data={data}
            submitLabel="Save"
            onDone={() => {
              track('profile_updated', { section: section.id })
              void navigate('/profile')
            }}
          />
        </div>
      </main>
    </div>
  )
}
