import { useState } from 'react'
import { useNavigate } from 'react-router'
import { useLiveQuery } from 'dexie-react-hooks'
import { ExternalLink, Star, Trash2 } from 'lucide-react'
import { Button, inputClass } from '../../components/ui/Button'
import { Card, CardHeader } from '../../components/ui/Card'
import { db } from '../../database/db'
import { repos } from '../../database/repositories'
import type { Difficulty, Resource, ResourceStatus, ResourceType } from '../../database/schema'
import { isHttpUrl } from '../../services/calculations/career'
import { STATUS_LABEL, TYPE_LABEL } from '../../services/calculations/knowledge'
import { syncLinks } from '../../services/links'
import { trash } from '../../lib/trash'

type Draft = Pick<
  Resource,
  | 'title'
  | 'description'
  | 'type'
  | 'url'
  | 'difficulty'
  | 'status'
  | 'categoryId'
  | 'rating'
  | 'progressPct'
  | 'bookmarked'
>

export function ResourceDetail({ id }: { id: string }) {
  const navigate = useNavigate()
  const data = useLiveQuery(
    async () => ({
      resource: await repos.resources.get(id),
      notes: (await repos.resourceNotes.list())
        .filter((n) => n.resourceId === id)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
      skills: await repos.skills.list(),
      milestones: await repos.milestones.list(),
      lists: await repos.readingLists.list(),
      categories: (await repos.categories.list()).filter((c) => c.type === 'resource'),
      skillLinks: await db.resourceSkills.where('resourceId').equals(id).toArray(),
      milestoneLinks: await db.resourceMilestones.where('resourceId').equals(id).toArray(),
      listItems: await db.readingListItems.where('resourceId').equals(id).toArray(),
    }),
    [id],
  )
  const [draft, setDraft] = useState<Draft | null>(null)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [note, setNote] = useState('')

  const r = data?.resource
  const [draftId, setDraftId] = useState<string>()
  if (draftId !== r?.id) {
    setDraftId(r?.id)
    if (r)
      setDraft({
        title: r.title,
        description: r.description,
        type: r.type,
        url: r.url,
        difficulty: r.difficulty,
        status: r.status,
        categoryId: r.categoryId,
        rating: r.rating,
        progressPct: r.progressPct,
        bookmarked: r.bookmarked,
      })
  }

  if (!data) return null
  if (!r || !draft)
    return (
      <Card>
        <p className="text-muted">This resource is not available. It may be in Trash.</p>
      </Card>
    )

  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => {
    setDraft({ ...draft, [k]: v })
    setMessage('')
    setError('')
  }
  const active = <T extends { deletedAt: string | null }>(rows: T[]) => rows.filter((x) => x.deletedAt === null)

  async function save() {
    if (!draft!.title.trim()) return setError('Title cannot be empty.')
    if (draft!.url.trim() && !isHttpUrl(draft!.url.trim()))
      return setError('The link must start with http:// or https://.')
    const done = draft!.status === 'completed'
    await repos.resources.update(id, {
      ...draft!,
      title: draft!.title.trim(),
      url: draft!.url.trim(),
      progressPct: done ? 100 : draft!.progressPct,
    })
    setMessage('Saved')
  }

  const skillIds = active(data.skillLinks).map((l) => l.skillId)
  const milestoneIds = active(data.milestoneLinks).map((l) => l.milestoneId)
  const listIds = active(data.listItems).map((l) => l.listId)
  const toggle = (list: string[], v: string) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v])

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader
          title="Details"
          action={
            <Button
              variant="ghost"
              className="size-8! px-0!"
              aria-label="Move resource to Trash"
              onClick={async () => {
                await trash(repos.resources, id)
                navigate('/knowledge')
              }}
            >
              <Trash2 size={15} />
            </Button>
          }
        />
        <div className="space-y-3">
          <label className="block">
            <span className="label mb-1.5 block">Title</span>
            <input className={inputClass} value={draft.title} onChange={(e) => set('title', e.target.value)} />
          </label>
          <label className="block">
            <span className="label mb-1.5 block">Link</span>
            <input
              className={inputClass}
              value={draft.url}
              onChange={(e) => set('url', e.target.value)}
              placeholder="https://"
            />
          </label>
          {r.url && isHttpUrl(r.url) ? (
            <a
              href={r.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-sm text-accent-text underline"
            >
              Open resource <ExternalLink size={13} aria-hidden />
            </a>
          ) : null}
          <label className="block">
            <span className="label mb-1.5 block">Description</span>
            <textarea
              className={`${inputClass} h-20 py-2`}
              value={draft.description}
              onChange={(e) => set('description', e.target.value)}
            />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="label mb-1.5 block">Type</span>
              <select
                className={inputClass}
                value={draft.type}
                onChange={(e) => set('type', e.target.value as ResourceType)}
              >
                {Object.entries(TYPE_LABEL).map(([v, l]) => (
                  <option key={v} value={v}>
                    {l}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="label mb-1.5 block">Status</span>
              <select
                className={inputClass}
                value={draft.status}
                onChange={(e) => set('status', e.target.value as ResourceStatus)}
              >
                {Object.entries(STATUS_LABEL).map(([v, l]) => (
                  <option key={v} value={v}>
                    {l}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="label mb-1.5 block">Difficulty</span>
              <select
                className={inputClass}
                value={draft.difficulty}
                onChange={(e) => set('difficulty', e.target.value as Difficulty)}
              >
                <option value="beginner">Beginner</option>
                <option value="intermediate">Intermediate</option>
                <option value="advanced">Advanced</option>
              </select>
            </label>
            <label className="block">
              <span className="label mb-1.5 block">Category</span>
              <select
                className={inputClass}
                value={draft.categoryId ?? ''}
                onChange={(e) => set('categoryId', e.target.value || null)}
              >
                <option value="">None</option>
                {data.categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <label className="block">
            <span className="label mb-1.5 block">Progress ({draft.progressPct}%)</span>
            <input
              type="range"
              min={0}
              max={100}
              step={5}
              className="w-full"
              value={draft.progressPct}
              onChange={(e) => set('progressPct', Number(e.target.value))}
            />
          </label>
          <div role="group" aria-label="Rating" className="flex items-center gap-1">
            <span className="mr-2 text-sm text-muted">Rating</span>
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                aria-label={`${n} star${n > 1 ? 's' : ''}`}
                aria-pressed={draft.rating >= n}
                onClick={() => set('rating', draft.rating === n ? 0 : n)}
                className={draft.rating >= n ? 'text-accent-text' : 'text-muted'}
              >
                <Star size={18} fill={draft.rating >= n ? 'currentColor' : 'none'} />
              </button>
            ))}
          </div>
          {error ? (
            <p role="alert" className="text-sm text-danger">
              {error}
            </p>
          ) : null}
          <div className="flex items-center gap-3">
            <Button variant="primary" onClick={() => void save()}>
              Save changes
            </Button>
            {message ? (
              <span role="status" className="text-accent-text">
                {message}
              </span>
            ) : null}
          </div>
        </div>
      </Card>

      <Card>
        <CardHeader title="Linked skills" />
        {data.skills.length === 0 ? (
          <p className="text-muted">Add skills in Career to link them here.</p>
        ) : (
          <ul className="space-y-1">
            {data.skills.map((s) => (
              <li key={s.id}>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={skillIds.includes(s.id)}
                    onChange={() =>
                      void syncLinks({
                        rows: data.skillLinks,
                        targetOf: (l) => l.skillId,
                        wanted: toggle(skillIds, s.id),
                        create: (t) => repos.resourceSkills.create({ resourceId: id, skillId: t }),
                        softDelete: repos.resourceSkills.softDelete,
                        restore: repos.resourceSkills.restore,
                      })
                    }
                  />{' '}
                  {s.name}
                </label>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card>
        <CardHeader title="Linked milestones" />
        {data.milestones.length === 0 ? (
          <p className="text-muted">Add milestones in the Career roadmap to link them here.</p>
        ) : (
          <ul className="space-y-1">
            {data.milestones.map((m) => (
              <li key={m.id}>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={milestoneIds.includes(m.id)}
                    onChange={() =>
                      void syncLinks({
                        rows: data.milestoneLinks,
                        targetOf: (l) => l.milestoneId,
                        wanted: toggle(milestoneIds, m.id),
                        create: (t) => repos.resourceMilestones.create({ resourceId: id, milestoneId: t }),
                        softDelete: repos.resourceMilestones.softDelete,
                        restore: repos.resourceMilestones.restore,
                      })
                    }
                  />{' '}
                  {m.title}
                </label>
              </li>
            ))}
          </ul>
        )}
      </Card>

      {data.lists.length ? (
        <Card>
          <CardHeader title="Reading lists" />
          <ul className="space-y-1">
            {data.lists.map((l) => (
              <li key={l.id}>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={listIds.includes(l.id)}
                    onChange={() =>
                      void syncLinks({
                        rows: data.listItems,
                        targetOf: (i) => i.listId,
                        wanted: toggle(listIds, l.id),
                        create: (t) =>
                          repos.readingListItems.create({ listId: t, resourceId: id, position: Date.now() }),
                        softDelete: repos.readingListItems.softDelete,
                        restore: repos.readingListItems.restore,
                      })
                    }
                  />{' '}
                  {l.name}
                </label>
              </li>
            ))}
          </ul>
        </Card>
      ) : null}

      <Card>
        <CardHeader title="Notes" />
        <form
          className="space-y-2"
          onSubmit={async (e) => {
            e.preventDefault()
            if (note.trim()) {
              await repos.resourceNotes.create({ resourceId: id, content: note.trim() })
              setNote('')
            }
          }}
        >
          <textarea
            className={`${inputClass} h-20 py-2`}
            aria-label="New note"
            placeholder="What did you learn?"
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
          <Button type="submit">Add note</Button>
        </form>
        <ul className="mt-4 space-y-2">
          {active(data.notes).map((n) => (
            <li key={n.id} className="flex items-start gap-2 rounded-lg border border-line p-3">
              <p className="min-w-0 flex-1 whitespace-pre-wrap">{n.content}</p>
              <button
                type="button"
                aria-label="Move note to Trash"
                className="text-muted hover:text-danger"
                onClick={() => void trash(repos.resourceNotes, n.id)}
              >
                <Trash2 size={14} />
              </button>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  )
}
