import { QuickLog } from './QuickLog'
import { TrainingProgress } from './TrainingProgress'
import { entries } from './quick'
import { readTraining } from '../../services/trainingSessions'
import { TrainingSessionPanel } from './TrainingSessionPanel'
import { useState, useEffect } from 'react'
import { Link } from 'react-router'
import { useLiveQuery } from 'dexie-react-hooks'
import { Button, inputClass } from '../../components/ui/Button'
import { Card, CardHeader } from '../../components/ui/Card'
import { Disclosure } from '../../components/ui/Disclosure'
import { PageHead } from '../../components/ui/PageHead'
import { repos } from '../../database/repositories'
import { useSetting } from '../../hooks/useSetting'
import { isBusinessDate, todayIn } from '../../lib/dates'
import { workoutLabels } from '../../lib/workoutTags'
import './training.css'

const courses = [
  {
    title: 'Planche',
    lessons: [
      [
        'planche-base',
        'Build the push foundation',
        'Practice a controlled incline push-up and a stable plank. Keep the shoulders active and use a comfortable wrist angle.',
        'Move on when you can repeat the position without wrist pain or losing shoulder control.',
      ],
      [
        'planche-lean',
        'Learn the planche lean',
        'From plank, with hands supported and elbows straight, shift a little forward. Keep your feet down and push the floor away. Start with a small lean.',
        'Increase the lean only if you can maintain control and exit slowly.',
      ],
      [
        'planche-tuck',
        'Progress toward a tuck hold',
        'Use a foot-assisted tuck first. Keep the shoulders active, knees close and no jumping into the balance.',
        'Practice controlled, brief holds before opening the tuck. A full planche is a long-term skill, not a daily requirement.',
      ],
    ],
  },
  {
    title: 'Front Lever',
    lessons: [
      [
        'lever-base',
        'Build pulling control',
        'Use a secure bar and practice supported active hangs and easy bodyweight rows. Keep the range you can control.',
        'Move on when you can start and finish each rep calmly, without swinging.',
      ],
      [
        'lever-tuck',
        'Learn the tuck position',
        'Practice an assisted tuck with a low bar or safe setup. Keep the knees close and avoid throwing your hips up.',
        'Lengthen the hold only while you can keep a stable shoulder position and lower smoothly.',
      ],
      [
        'lever-progress',
        'Lengthen the lever gradually',
        'Once the tuck is repeatable, open it slightly or try an assisted one-leg progression. Change one variable at a time.',
        'Return to the easier tuck if you lose body position. Do not train through sharp pain.',
      ],
    ],
  },
  {
    title: 'Handstand',
    lessons: [
      [
        'hs-base',
        'Foundation: shoulder and wrist control',
        'Practice comfortable wrist preparation and a wall-facing plank or pike with feet on the floor. Keep the shoulders active.',
        'Hold a controlled easy position without pain; use a trained spotter for inversion.',
      ],
      [
        'hs-wall',
        'Supported balance',
        'With a coach and a clear area, learn a supported wall position and a controlled exit. Do not kick up unattended.',
        'Demonstrate a safe exit and repeat a short supported hold with control.',
      ],
      [
        'hs-free',
        'Balance progression',
        'With qualified supervision, practice small balance shifts from a supported position. Return to the wall when control drops.',
        'Only try independent balance after a coach confirms safe entry and exit.',
      ],
    ],
  },
  {
    title: 'Muscle-up',
    lessons: [
      [
        'mu-base',
        'Strict pulling foundation',
        'Use an inspected, rated bar. Begin with easier rows and assisted pull-ups. Avoid swinging.',
        'Demonstrate controlled rows and strict pull-ups with repetitions in reserve.',
      ],
      [
        'mu-push',
        'Support and press foundation',
        'Practice stable supported pressing on appropriate equipment with supervision. Avoid deep or painful shoulder positions.',
        'Confirm a controlled support and press without pain before transition work.',
      ],
      [
        'mu-transition',
        'Assisted transition practice',
        'Work with a qualified coach on a low, securely supported transition. Do not attempt uncontrolled explosive muscle-ups.',
        'Progress only when the transition is controlled in both directions.',
      ],
    ],
  },
  {
    title: 'L-sit',
    lessons: [
      [
        'ls-base',
        'Core and support',
        'Practice seated knee lifts with hands supported on a stable surface. Breathe normally.',
        'Repeat short controlled lifts without holding breath or losing posture.',
      ],
      [
        'ls-tuck',
        'Tuck support',
        'Use low, stable, load-rated supports. Keep feet available for assistance and practice short comfortable holds.',
        'Repeat a steady assisted tuck and controlled return to the floor.',
      ],
      [
        'ls-extend',
        'Gradual leg extension',
        'Extend one leg at a time only as control permits, keeping the other leg supported if needed.',
        'Repeat a comfortable short hold with controlled entry and exit before progressing.',
      ],
    ],
  },
] as const

