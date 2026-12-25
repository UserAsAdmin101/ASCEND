import { Carnegie } from './Carnegie'
import { DiscoveryPractice } from './DiscoveryPractice'
import { discoveryId } from '../../services/discovery'
import { SpeakingPractice } from './SpeakingPractice'
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import { useLiveQuery } from 'dexie-react-hooks'
import { Button, buttonClass, inputClass } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { EmptyState } from '../../components/ui/EmptyState'
import { lessonIn, lessonSlugOf, nextLessonIn, type Check, type Lesson, type Subject } from '../../content'
import { renderBody } from '../../content/render'
import { db } from '../../database/db'
import { repos } from '../../database/repositories'
import { useSetting } from '../../hooks/useSetting'
import { useSubject } from '../../hooks/useSubject'
import { todayIn } from '../../lib/dates'
import { trash } from '../../lib/trash'
import { isCorrect } from '../../services/calculations/learning'
import type { SpeakingAttempt } from '../../database/schema'
import { recordSpeakingAttempt, finishLesson, viewLesson } from '../../services/learning'
import { ExercisePreview } from './ExercisePreview'
import { toast } from '../../stores/toasts'

export function LessonPage() {
  const { subjectId = '', courseId = '', lessonId = '' } = useParams()
  const subject = useSubject(subjectId)
  const fullId = `${subjectId}/${courseId}/${lessonId}`
  const found = subject ? lessonIn(subject, fullId) : undefined
  if (subject === undefined)
    return (
      <p className="label" role="status">
        Loading…
      </p>
    )
  if (!subject || !found)
    return (
      <Card>
        <EmptyState
          title="Lesson not found"
          action={
            <Link to="/knowledge/learn" className={buttonClass('ghost')}>
              All subjects
            </Link>
          }
        >
          No lesson in this app has that name.
        </EmptyState>
      </Card>
    )
  return <LessonView key={fullId} subject={subject} courseId={found.course.id} lesson={found.lesson} />
}

function LessonView({ subject, courseId, lesson }: { subject: Subject; courseId: string; lesson: Lesson }) {
  const [tz] = useSetting('timezone', 'Asia/Kolkata')
  const today = todayIn(tz)
  const lessonFullId = lesson.id
  const progress = useLiveQuery(() => repos.lessonProgress.get(lessonFullId), [lessonFullId])
  const [answers, setAnswers] = useState<Record<string, { value: string; correct: boolean }>>({})
  const [drafts, setDrafts] = useState<Record<string, string>>({})
  const [firstTry, setFirstTry] = useState<Record<string, boolean>>({})
  const [finished, setFinished] = useState(false)

  useEffect(() => {
    void viewLesson(db, lessonFullId)
  }, [lessonFullId])

  function answer(check: Check, value: string) {
    if (answers[check.id]) return
    const correct = isCorrect(check, value)
    setAnswers((prev) => ({ ...prev, [check.id]: { value, correct } }))
    setFirstTry((prev) => ({ ...prev, [check.id]: correct }))
  }

  async function onFinish(attempt?: SpeakingAttempt) {
    const result = await db.transaction('rw', [db.lessonProgress, db.reviewCards], async () => {
      if (attempt) await recordSpeakingAttempt(db, lesson.id, attempt)
      return finishLesson(db, lesson, firstTry, today)
    })
    setFinished(true)
    toast(
      lesson.speaking
        ? 'Speaking practice completed'
        : result.created > 0
          ? `Lesson finished · ${result.created} review card${result.created === 1 ? '' : 's'} added`
          : 'Lesson finished · review cards are already scheduled',
      { tone: 'success' },
    )
  }

  const next = nextLessonIn(subject, lesson.id)
  const nextParts = next ? next.id.split('/') : null
  const groupName = lesson.id.replace(/[^a-z0-9]+/gi, '-')

  return (
    <div className="space-y-5 border-t border-line pt-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <p className="mono text-[10px] uppercase tracking-[0.08em] text-muted">
            {subject.title} · {lesson.minutes} min
          </p>
          <h2 className="mt-1 text-xl font-semibold">{lesson.title}</h2>
          <p className="mt-1 text-muted">{lesson.summary}</p>
          {(subject.id === 'singing' || lesson.id === 'guitar/first-song/play-and-sing') && (
            <Link className="mt-2 inline-block text-sm underline" to="/knowledge/learn/pitch">
              Find my Sa and song key
            </Link>
          )}
        </div>
        <Link
          to={`/knowledge/learn/${subject.id}` + (lesson.speaking?.book ? '?track=' + courseId : '')}
          className={buttonClass('ghost')}
        >
          ← {subject.title}
        </Link>
      </div>

      {lesson.speaking?.scene ? (
        <Carnegie key={lesson.id} drill={lesson.speaking} row={lesson.speaking.scene} id={lesson.id} today={today} />
      ) : lesson.id === discoveryId && lesson.speaking ? (
        <DiscoveryPractice drill={lesson.speaking} today={today} />
      ) : lesson.speaking ? (
        <SpeakingPractice
          attempts={progress?.speakingAttempts ?? []}
          onRetry={(attempt) => recordSpeakingAttempt(db, lesson.id, attempt)}
          drill={lesson.speaking}
          onFinish={onFinish}
        />
      ) : (
        <MusicLessonContent
          lesson={lesson}
          subject={subject}
          groupName={groupName}
          answers={answers}
          drafts={drafts}
          setDrafts={setDrafts}
          answer={answer}
        />
      )}

      <div className="flex flex-wrap items-center gap-3">
        {!lesson.speaking && (
          <Button variant="primary" onClick={() => void onFinish()}>
            {progress?.status === 'done' ? 'Finish lesson again' : 'Finish lesson'}
          </Button>
        )}
        {progress && !lesson.speaking?.scene && lesson.id !== discoveryId ? (
          <Button
            variant="ghost"
            onClick={() => void trash(repos.lessonProgress, lesson.id, 'Progress moved to Trash')}
          >
            Reset progress
          </Button>
        ) : null}
        {finished || progress?.status === 'done' ? (
          <span className="text-sm text-muted">
            {lesson.speaking
              ? 'Practiced'
              : lesson.checks.length > 0
                ? `${lesson.checks.length} review cards scheduled`
                : 'Reference lesson'}
          </span>
        ) : null}
        {next && nextParts ? (
          <Link
            to={`/knowledge/learn/${subject.id}/${nextParts[1] ?? courseId}/${lessonSlugOf(next.id)}`}
            className={`${buttonClass('secondary')} ml-auto`}
          >
            Next lesson →
          </Link>
        ) : null}
      </div>
    </div>
  )
}

