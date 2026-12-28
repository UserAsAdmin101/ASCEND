import { InterviewPractice } from './InterviewPractice'
import { Link } from 'react-router'
import { loadNetworkAcademy, recommendedNetworkLabs } from '../../services/networkAcademy'
import { useRef, useState, type FormEvent, type ReactNode } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Button, inputClass } from '../../components/ui/Button'
import { Disclosure } from '../../components/ui/Disclosure'
import {
  applicationStages,
  blankProfile,
  compareVacancy,
  competencies,
  loadFoundation,
  removeVacancy,
  saveCareerProfile,
  saveVacancy,
  setVacancyStage,
  skillSuggestions,
  type CareerProfile,
  type VacancyInput,
} from '../../services/careerFoundation'

function Label({ title, children }: { title: string; children: ReactNode }) {
  return (
    <label className="grid gap-1 text-sm">
      <span>{title}</span>
      {children}
    </label>
  )
}

const skillsLabel = (ids: string[]) =>
  ids.map((id) => competencies.find(([key]) => key === id)?.[1] ?? id).join(', ') || 'None'
const message = (error: unknown) => (error instanceof Error ? error.message : 'Could not save. Please try again.')
const blankJob: VacancyInput = {
  title: '',
  company: '',
  location: '',
  salary: '',
  url: '',
  description: '',
  required: [],
  preferred: [],
}

function ProfileEditor({ initial }: { initial: CareerProfile }) {
  const [profile, setProfile] = useState(initial)
  const [roles, setRoles] = useState(initial.targetRoles.join(', '))
  const [status, setStatus] = useState('')
  const [busy, setBusy] = useState(false)
  const fields = [
    ['name', 'Name'],
    ['currentRole', 'Current role'],
    ['education', 'Education (include pursuing if applicable)'],
    ['location', 'Preferred location'],
    ['workPreference', 'Work preferences'],
    ['desiredTakeHome', 'Monthly take-home target'],
  ] as const
  async function submit(event: FormEvent) {
    event.preventDefault()
    setBusy(true)
    try {
      await saveCareerProfile({
        ...profile,
        targetRoles: [
          ...new Set(
            roles
              .split(',')
              .map((s) => s.trim())
              .filter(Boolean),
          ),
        ],
      })
      setStatus('Professional profile saved.')
    } catch (error) {
      setStatus(message(error))
    } finally {
      setBusy(false)
    }
  }
  return (
    <Disclosure
      title="Professional profile"
      summary={initial.currentRole || 'Edit your role, education and preferences'}
    >
      <form onSubmit={(event) => void submit(event)} className="grid gap-3 sm:grid-cols-2">
        {fields.map(([key, label]) => (
          <Label key={key} title={label}>
            <input
              className={inputClass}
              maxLength={160}
              value={profile[key]}
              onChange={(event) => setProfile({ ...profile, [key]: event.target.value })}
            />
          </Label>
        ))}
        <div className="sm:col-span-2">
          <Label title="Target roles (comma separated)">
            <input
              className={inputClass}
              maxLength={1200}
              placeholder="NOC analyst, Application Support"
              value={roles}
              onChange={(event) => setRoles(event.target.value)}
            />
          </Label>
        </div>
        <div className="sm:col-span-2">
          <Disclosure title="Skills you report having" summary={profile.skills.length + ' selected'} compact>
            <div className="grid gap-2 sm:grid-cols-2">
              {competencies.map(([id, name]) => (
                <label key={id} className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={profile.skills.includes(id)}
                    onChange={(event) =>
                      setProfile({
                        ...profile,
                        skills: event.target.checked
                          ? [...profile.skills, id]
                          : profile.skills.filter((item) => item !== id),
                      })
                    }
                  />{' '}
                  {name}
                </label>
              ))}
            </div>
          </Disclosure>
        </div>
        <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
          <Button type="submit" disabled={busy}>
            Save profile
          </Button>
          <p className="text-sm text-muted" role="status">
            {status}
          </p>
        </div>
      </form>
    </Disclosure>
  )
}

