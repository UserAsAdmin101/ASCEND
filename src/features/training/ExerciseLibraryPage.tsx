import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { ArrowLeft, ArrowDown, ChevronRight } from 'lucide-react'
import { buttonClass } from '../../components/ui/buttonStyles'
import { PageHead } from '../../components/ui/PageHead'
import { Disclosure } from '../../components/ui/Disclosure'
import { starterExerciseLibrary } from './calisthenicsStarter'
import { movements } from './quick'
import { workoutLabels, type WorkoutTag } from '../../lib/workoutTags'
import { ExerciseIllustration } from './ExerciseIllustration'
import './training.css'

type Family = 'all' | WorkoutTag
const families: Family[] = ['all', 'push', 'pull', 'legs']
const paths = {
  push: [['p1', 'p3'], ['p2', null], ['p4']],
  pull: [['r1'], ['r2'], ['r3'], ['r4']],
  legs: [['l1'], ['l2']],
} as const
const holdDetails: Record<string, { cue: string; equipment: string }> = {
  lean: {
    cue: 'Start with a small, controlled lean with feet on the floor. Keep the shoulders active.',
    equipment: 'Stable, non-slip floor',
  },
  lever: {
    cue: 'Use a supported tuck with a trained coach. Avoid swinging and lower with control.',
    equipment: 'Secure rated bar and safe support',
  },
  wall: {
    cue: 'Use a comfortable squat depth against a stable wall. Keep feet planted and breathe normally.',
    equipment: 'Stable wall and non-slip floor',
  },
  'handstand-supported': {
    cue: 'Practice supported balance only with a trained spotter and a controlled exit.',
    equipment: 'Clear space, stable wall and spotter',
  },
  'lsit-assisted': {
    cue: 'Use a low supported tuck with feet available to assist. Breathe normally.',
    equipment: 'Stable rated supports',
  },
}

