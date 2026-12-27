import { Link, Navigate } from 'react-router'
import { buttonStyles } from '../../components/button-styles'
import { Failed } from '../../components/failed'
import { Icon } from '../../components/icon'
import { LoadFailed } from '../../components/load-failed'
import { Loading } from '../../components/loading'
import { PageHeader } from '../../components/page-header'
import { showDate, todayInIndia } from '../../lib/dates'
import { Avatar } from '../profile/person-photo'
import { reasons, type Reason, type Report } from './api'
import { useDecide, useIsAdmin, useReports } from './queries'

/** For the people who read reports. The database refuses everyone else. */
export default function ReportsPage() {
  const admin = useIsAdmin()
  if (admin.data) return <Reports />
  if (admin.isError) return <LoadFailed onRetry={() => void admin.refetch()} />
  return admin.data === false ? <Navigate to="/settings" replace /> : <Loading />
}

function Reports() {
  const reports = useReports()
  if (!reports.data) return reports.isError ? <LoadFailed onRetry={() => void reports.refetch()} /> : <Loading />
  const waiting = reports.data.filter((report) => !report.outcome)
  const closed = reports.data.filter((report) => report.outcome)
  return (
    <div className="min-h-dvh bg-[linear-gradient(140deg,#fff9f8,#fff3ee_45%,#fee6d9)]">
      <PageHeader>
        <Link to="/settings" className="flex items-center gap-2 rounded-xl px-3.5 py-2.5 font-bold">
          <Icon name="left" />
          Settings
        </Link>
      </PageHeader>
      <main className="mx-auto grid max-w-[760px] grid-cols-[minmax(0,1fr)] gap-4 px-4 pb-20 sm:px-5">
        <h1 className="text-[clamp(30px,5vw,44px)]">Reports</h1>
        <p className="text-soft mb-2">
          A report is one person’s side. Read the messages before you pause anyone. Neither person is told what you
          decide, but a paused person sees that their account is paused.
        </p>
        <h2 className="text-2xl">Waiting ({waiting.length})</h2>
        {waiting.length ? (
          waiting.map((report) => <ReportCard key={report.id} report={report} />)
        ) : (
          <p>Nothing to read.</p>
        )}
        {closed.length > 0 && <h2 className="mt-6 text-2xl">Closed</h2>}
        {closed.map((report) => (
          <ReportCard key={report.id} report={report} />
        ))}
      </main>
    </div>
  )
}

function ReportCard({ report }: { report: Report }) {
  const decide = useDecide()
  const { evidence, reported_id: personId, reported_name: name } = report
  const small = 'min-h-12 px-5 text-[17px]'
  return (
    <article aria-label={`Report about ${name}`} className="grid gap-4 rounded-[28px] bg-white p-6">
      <header className="flex items-center gap-4">
        {personId && (
          <Avatar
            person={{ id: personId, first_name: name, photo_path: report.photo_path, is_demo: report.is_demo }}
            className="size-14 text-center text-2xl"
          />
        )}
        <div className="min-w-0">
          <h3 className="text-xl break-words">{name}</h3>
          <p className="text-soft text-[15px]">
            {reasons[report.reason as Reason]}, {showDate(todayInIndia(new Date(report.created_at)))}
            {!personId && '. This account was deleted.'}
            {report.reports_about > 1 && `. Reported by ${report.reports_about} people.`}
          </p>
        </div>
      </header>
      {report.details && <p className="break-words whitespace-pre-line">{report.details}</p>}
      {evidence.bio && (
        <p className="text-[15px] break-words">
          <b>Their words about themselves:</b> {evidence.bio}
        </p>
      )}
      {evidence.note && (
        <p className="text-[15px] break-words">
          <b>Note with their super key:</b> {evidence.note}
        </p>
      )}
      {evidence.rooms?.map((room, index) => (
        <p key={index} className="text-[15px] break-words whitespace-pre-line">
          <b>Their room:</b> {room.title}, ₹{room.rent.toLocaleString('en-IN')} a month
          {room.deposit !== null && `, deposit ₹${room.deposit.toLocaleString('en-IN')}`}
          {room.description && `\n${room.description}`}
        </p>
      ))}
      {evidence.room_notes?.map((note, index) => (
        <p key={index} className="text-[15px] break-words">
          <b>Asked about the reporter’s room:</b> {note}
        </p>
      ))}
      {evidence.messages.length > 0 && (
        <details>
          <summary className="cursor-pointer font-bold">Last messages ({evidence.messages.length})</summary>
          <ol className="mt-3 grid gap-2 text-[15px]">
            {evidence.messages.map((message, index) => (
              <li key={index} className="break-words whitespace-pre-line">
                <b>{message.by_reporter ? 'Reporter' : name}:</b> {message.body}
              </li>
            ))}
          </ol>
        </details>
      )}
      <Failed when={decide.isError} />
      {!report.outcome ? (
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            disabled={decide.isPending}
            onClick={() => decide.mutate({ reportId: report.id, outcome: 'no_action' })}
            className={buttonStyles({ tone: 'plain', className: small })}
          >
            No action
          </button>
          {personId && (
            <button
              type="button"
              disabled={decide.isPending}
              onClick={() => decide.mutate({ reportId: report.id, outcome: 'paused' })}
              className={buttonStyles({ className: `${small} !text-[19px]` })}
            >
              Pause {name}’s account
            </button>
          )}
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-3">
          <p className="font-semibold">
            {report.outcome === 'no_action' ? 'No action' : report.is_paused ? 'Paused' : 'Was paused, now lifted'}
          </p>
          {report.is_paused && personId && (
            <button
              type="button"
              disabled={decide.isPending}
              onClick={() => decide.mutate({ lift: personId })}
              className="min-h-11 cursor-pointer rounded-xl px-3 font-bold underline"
            >
              Lift the pause
            </button>
          )}
        </div>
      )}
    </article>
  )
}
