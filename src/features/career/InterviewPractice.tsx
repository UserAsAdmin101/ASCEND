import { useState } from 'react'
import { Button, inputClass } from '../../components/ui/Button'
import { Disclosure } from '../../components/ui/Disclosure'
import { interviewQuestions } from '../../services/interviewPractice'
import { saveInterviewAnswer, type CareerVacancy } from '../../services/careerFoundation'

export function InterviewPractice({ job }: { job: CareerVacancy }) {
  const questions = interviewQuestions(job.required, job.preferred)
  const [selected, select] = useState('')
  const [drafts, setDrafts] = useState<Record<string, string>>({})
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState('')
  const question = questions.find((item) => item.id === selected) ?? questions[0]!
  const saved = job.interviewAnswers?.[question.id] ?? ''
  const answer = drafts[question.id] ?? saved
  async function save() {
    setBusy(true)
    try {
      await saveInterviewAnswer(job.id, question.id, answer)
      setStatus('Practice answer saved on this device.')
    } catch (error) {
      setStatus(error instanceof Error ? error.message : 'Could not save the practice answer.')
    } finally {
      setBusy(false)
    }
  }
  return (
    <Disclosure title="Interview practice" summary={questions.length + ' questions · offline'} compact>
      <div className="grid gap-3">
        <p className="text-sm text-muted">
          Practice with fictional or anonymized details. Nothing is sent to employers and answers are not scored.
        </p>
        <label className="grid gap-1 text-sm">
          <span>Practice question</span>
          <select
            className={inputClass}
            value={question.id}
            disabled={busy}
            onChange={(event) => {
              select(event.target.value)
              setStatus('')
            }}
          >
            {questions.map((item, index) => (
              <option key={item.id} value={item.id}>
                {index + 1}. {item.prompt}
                {job.interviewAnswers?.[item.id] ? ' (saved)' : ''}
              </option>
            ))}
          </select>
        </label>
        <p className="text-sm font-medium">{question.prompt}</p>
        <label className="grid gap-1 text-sm">
          <span>Your practice answer</span>
          <textarea
            className={inputClass}
            rows={4}
            maxLength={2000}
            value={answer}
            disabled={busy}
            onChange={(event) => {
              setDrafts({ ...drafts, [question.id]: event.target.value })
              setStatus('')
            }}
          />
        </label>
        <Button variant="secondary" disabled={busy || answer.trim() === saved} onClick={() => void save()}>
          {answer.trim() ? 'Save practice answer' : 'Clear saved answer'}
        </Button>
        <Disclosure title="Review points" compact>
          <ul className="list-disc space-y-1 pl-4 text-sm">
            {question.review.map((point) => (
              <li key={point}>{point}</li>
            ))}
          </ul>
        </Disclosure>
        <p className="text-sm text-muted" role="status">
          {status}
        </p>
      </div>
    </Disclosure>
  )
}
