import { Link, useParams } from 'react-router'
import { useLiveQuery } from 'dexie-react-hooks'
import { buttonClass } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { EmptyState } from '../../components/ui/EmptyState'
import { lessonSlugOf } from '../../content'
import { repos } from '../../database/repositories'
import { useSubject } from '../../hooks/useSubject'
import { PracticeCheck } from './PracticeCheck'
import { courseKey } from '../../services/coursePractice'
import { CoursePracticeControl } from './CoursePracticeControl'

export function SubjectPage() {
  const { subjectId = '' } = useParams()
  const subject = useSubject(subjectId)
  const progress = useLiveQuery(() => repos.lessonProgress.forSubject(subjectId), [subjectId])
  const statusById = new Map((progress ?? []).map((row) => [row.id, row.status]))

  if (subject === undefined)
    return (
      <p className="label" role="status">
        Loading…
      </p>
    )
  if (subject === null)
    return (
      <Card>
        <EmptyState
          title="Subject not found"
          action={
            <Link to="/knowledge/learn" className={buttonClass('ghost')}>
              All subjects
            </Link>
          }
        >
          No subject in this app has that name.
        </EmptyState>
      </Card>
    )

  const courses = [...subject.courses].sort((a, b) => a.order - b.order)
  return (
    <div className="space-y-5 border-t border-line pt-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold">{subject.title}</h2>
          <p className="mt-1 text-muted">{subject.summary}</p>
        </div>
        <Link to="/knowledge/learn" className={buttonClass('ghost')}>
          ← All subjects
        </Link>
      </div>
      {subject.id !== 'speaking' && (
        <>
          <Link to={'/knowledge/learn/music?track=' + subject.id} className={buttonClass()}>
            Guided practice and audio
          </Link>
          <PracticeCheck key={subject.id} subject={subject.id} />
        </>
      )}
      {courses.map((course) => (
        <section key={course.id} aria-label={course.title} className="border border-line bg-surface p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h3 className="label">{course.title}</h3>
            <span className="tag tag-mute">{course.level}</span>
          </div>
          <p className="mb-3 text-sm text-muted">{course.summary}</p>
          <CoursePracticeControl practiceKey={courseKey(subject.id, course.id)} />
          <ol className="divide-y divide-line">
            {course.lessons.map((lesson) => {
              const status = statusById.get(lesson.id)
              return (
                <li key={lesson.id}>
                  <Link
                    to={`/knowledge/learn/${subject.id}/${course.id}/${lessonSlugOf(lesson.id)}`}
                    className="flex flex-wrap items-center gap-2 py-2.5 hover:text-accent-text"
                  >
                    <span className="min-w-0 flex-1 font-medium">{lesson.title}</span>
                    <span
                      className={`tag ${status === 'done' ? 'tag-green' : status === 'in_progress' ? 'tag-signal' : 'tag-mute'}`}
                    >
                      {status === 'done' ? 'Done' : status === 'in_progress' ? 'Started' : 'New'}
                    </span>
                    <span className="mono text-[10px] text-muted">{lesson.minutes} min</span>
                  </Link>
                </li>
              )
            })}
          </ol>
        </section>
      ))}
    </div>
  )
}
