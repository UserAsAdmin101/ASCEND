import { useMemo, useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router'
import { useLiveQuery } from 'dexie-react-hooks'
import { Bookmark, Plus } from 'lucide-react'
import { Button, inputClass } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { PageHead } from '../../components/ui/PageHead'
import { EmptyState } from '../../components/ui/EmptyState'
import { Field, FormDialog } from '../../components/ui/FormDialog'
import { ProgressBar } from '../../components/ui/Progress'
import { repos } from '../../database/repositories'
import type { Difficulty, ResourceStatus, ResourceType } from '../../database/schema'
import {
  EMPTY_FILTER,
  STATUS_LABEL,
  TYPE_LABEL,
  filterResources,
  sortResources,
  type ResourceFilter,
  type ResourceSort,
} from '../../services/calculations/knowledge'
import { isHttpUrl } from '../../services/calculations/career'
import { ResourceDetail } from './ResourceDetail'

export function KnowledgePage() {
  const { resourceId } = useParams()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const [filter, setFilter] = useState<ResourceFilter>({ ...EMPTY_FILTER, skillId: params.get('skill') ?? '' })
  const [sort, setSort] = useState<ResourceSort>('recent')
  const [adding, setAdding] = useState(false)
  const [newList, setNewList] = useState('')
  const [title, setTitle] = useState('')
  const [type, setType] = useState<ResourceType>('website')
  const [url, setUrl] = useState('')
  const [difficulty, setDifficulty] = useState<Difficulty>('beginner')
  const [categoryId, setCategoryId] = useState('')

  const data = useLiveQuery(
    async () => ({
      resources: await repos.resources.list(),
      skills: await repos.skills.list(),
      categories: (await repos.categories.list()).filter((c) => c.type === 'resource'),
      lists: await repos.readingLists.list(),
      listItems: await repos.readingListItems.list(),
      skillLinks: await repos.resourceSkills.list(),
    }),
    [],
  )

  const shown = useMemo(
    () => (data ? sortResources(filterResources(data.resources, filter, data), sort) : []),
    [data, filter, sort],
  )
  if (!data) return null
  const set = <K extends keyof ResourceFilter>(k: K, v: ResourceFilter[K]) => setFilter({ ...filter, [k]: v })

  async function add() {
    if (!title.trim()) return 'Enter a title.'
    if (url.trim() && !isHttpUrl(url.trim()))
      return 'The link must start with http:// or https://. Leave it empty for books or local files.'
    const created = await repos.resources.create({
      title: title.trim(),
      description: '',
      type,
      url: url.trim(),
      categoryId: categoryId || null,
      difficulty,
      status: 'to_learn',
      rating: 0,
      bookmarked: false,
      progressPct: 0,
    })
    setTitle('')
    setUrl('')
    navigate(`/knowledge/${created.id}`)
  }

  return (
    <div>
      <PageHead
        index="IV"
        kicker="Library"
        title="Knowledge"
        meta={`${data.resources.length} resources · ${data.lists.length} reading lists`}
      />
      {/* Container queries: the sidebar takes 236px of the window, so viewport breakpoints squeeze this grid to nothing. */}
      <div className="@container">
        <div className="grid gap-5 border-t border-line pt-5 @min-[720px]:grid-cols-[210px_minmax(0,1fr)] @min-[1180px]:grid-cols-[210px_minmax(0,1fr)_340px]">
          <aside aria-label="Filters" className={`space-y-4 ${resourceId ? 'hidden @min-[720px]:block' : ''}`}>
            <input
              type="search"
              className={inputClass}
              aria-label="Search by title"
              placeholder="Search by title"
              value={filter.query}
              onChange={(e) => set('query', e.target.value)}
            />
            <div className="space-y-3">
              <Field label="Type">
                <select
                  className={inputClass}
                  value={filter.type}
                  onChange={(e) => set('type', e.target.value as ResourceFilter['type'])}
                >
                  <option value="all">All types</option>
                  {Object.entries(TYPE_LABEL).map(([v, l]) => (
                    <option key={v} value={v}>
                      {l}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Status">
                <select
                  className={inputClass}
                  value={filter.status}
                  onChange={(e) => set('status', e.target.value as ResourceFilter['status'])}
                >
                  <option value="open">Not archived</option>
                  <option value="all">Everything</option>
                  {Object.entries(STATUS_LABEL).map(([v, l]) => (
                    <option key={v} value={v}>
                      {l}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Skill">
                <select className={inputClass} value={filter.skillId} onChange={(e) => set('skillId', e.target.value)}>
                  <option value="">Any skill</option>
                  {data.skills.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Category">
                <select
                  className={inputClass}
                  value={filter.categoryId}
                  onChange={(e) => set('categoryId', e.target.value)}
                >
                  <option value="">Any category</option>
                  {data.categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </Field>
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={filter.bookmarkedOnly}
                  onChange={(e) => set('bookmarkedOnly', e.target.checked)}
                />{' '}
                Bookmarked only
              </label>
            </div>

            <div>
              <h2 className="mb-2 text-sm font-semibold">Reading lists</h2>
              <ul className="space-y-1">
                <li>
                  <button
                    type="button"
                    aria-pressed={filter.listId === ''}
                    onClick={() => set('listId', '')}
                    className={`w-full rounded-lg px-3 py-1.5 text-left text-sm ${filter.listId === '' ? 'bg-elevated' : 'text-muted hover:bg-elevated'}`}
                  >
                    All resources
                  </button>
                </li>
                {data.lists.map((l) => {
                  const n = data.listItems.filter((i) => i.listId === l.id && i.deletedAt === null).length
                  return (
                    <li key={l.id} className="flex items-center gap-1">
                      <button
                        type="button"
                        aria-pressed={filter.listId === l.id}
                        onClick={() => set('listId', l.id)}
                        className={`min-w-0 flex-1 truncate rounded-lg px-3 py-1.5 text-left text-sm ${filter.listId === l.id ? 'bg-elevated' : 'text-muted hover:bg-elevated'}`}
                      >
                        {l.name} <span className="num text-xs">({n})</span>
                      </button>
                    </li>
                  )
                })}
              </ul>
              <form
                className="mt-2 flex gap-2"
                onSubmit={async (e) => {
                  e.preventDefault()
                  if (newList.trim()) {
                    await repos.readingLists.create({ name: newList.trim(), description: '' })
                    setNewList('')
                  }
                }}
              >
                <input
                  className={inputClass}
                  aria-label="New reading list"
                  placeholder="New list"
                  value={newList}
                  onChange={(e) => setNewList(e.target.value)}
                  maxLength={60}
                />
                <Button type="submit" aria-label="Add reading list">
                  <Plus size={15} />
                </Button>
              </form>
            </div>
          </aside>

          <section
            aria-label="Resources"
            className={`min-w-0 space-y-3 ${resourceId ? 'hidden @min-[720px]:block' : ''}`}
          >
            <div className="flex flex-wrap items-center gap-3">
              <Button variant="primary" onClick={() => setAdding(true)}>
                <Plus size={15} aria-hidden /> Add resource
              </Button>
              <select
                aria-label="Sort"
                className={`${inputClass} w-44!`}
                value={sort}
                onChange={(e) => setSort(e.target.value as ResourceSort)}
              >
                <option value="recent">Recently added</option>
                <option value="status">Learning status</option>
                <option value="title">Title</option>
                <option value="rating">Rating</option>
              </select>
              <span className="num text-muted">
                {shown.length} of {data.resources.length}
              </span>
            </div>
            {data.resources.length === 0 ? (
              <Card>
                <EmptyState title="No resources yet">
                  Save links to courses, videos, docs, books and exercises, with your own notes. Only links and notes
                  are stored, never copied content.
                </EmptyState>
              </Card>
            ) : shown.length === 0 ? (
              <p className="text-muted">No resources match these filters.</p>
            ) : (
              <ul className="space-y-2">
                {shown.map((r) => (
                  <li key={r.id}>
                    <div
                      className={`lift flex items-start gap-3 border bg-surface p-4 ${resourceId === r.id ? 'border-fg shadow-[4px_4px_0_rgb(var(--ink-rgb)/0.09)]' : 'border-line'}`}
                    >
                      <button
                        type="button"
                        className="min-w-0 flex-1 text-left"
                        onClick={() => navigate(`/knowledge/${r.id}`)}
                      >
                        <p className="font-medium">{r.title}</p>
                        <p className="mt-1.5 flex flex-wrap items-center gap-1.5">
                          <span className="tag">{TYPE_LABEL[r.type]}</span>
                          <span className="tag tag-mute">{r.difficulty}</span>
                          <span
                            className={`tag ${r.status === 'completed' ? 'tag-green' : r.status === 'in_progress' ? 'tag-signal' : 'tag-mute'}`}
                          >
                            {STATUS_LABEL[r.status]}
                          </span>
                          {r.rating ? <span className="mono text-[10px]">{r.rating}/5</span> : null}
                        </p>
                        {r.progressPct > 0 && r.status !== 'completed' ? (
                          <div className="mt-2">
                            <ProgressBar value={r.progressPct} label={`${r.title} progress`} />
                          </div>
                        ) : null}
                      </button>
                      <button
                        type="button"
                        aria-pressed={r.bookmarked}
                        aria-label={`${r.bookmarked ? 'Remove bookmark from' : 'Bookmark'} ${r.title}`}
                        onClick={() => void repos.resources.update(r.id, { bookmarked: !r.bookmarked })}
                        className={`rounded-md p-1 ${r.bookmarked ? 'text-accent-text' : 'text-muted hover:text-fg'}`}
                      >
                        <Bookmark size={17} fill={r.bookmarked ? 'currentColor' : 'none'} />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <aside aria-label="Resource details" className={resourceId ? '' : 'hidden @min-[720px]:block'}>
            {resourceId ? (
              <div className="mb-3 @min-[720px]:hidden">
                <Button variant="ghost" onClick={() => navigate('/knowledge')}>
                  ← All resources
                </Button>
              </div>
            ) : null}
            {resourceId ? (
              <ResourceDetail key={resourceId} id={resourceId} />
            ) : (
              <Card>
                <p className="text-muted">
                  Select a resource to see its details, notes and links to skills and milestones.
                </p>
              </Card>
            )}
          </aside>

          <FormDialog
            open={adding}
            title="Add resource"
            submitLabel="Add resource"
            onClose={() => setAdding(false)}
            onSubmit={add}
          >
            <Field label="Title">
              <input className={inputClass} value={title} onChange={(e) => setTitle(e.target.value)} maxLength={160} />
            </Field>
            <Field label="Link (optional)">
              <input
                className={inputClass}
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://"
              />
            </Field>
            <div className="grid grid-cols-3 gap-4">
              <Field label="Type">
                <select className={inputClass} value={type} onChange={(e) => setType(e.target.value as ResourceType)}>
                  {Object.entries(TYPE_LABEL).map(([v, l]) => (
                    <option key={v} value={v}>
                      {l}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Difficulty">
                <select
                  className={inputClass}
                  value={difficulty}
                  onChange={(e) => setDifficulty(e.target.value as Difficulty)}
                >
                  <option value="beginner">Beginner</option>
                  <option value="intermediate">Intermediate</option>
                  <option value="advanced">Advanced</option>
                </select>
              </Field>
              <Field label="Category">
                <select className={inputClass} value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
                  <option value="">None</option>
                  {data.categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
          </FormDialog>
        </div>
      </div>
    </div>
  )
}

export type { ResourceStatus }