export function TrainingPage() {
  const [tz] = useSetting('timezone', 'Asia/Kolkata')
  const active = useLiveQuery(readTraining, [])?.active
  const [passed, setPassed] = useSetting<string[]>('trainingLessons.v1', [])
  const [, refresh] = useState(0)
  useEffect(() => {
    const tick = () => refresh((n) => n + 1)
    const interval = window.setInterval(tick, 30000)
    document.addEventListener('visibilitychange', tick)
    return () => {
      window.clearInterval(interval)
      document.removeEventListener('visibilitychange', tick)
    }
  }, [])
  const today = todayIn(tz)
  const [chosen, choose] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)
  const date = chosen || today
  const rows = useLiveQuery(() => repos.missions.workoutsBetween(date, date), [date])
  const loaded = useLiveQuery(() => entries(date, date), [date])
  const daily = loaded ?? []
  const selected = rows ?? []
  async function toggle(id: string) {
    setBusy(true)
    try {
      await setPassed(passed.includes(id) ? passed.filter((item) => item !== id) : [...passed, id])
      setNotice('Practice progress saved.')
    } catch {
      setNotice('Practice progress could not be saved.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div data-training="" className="space-y-4">
      <PageHead index="IX" kicker="Training log" title="Training" meta="Workout history and calisthenics practice" />
      {loaded && <QuickLog key={date} rows={daily} date={date} today={today} choose={choose} tz={tz} />}
      {!active && (
        <div className="flex flex-wrap justify-between items-center gap-2 text-sm">
          <label className="flex items-center gap-2">
            <span className="text-muted">Training date</span>
            <input
              type="date"
              className={inputClass}
              max={today}
              value={date}
              onChange={(event) => {
                const next = event.target.value
                if (isBusinessDate(next) && next <= today) choose(next)
              }}
            />
          </label>
          <Link to={'/journal/' + date} className="underline">
            Open Journal calendar
          </Link>
        </div>
      )}
      <TrainingSessionPanel />
      {!active && <TrainingProgress today={today} />}
      {!active && (
        <div className="grid gap-4">
          <Card>
            <CardHeader title="Calisthenics skill trees" />
            <p className="mb-3 text-sm text-muted">
              Start at the foundation. Mark practice only after meeting the readiness check; this is not a verified
              skill assessment. Use secure equipment and stop if a movement causes sharp pain.
            </p>
            <div className="grid gap-2">
              {courses.map((course) => (
                <Disclosure
                  key={course.title}
                  title={course.title}
                  summary={
                    course.lessons.filter(([id]) => passed.includes(id)).length +
                    '/' +
                    course.lessons.length +
                    ' practiced'
                  }
                >
                  <div className="grid gap-2">
                    {course.lessons.map(([id, title, instructions, ready], index) => (
                      <Disclosure key={id} title={`${index + 1}. ${title}`} compact>
                        <p className="text-sm">{instructions}</p>
                        <p className="my-2 text-sm text-muted">Ready to progress: {ready}</p>
                        <Button
                          variant="secondary"
                          disabled={
                            busy ||
                            (!passed.includes(id) && index > 0 && !passed.includes(course.lessons[index - 1]![0]))
                          }
                          onClick={() => void toggle(id)}
                        >
                          {passed.includes(id)
                            ? 'Undo practiced'
                            : index > 0 && !passed.includes(course.lessons[index - 1]![0])
                              ? 'Practice previous step first'
                              : 'Mark as practiced'}
                        </Button>
                      </Disclosure>
                    ))}
                  </div>
                </Disclosure>
              ))}
            </div>
            <p role="status" className="mt-2 text-sm text-muted">
              {notice}
            </p>
          </Card>
          <Disclosure title="Training history" summary="Earlier dates and completed workouts" compact>
            <Card>
              <CardHeader title="Workouts by day" />
              <p className="text-sm text-muted">Selected date: {date}. Choose a date above to view earlier logs.</p>
              <ul className="mt-3 space-y-2 text-sm" aria-label="Selected day workouts">
                {selected.map((row) => (
                  <li key={row.id} className="border-b border-line pb-2">
                    <div className="font-medium">{row.title}</div>
                    <div className="text-muted">
                      {row.workoutTags?.map((tag) => workoutLabels[tag]).join(' + ')} ·{' '}
                      {row.actualMin ? row.actualMin + ' min' : 'No time logged'}
                    </div>
                  </li>
                ))}
              </ul>
              {rows && selected.length === 0 && (
                <p className="mt-2 text-sm text-muted">No tagged missions for this day.</p>
              )}
              <Link to="/missions/today" className="mt-2 inline-block text-sm underline">
                Log a workout from Today
              </Link>
            </Card>
          </Disclosure>
        </div>
      )}
    </div>
  )
}