function MusicLessonContent({
  lesson,
  subject,
  groupName,
  answers,
  drafts,
  setDrafts,
  answer,
}: {
  lesson: Lesson
  subject: Subject
  groupName: string
  answers: Record<string, { value: string; correct: boolean }>
  drafts: Record<string, string>
  setDrafts: React.Dispatch<React.SetStateAction<Record<string, string>>>
  answer: (check: Check, value: string) => void
}) {
  return (
    <>
      <Link className={buttonClass()} to={'/knowledge/learn/music?demo=' + lesson.id.split('/').at(-1)}>
        Hear this exercise
      </Link>
      <Card>
        <ExercisePreview slug={lesson.id.split('/')[2]!} vocal={subject.id === 'singing'} />
        <div className="space-y-3 text-[13.5px] leading-relaxed">{renderBody(lesson.body)}</div>
        <div className="mt-4 border-t border-line pt-3 text-sm">
          <h3 className="label mb-2">Sources</h3>
          <ul className="space-y-1">
            {lesson.sources.map((source) => (
              <li key={source.url}>
                <a href={source.url} target="_blank" rel="noopener noreferrer" className="text-accent-text underline">
                  {source.title}
                </a>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-xs text-muted">Checked on {lesson.checkedOn}</p>
        </div>
      </Card>

      <Card>
        <h3 className="label mb-4">Check yourself</h3>
        <div className="space-y-4">
          {lesson.checks.map((check, number) => {
            const state = answers[check.id]
            return (
              <div key={check.id} className="border-t border-line pt-4 first:border-t-0 first:pt-0">
                {check.kind === 'choice' ? (
                  <fieldset disabled={state !== undefined}>
                    <legend className="mb-2 font-medium">
                      {number + 1}. {check.prompt}
                    </legend>
                    <div className="space-y-1.5">
                      {(check.options ?? []).map((option) => (
                        <label key={option} className="flex items-center gap-2 text-sm">
                          <input
                            type="radio"
                            name={`${groupName}-${check.id}`}
                            value={option}
                            checked={state?.value === option}
                            disabled={state !== undefined}
                            onChange={() => answer(check, option)}
                          />
                          {option}
                        </label>
                      ))}
                    </div>
                  </fieldset>
                ) : (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault()
                      answer(check, drafts[check.id] ?? '')
                    }}
                  >
                    <label className="block">
                      <span className="mb-2 block font-medium">
                        {number + 1}. {check.prompt}
                      </span>
                      <input
                        className={inputClass}
                        value={drafts[check.id] ?? ''}
                        disabled={state !== undefined}
                        onChange={(e) => setDrafts((prev) => ({ ...prev, [check.id]: e.target.value }))}
                      />
                    </label>
                    {state === undefined ? (
                      <Button type="submit" className="mt-2">
                        Check
                      </Button>
                    ) : null}
                  </form>
                )}
                {state ? (
                  <p role="status" className={`mt-2 text-sm ${state.correct ? 'text-accent-text' : 'text-danger'}`}>
                    {state.correct ? 'Right.' : 'Not yet.'} {check.explain}
                  </p>
                ) : null}
              </div>
            )
          })}
        </div>
      </Card>
    </>
  )
}
