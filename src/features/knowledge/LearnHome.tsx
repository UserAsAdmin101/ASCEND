import { Link } from 'react-router'
import { useLiveQuery } from 'dexie-react-hooks'
import { buttonClass } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { SORTED_SUBJECTS } from '../../content'
import { db } from '../../database/db'
import { repos } from '../../database/repositories'
import { useSetting } from '../../hooks/useSetting'
import { todayIn } from '../../lib/dates'
import { resolveDueCards } from '../../services/learning'

export function LearnHome() {
  const [tz] = useSetting('timezone', 'Asia/Kolkata')
  const today = todayIn(tz)
  const data = useLiveQuery(async () => {
    const due = await resolveDueCards(db, today)
    const progress = await Promise.all(SORTED_SUBJECTS.map((subject) => repos.lessonProgress.forSubject(subject.id)))
    return { due, progress }
  }, [today])
  const dueCount = data?.due.length ?? 0

  return (
    <div className="border-t border-line pt-5">
      {dueCount > 0 ? (
        <Card className="mb-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="font-medium">Reviews due: {dueCount}</p>
              <p className="mt-1 text-sm text-muted">Answer the checks from lessons you finished.</p>
            </div>
            <Link to="/knowledge/learn/review" className={buttonClass('primary')}>
              Start review
            </Link>
          </div>
        </Card>
      ) : null}

      <Card className="mb-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-medium">Pitch Coach</h2>
            <p className="mt-1 text-sm text-muted">
              Find your Sa with a short hum, check Sa and Pa, then practice one swara at a time.
            </p>
          </div>
          <Link to="/knowledge/learn/pitch" className={buttonClass()}>
            Open Pitch Coach
          </Link>
        </div>
      </Card>

      <Card className="mb-5">
        <h2 className="font-medium">Music practice</h2>
        <p className="my-2 text-sm text-muted">
          Play an example, tune your drone to Sa or follow a 5, 10 or 15 minute session.
        </p>
        <Link className={buttonClass()} to="/knowledge/learn/music">
          Open music practice
        </Link>
      </Card>
      <h2 className="label mb-3">Subjects</h2>
      <ul className="space-y-2">
        {SORTED_SUBJECTS.map((subject, i) => {
          const rows = data?.progress[i] ?? []
          const done = rows.filter((row) => row.status === 'done').length
          const dueHere = data?.due.filter((item) => item.subjectId === subject.id).length ?? 0
          return (
            <li key={subject.id}>
              <Link
                to={`/knowledge/learn/${subject.id}`}
                className="lift flex items-start gap-3 border border-line bg-surface p-4 transition-colors hover:border-fg"
              >
                <span className="min-w-0 flex-1">
                  <span className="block font-medium">{subject.title}</span>
                  <span className="mt-1 block text-sm text-muted">{subject.summary}</span>
                  <span className="mt-2 flex flex-wrap items-center gap-1.5">
                    <span className="tag tag-mute">
                      {done} of {subject.lessons} lessons done
                    </span>
                    {dueHere > 0 ? <span className="tag tag-signal">{dueHere} due</span> : null}
                  </span>
                </span>
              </Link>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