export function CareerFoundation() {
  const state = useLiveQuery(() => loadFoundation(), [])
  const academy = useLiveQuery(() => loadNetworkAcademy(), [])
  const importPanel = useRef<HTMLDetailsElement>(null)
  const savedPanel = useRef<HTMLDetailsElement>(null)
  const [draft, setDraft] = useState<VacancyInput>(blankJob)
  const [status, setStatus] = useState('')
  const [busy, setBusy] = useState(false)
  const [confirmRemoval, setConfirmRemoval] = useState<string | null>(null)
  const hints = skillSuggestions(draft.description)
  const fields = [
    ['title', 'Job title'],
    ['company', 'Company'],
    ['location', 'Job location'],
    ['salary', 'Published salary (optional)'],
    ['url', 'Source URL (optional)'],
  ] as const
  async function submit(event: FormEvent) {
    event.preventDefault()
    setBusy(true)
    try {
      await saveVacancy(draft)
      setDraft(blankJob)
      setStatus('Vacancy saved.')
      if (importPanel.current) importPanel.current.open = false
      if (savedPanel.current) {
        savedPanel.current.open = true
        savedPanel.current.querySelector('summary')?.focus()
      }
    } catch (error) {
      setStatus(message(error))
    } finally {
      setBusy(false)
    }
  }
  return (
    <section className="grid gap-4" aria-label="Career Foundation">
      <p className="text-sm text-muted">Compare a vacancy with your skills. Everything stays on this device.</p>
      {status && (
        <p className="text-sm text-muted" role="status">
          {status}
        </p>
      )}
      {state ? <ProfileEditor initial={state.profile ?? blankProfile} /> : <p role="status">Loading career profile…</p>}
      <Disclosure
        detailsRef={importPanel}
        title="Import a vacancy"
        summary="Paste a job description and mark its requirements"
      >
        <form onSubmit={(event) => void submit(event)} className="grid gap-3 sm:grid-cols-2">
          {fields.map(([key, label]) => (
            <Label key={key} title={label}>
              <input
                className={inputClass}
                value={draft[key]}
                required={key === 'title' || key === 'company'}
                type={key === 'url' ? 'url' : 'text'}
                maxLength={key === 'url' ? 1024 : 160}
                onChange={(event) => setDraft({ ...draft, [key]: event.target.value })}
              />
            </Label>
          ))}
          <div className="sm:col-span-2">
            <Label title="Paste job description">
              <textarea
                className={inputClass}
                rows={5}
                required
                maxLength={20000}
                value={draft.description}
                onChange={(event) => setDraft({ ...draft, description: event.target.value })}
              />
            </Label>
          </div>
          <div className="sm:col-span-2">
            <Disclosure
              title="Review skill requirements"
              summary={hints.length + ' mentioned · ' + (draft.required.length + draft.preferred.length) + ' marked'}
              compact
            >
              <p className="mb-2 text-sm text-muted">
                Mentioned in text: {skillsLabel(hints)}. Choose what is required or preferred; mentions alone do not
                establish a requirement.
              </p>
              <div className="grid gap-2 sm:grid-cols-2">
                {competencies.map(([id, name]) => (
                  <Label key={id} title={name}>
                    <select
                      className={inputClass}
                      value={draft.required.includes(id) ? 'required' : draft.preferred.includes(id) ? 'preferred' : ''}
                      onChange={(event) => {
                        const value = event.target.value
                        setDraft({
                          ...draft,
                          required: [
                            ...draft.required.filter((key) => key !== id),
                            ...(value === 'required' ? [id] : []),
                          ],
                          preferred: [
                            ...draft.preferred.filter((key) => key !== id),
                            ...(value === 'preferred' ? [id] : []),
                          ],
                        })
                      }}
                    >
                      <option value="">Not marked</option>
                      <option value="required">Required</option>
                      <option value="preferred">Preferred</option>
                    </select>
                  </Label>
                ))}
              </div>
            </Disclosure>
          </div>
          <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
            <Button type="submit" disabled={busy}>
              Save vacancy
            </Button>
          </div>
        </form>
      </Disclosure>
      <Disclosure
        detailsRef={savedPanel}
        title="Saved vacancies"
        summary={(state?.vacancies.length ?? 0) + ' saved · open to compare skills'}
      >
        {state?.vacancies.length === 0 && <p className="text-sm text-muted">No vacancies saved yet.</p>}
        <ul className="divide-y divide-line">
          {state?.vacancies.map((job) => {
            const fit = compareVacancy(job, state.profile)
            return (
              <li key={job.id} className="py-2">
                <Disclosure
                  title={job.title + ' · ' + job.company}
                  summary={
                    job.required.length ? fit.gaps.length + ' required skills to review' : 'Requirements not marked'
                  }
                  compact
                >
                  <div className="grid gap-2">
                    <p className="text-sm text-muted">
                      {job.location || 'Location unknown'} · {job.salary || 'Salary unknown'}
                    </p>
                    {job.required.length ? (
                      <>
                        <p className="text-sm">Required, self-reported: {skillsLabel(fit.reported)}</p>
                        <p className="text-sm">Required, not yet reported: {skillsLabel(fit.gaps)}</p>
                      </>
                    ) : (
                      <p className="text-sm">Not enough information: no required skills marked.</p>
                    )}
                    <p className="text-sm">Preferred, not yet reported: {skillsLabel(fit.unassessedPreferred)}</p>
                    {recommendedNetworkLabs(fit.gaps, academy ?? {}).map((lab) => (
                      <Link key={lab.id} to={'/career/networking?lab=' + lab.id} className="text-sm underline">
                        Practice: {lab.title}
                      </Link>
                    ))}
                    <InterviewPractice job={job} />
                    <Label title="Application status (manual)">
                      <select
                        className={inputClass}
                        value={job.applicationStage ?? 'saved'}
                        onChange={(event) => {
                          void setVacancyStage(job.id, event.target.value).then(
                            () => setStatus('Application status saved locally.'),
                            (error) => setStatus(message(error)),
                          )
                        }}
                      >
                        {applicationStages.map(([value, label]) => (
                          <option key={value} value={value}>
                            {label}
                          </option>
                        ))}
                      </select>
                    </Label>
                    <details className="text-sm">
                      <summary>Saved description</summary>
                      <p className="mt-2 whitespace-pre-wrap wrap-anywhere">{job.description}</p>
                    </details>
                    <div className="flex flex-wrap gap-2">
                      {job.url && (
                        <a href={job.url} target="_blank" rel="noreferrer" className="text-sm underline">
                          Original listing
                        </a>
                      )}
                      {confirmRemoval === job.id ? (
                        <>
                          <Button
                            variant="ghost"
                            onClick={() => {
                              void removeVacancy(job.id).then(
                                () => setConfirmRemoval(null),
                                (error) => setStatus(message(error)),
                              )
                            }}
                          >
                            Confirm removal
                          </Button>
                          <Button variant="ghost" onClick={() => setConfirmRemoval(null)}>
                            Cancel
                          </Button>
                        </>
                      ) : (
                        <Button variant="ghost" onClick={() => setConfirmRemoval(job.id)}>
                          Remove vacancy
                        </Button>
                      )}
                    </div>
                  </div>
                </Disclosure>
              </li>
            )
          })}
        </ul>
      </Disclosure>
    </section>
  )
}
