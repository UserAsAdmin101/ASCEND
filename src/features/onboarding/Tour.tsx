import { useState } from 'react'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { useSetting } from '../../hooks/useSetting'

const pages = [
  [
    'Missions → Today',
    'Pick one thing to finish',
    'Add a mission with the + button. Open Missions → Today to see your plan and start a timer when you’re ready.',
  ],
  [
    'Command Centre → XP',
    'See what counted',
    'Complete a mission to earn 10 XP once. Open the XP journal in Command Centre to check where your points came from.',
  ],
  [
    'Knowledge → Learn',
    'Practise a skill',
    'Choose a course and open a lesson. In Speaking, try the timed prompt aloud, then use the self-check. Your microphone stays off.',
  ],
  [
    'Training → Quick log',
    'Count a set anytime',
    'Choose an exercise and enter reps or seconds. Five separate sets of 20 push-ups add up to 100. Choose a training date to check totals or edit history. Open Exercise progress for your trends; in the session, Plan a workout suggests an editable routine. Open the Exercise Library to browse movements and suggested progressions. Quick logs give no XP.',
  ],
  [
    'Journal → Calendar',
    'Look back on a day',
    'Select a date to write a note. The shapes below dates mark Push, Pull and Legs. Replay this guide from Settings anytime.',
  ],
]
export function Tour({ replay = false }: { replay?: boolean }) {
  const [pending, save] = useSetting('tourPending.v1', false)
  const [open, setOpen] = useState(false)
  const [index, setIndex] = useState(0)
  const [path, title, description] = pages[index]!
  const [failed, setFailed] = useState(false)
  async function close() {
    if (replay) {
      setOpen(false)
      return
    }
    try {
      await save(false)
    } catch {
      setFailed(true)
    }
  }
  if (replay && !open)
    return (
      <button
        className="mb-4 underline min-h-11"
        onClick={() => {
          setIndex(0)
          setOpen(true)
        }}
      >
        Replay app tour
      </button>
    )
  if (!replay && !pending) return null
  return (
    <section aria-label="ASCEND tour" className="mb-4 max-w-2xl">
      <Card>
        <div className="flex justify-between items-center text-sm">
          <span className="font-semibold text-accent-text">
            APP TOUR · {index + 1} / {pages.length}
          </span>
          <button className="min-h-11 underline" onClick={() => void close()}>
            Skip tour
          </button>
        </div>
        <div aria-live="polite">
          <p className="text-sm text-muted">{path}</p>
          <h2 className="mt-1 text-xl font-semibold">{title}</h2>
          <p className="my-3 text-sm leading-relaxed">{description}</p>
        </div>
        <div className="flex justify-end gap-2">
          {index > 0 && (
            <Button variant="ghost" onClick={() => setIndex(index - 1)}>
              Previous
            </Button>
          )}
          <Button onClick={() => (index === pages.length - 1 ? void close() : setIndex(index + 1))}>
            {index === pages.length - 1 ? 'Finish tour' : 'Next tip'}
          </Button>
        </div>
        {failed && <p role="alert">Could not save. You can still continue setup.</p>}
      </Card>
    </section>
  )
}