function PathDiagram({ family, onSelect }: { family: WorkoutTag; onSelect: (id: string) => void }) {
  const stages = paths[family]
  return (
    <div className="min-w-0 border border-line bg-surface p-3">
      <h3 className="label mb-3">{workoutLabels[family]}</h3>
      <div className="exercise-path" aria-label={workoutLabels[family] + ' progression'}>
        {stages.map((stage, index) => (
          <div key={index}>
            {index > 0 &&
              (family === 'push' ? (
                <svg aria-hidden="true" className="exercise-path-edge" viewBox="0 0 100 24" preserveAspectRatio="none">
                  <path d={index === 1 ? 'M25 0V24 M75 0V24' : 'M25 0V6H50V24 M75 0V6H50'} />
                </svg>
              ) : (
                <ArrowDown aria-hidden="true" className="mx-auto my-1 text-muted" size={16} />
              ))}
            <div className={'grid gap-2 ' + (stage.length === 2 ? 'grid-cols-2' : 'grid-cols-1')}>
              {stage.map((id, lane) =>
                id ? (
                  <button
                    key={id}
                    type="button"
                    className="exercise-path-node min-w-0 border border-line2 bg-bg px-2 py-2 text-center text-xs font-semibold hover:border-accent focus-visible:outline focus-visible:outline-accent"
                    onClick={() => onSelect(id)}
                  >
                    {movements.find((m) => m.id === id)?.name}
                  </button>
                ) : (
                  <span key={lane} className="exercise-path-pass" aria-hidden="true" />
                ),
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

export function ExerciseLibraryPage() {
  const [family, setFamily] = useState<Family>('all')
  const visible = movements.filter((m) => family === 'all' || m.tag === family)
  useEffect(() => {
    document.getElementById('main')?.scrollTo({ top: 0 })
  }, [])
  function showExercise(id: string) {
    const anchor = document.getElementById('exercise-' + id)
    if (anchor) anchor.scrollIntoView({ block: 'start', behavior: 'auto' })
  }
  return (
    <div data-training="" className="exercise-library-page mx-auto max-w-3xl space-y-4">
      <Link to="/training" className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold underline">
        <ArrowLeft size={16} aria-hidden="true" /> Back to Training
      </Link>
      <PageHead
        index="IX"
        kicker="Training / Library"
        title="Exercise library"
        meta="15 movements / bodyweight foundations and skill holds"
      />
      <p className="text-sm text-muted">
        Browse by movement family. Progression paths are suggestions, not automatic unlocks. Choose comfortable practice
        and keep control.
      </p>
      <div className="flex flex-wrap gap-2" aria-label="Exercise family filters">
        {families.map((key) => (
          <button
            key={key}
            type="button"
            aria-pressed={family === key}
            className={buttonClass(family === key ? 'primary' : 'secondary', 'min-h-11')}
            onClick={() => setFamily(key)}
          >
            {key === 'all' ? 'All' : workoutLabels[key]}
          </button>
        ))}
      </div>
      <Disclosure
        title="Progression tree"
        summary="Tap an exercise to open its card. Follow only the path that suits you."
      >
        <p className="mb-3 text-xs text-muted">
          Arrows show suggested relationships, not required levels. Timed skill holds are listed separately in the cards
          below.
        </p>
        <div className="grid gap-3 sm:grid-cols-2">
          {(family === 'all' ? (['push', 'pull', 'legs'] as const) : [family]).map((key) => (
            <PathDiagram key={key} family={key} onSelect={showExercise} />
          ))}
        </div>
      </Disclosure>
      <div className="flex items-center justify-between border-t border-line pt-3">
        <h2 className="label">Movement cards</h2>
        <p className="mono text-xs text-muted" aria-live="polite">
          {visible.length} exercises
        </p>
      </div>
      <div className="exercise-card-stack" aria-label="Exercise cards">
        {visible.map((item, index) => {
          const rep = starterExerciseLibrary.find((e) => e.id === item.id)
          const hold = holdDetails[item.id]
          return (
            <div key={item.id} className="exercise-card-layer" style={{ '--card-order': index } as React.CSSProperties}>
              <div className="exercise-card-anchor" id={'exercise-' + item.id} />
              <article
                className="exercise-stack-card border border-line bg-surface p-4 sm:p-6"
                aria-labelledby={'title-' + item.id}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="label text-accent-text">
                    {workoutLabels[item.tag]} / {String(index + 1).padStart(2, '0')}
                  </span>
                  <span className="movement-card-label text-muted">{rep ? rep.level : 'Timed hold'}</span>
                </div>
                <h3 id={'title-' + item.id} className="mt-2 font-serif text-3xl leading-tight break-words">
                  {item.name}
                </h3>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <span className="movement-card-label border-accent text-accent-text">
                    {rep ? rep.minReps + '-' + rep.maxReps + ' controlled reps' : 'Log in seconds, not reps'}
                  </span>
                  <span className="movement-card-label text-muted">
                    {rep?.equipment.length === 0 ? 'Bodyweight' : 'Equipment check'}
                  </span>
                </div>
                <div className="movement-card-body mt-3">
                  <ExerciseIllustration id={item.id} name={item.name} />
                  <div className="min-w-0">
                    <p className="label mb-1 text-accent-text">Form cue</p>
                    <p className="text-sm leading-relaxed">{rep ? rep.setup + ' ' + rep.cue : hold?.cue}</p>
                    <dl className="mt-3 grid gap-2 border-t border-line pt-3 text-xs leading-relaxed">
                      <div className="movement-card-detail">
                        <dt>Equipment</dt>
                        <dd>{rep ? rep.equipment.join(', ') || 'No special equipment' : hold?.equipment}</dd>
                      </div>
                      {rep && (
                        <div className="movement-card-detail">
                          <dt>Easier</dt>
                          <dd>{rep.easier}</dd>
                        </div>
                      )}
                      {rep && (
                        <div className="movement-card-detail">
                          <dt>Readiness</dt>
                          <dd>{rep.readiness}</dd>
                        </div>
                      )}
                    </dl>
                    {rep?.nextExercise && starterExerciseLibrary.some((e) => e.name === rep.nextExercise) && (
                      <p className="mt-2 flex items-center gap-1 text-xs text-accent-text">
                        <ChevronRight size={14} aria-hidden="true" /> Possible next: {rep.nextExercise}
                      </p>
                    )}
                  </div>
                </div>
              </article>
            </div>
          )
        })}
      </div>
      <p className="text-xs text-muted">
        Stop for pain, dizziness, unusual breathlessness or loss of control. Keep comfortable reps in reserve. Log timed
        holds separately. Edit a routine or use Quick Log from Training.
      </p>
      <Link to="/training" className={buttonClass('secondary', 'min-h-11')}>
        Return to Training
      </Link>
    </div>
  )
}
