import { Foundation } from './Foundation'
import { Link, useParams, useSearchParams } from 'react-router'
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
  const [query] = useSearchParams()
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
      {subject.id === 'speaking' && <Foundation />}
      {subject.id === 'speaking' && (
        <Link to="/knowledge/learn/book-lab" className={buttonClass()}>
          Book Lab · 19 more drills →
        </Link>
      )}
      {subject.id === 'book-lab' && (
        <p className="text-sm text-muted">
          Choose a book. Each idea is paired with an original ASCEND exercise. अभ्यास के लिए किताब चुनें।
        </p>
      )}
      {(subject.id === 'guitar' || subject.id === 'singing') && (
        <>
          <Link to={'/knowledge/learn/music?track=' + subject.id} className={buttonClass()}>
            Guided practice and audio
          </Link>
          <PracticeCheck key={subject.id} subject={subject.id} />
        </>
      )}
      {courses.map((course) => {
        const list = (
          <ol className="divide-y divide-line">
            {course.lessons.map((lesson, i) => {
              const status = statusById.get(lesson.id)
              return (
                <li key={lesson.id}>
                  <Link
                    to={`/knowledge/learn/${subject.id}/${course.id}/${lessonSlugOf(lesson.id)}`}
                    className="flex flex-wrap items-center gap-2 py-2.5 hover:text-accent-text"
                  >
                    <span className="min-w-0 flex-1 font-medium">
                      {lesson.speaking?.book && (
                        <span className="mono text-muted">{String(i + 1).padStart(2, '0')} · </span>
                      )}
                      {lesson.title}
                    </span>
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
        )
        if (subject.id === 'book-lab')
          return (
            <details
              open={query.get('track') === course.id || undefined}
              key={course.id}
              className="group border border-line bg-surface px-4 open:border-fg"
            >
              <summary className="cursor-pointer py-4 font-medium">
                {course.title}
                <span className="mt-1 block text-sm font-normal text-muted">
                  {course.summary} · {course.lessons.filter((l) => statusById.get(l.id) === 'done').length} /{' '}
                  {course.lessons.length}
                </span>
              </summary>
              <div className="border-t border-line pb-2">
                {
                  <p className="py-3 text-sm text-muted">
                    {
                      (
                        {
                          friends: '01–03 · Listen and disagree · 04–07 · Build cooperation · 08–10 · Lead with care',
                          'human-nature':
                            '01–03 · Check assumptions · 04–07 · Understand others · 08–10 · Test judgement',
                          'sell-or-be-sold': '01–03 · Discover fit · 04–07 · Explain value · 08–10 · Keep commitments',
                          'social-influence':
                            '01–03 · Recognise pressure · 04–07 · Check claims · 08–10 · Set boundaries',
                        } as Record<string, string>
                      )[course.id]
                    }
                    <br />
                    Choose a response, speak twice and take one challenge into your day. English / हिन्दी
                  </p>
                }
                {list}
              </div>
            </details>
          )
        return (
          <section key={course.id} aria-label={course.title} className="border border-line bg-surface p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h3 className="label">{course.title}</h3>
              <span className="tag tag-mute">{course.level}</span>
            </div>
            <p className="mb-3 text-sm text-muted">{course.summary}</p>
            <CoursePracticeControl practiceKey={courseKey(subject.id, course.id)} />
            {list}
          </section>
        )
      })}
    </div>
  )
}
