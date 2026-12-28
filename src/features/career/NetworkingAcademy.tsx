import { useState, type FormEvent } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Link, useSearchParams } from 'react-router'
import { Button, inputClass } from '../../components/ui/Button'
import { Card, CardHeader } from '../../components/ui/Card'
import { Disclosure } from '../../components/ui/Disclosure'
import { db } from '../../database/db'
import { repos } from '../../database/repositories'
import { getSetting } from '../../database/settings'
import { todayIn } from '../../lib/dates'
import { finishMission } from '../../services/missionActions'
import { loadNetworkAcademy, saveNetworkAssessment, scheduleNetworkLab } from '../../services/networkAcademy'
import { networkLabs, type NetworkLab } from './networkLabs'
import { LabResumeDraft } from './LabResumeDraft'

function LabView({ lab, onOpen }: { lab: NetworkLab; onOpen: (id: string) => void }) {
  const [answer, setAnswer] = useState('')
  const [proof, setProof] = useState('')
  const [minutes, setMinutes] = useState('')
  const [status, setStatus] = useState('')
  const [busy, setBusy] = useState(false)
  const progress = useLiveQuery(async () => {
    const state = await loadNetworkAcademy()
    const entry = state[lab.id]
    const mission = entry ? await repos.missions.get(entry.missionId) : undefined
    return { state, entry, mission }
  }, [lab.id])
  const missing = lab.prerequisites.filter((id) => !progress?.state[id]?.assessedAt)
  const entry = progress?.entry
  const mission = progress?.mission
  const active = mission?.status === 'planned' || mission?.status === 'in_progress'
  const canRetry = !entry?.assessedAt && (!mission || mission.status === 'skipped' || mission.status === 'rescheduled')
  async function run(action: () => Promise<void>) {
    setBusy(true)
    try {
      await action()
    } catch (error) {
      setStatus(error instanceof Error ? error.message : 'Could not save. Please retry.')
    } finally {
      setBusy(false)
    }
  }
  function assess(event: FormEvent) {
    event.preventDefault()
    void run(async () => {
      await saveNetworkAssessment(lab.id, answer, proof)
      setStatus('Check passed. Your simulation evidence is saved locally.')
    })
  }
  return (
    <Card>
      <CardHeader title={lab.title} />
      <p className="text-sm text-muted">
        Lab {lab.day} of {networkLabs.length} · {lab.minutes} min · Offline simulation
      </p>
      <div className="my-3">
        <Disclosure title="Lab instructions" summary={lab.minutes + ' min · built-in scenario'} compact>
          <p className="text-sm">{lab.task}</p>
        </Disclosure>
      </div>
      {missing.length > 0 && (
        <div className="grid gap-2">
          <p className="text-sm">Complete these prerequisites before scheduling:</p>
          {missing.map((id) => (
            <Button key={id} variant="ghost" onClick={() => onOpen(id)}>
              {networkLabs.find((item) => item.id === id)?.title}
            </Button>
          ))}
        </div>
      )}
      {progress && canRetry && missing.length === 0 && (
        <Button
          disabled={busy}
          onClick={() =>
            void run(async () => {
              const timezone = await getSetting(db, 'timezone', 'Asia/Kolkata')
              await scheduleNetworkLab(lab.id, todayIn(timezone))
              setStatus('Lab added to Today.')
            })
          }
        >
          Add lab to Today
        </Button>
      )}
      {mission && (
        <p className="my-2 text-sm">
          <Link to={'/missions/mission/' + mission.id} className="underline">
            Open linked mission
          </Link>{' '}
          · {mission.status}
        </p>
      )}
      {!entry?.assessedAt && mission && (active || mission.status === 'completed') && (
        <Disclosure title="Check answer and add evidence" compact>
          <form onSubmit={assess} className="grid gap-3">
            <label className="grid gap-1 text-sm">
              <span>{lab.question}</span>
              <input
                className={inputClass}
                value={answer}
                required
                maxLength={80}
                placeholder={lab.answerLabel}
                onChange={(event) => setAnswer(event.target.value)}
              />
            </label>
            <label className="grid gap-1 text-sm">
              <span>Lab evidence (no workplace or customer data)</span>
              <textarea
                className={inputClass}
                value={proof}
                required
                minLength={25}
                maxLength={2500}
                rows={4}
                onChange={(event) => setProof(event.target.value)}
                placeholder="What did you observe, what did you decide, and how would you verify it?"
              />
            </label>
            <Button type="submit" disabled={busy}>
              Check answer and save evidence
            </Button>
          </form>
        </Disclosure>
      )}
      {entry?.assessedAt && (
        <div className="grid gap-2">
          <p className="text-sm font-medium">Knowledge check passed · Self-reported simulation evidence</p>
          <Disclosure title="Saved lab evidence" compact>
            <p className="whitespace-pre-wrap wrap-anywhere text-sm">{entry.proof}</p>
          </Disclosure>
          <LabResumeDraft title={lab.title} />
          {active && mission && (
            <form
              className="grid gap-2"
              onSubmit={(event) => {
                event.preventDefault()
                void run(async () => {
                  const elapsed = Number(minutes)
                  if (!Number.isInteger(elapsed) || elapsed < 1 || elapsed > 240)
                    throw new Error('Enter 1 to 240 whole minutes.')
                  await finishMission(mission, {
                    minutes: elapsed,
                    notes: 'Networking simulation check passed. Evidence is saved in Career Compass.',
                  })
                  const verified = await repos.missions.get(mission.id)
                  if (verified?.status !== 'completed')
                    throw new Error('Mission changed. Open the linked mission and check its status.')
                  setStatus('Mission completed. Normal mission XP applies once.')
                })
              }}
            >
              <label className="grid gap-1 text-sm">
                <span>Minutes actually practiced</span>
                <input
                  className={inputClass}
                  type="number"
                  min={1}
                  max={240}
                  required
                  value={minutes}
                  onChange={(event) => setMinutes(event.target.value)}
                />
              </label>
              <Button type="submit" disabled={busy}>
                Complete mission
              </Button>
            </form>
          )}
        </div>
      )}
      <p className="mt-3 text-sm text-muted" role="status">
        {status}
      </p>
    </Card>
  )
}

export function NetworkingAcademy() {
  const [params, setParams] = useSearchParams()
  const state = useLiveQuery(() => loadNetworkAcademy(), [])
  const current = networkLabs.find((lab) => lab.id === params.get('lab')) ?? networkLabs[0]!
  const count = networkLabs.filter((lab) => state?.[lab.id]?.assessedAt).length
  const open = (id: string) => setParams({ lab: id })
  return (
    <section className="grid gap-4" aria-label="Networking Academy">
      <Card>
        <CardHeader title="Networking Academy" />
        <p className="mb-2 text-sm text-muted">
          {count}/{networkLabs.length} knowledge checks passed. All scenarios use built-in fixtures; paper or a text
          editor is enough.
        </p>
        <label className="grid gap-1 text-sm">
          <span>Choose a lab</span>
          <select value={current.id} onChange={(event) => open(event.target.value)} className={inputClass}>
            {networkLabs.map((lab) => (
              <option key={lab.id} value={lab.id}>
                {lab.day}. {lab.title}
                {state?.[lab.id]?.assessedAt ? ' (passed)' : ''}
              </option>
            ))}
          </select>
        </label>
      </Card>
      <LabView key={current.id} lab={current} onOpen={open} />
    </section>
  )
}
