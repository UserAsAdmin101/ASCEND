import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Check, Pencil, Plus, Trash2 } from 'lucide-react'
import { Button, inputClass } from '../../components/ui/Button'
import { Card, CardHeader } from '../../components/ui/Card'
import { EmptyState } from '../../components/ui/EmptyState'
import { Field, FormDialog } from '../../components/ui/FormDialog'
import { repos } from '../../database/repositories'
import type { ContextItem, ContextKind } from '../../database/schema'
import { trash } from '../../lib/trash'
import {
  CONTEXT_KINDS,
  CONTEXT_SOURCES,
  addContextItem,
  confirmContextItem,
  editContextItem,
  suggestContextItems,
  type ContextSuggestion,
} from '../../services/contextProfile'

function SuggestionRow({
  suggestion,
  onAdd,
}: {
  suggestion: ContextSuggestion
  onAdd: (s: ContextSuggestion) => Promise<void>
}) {
  const kind = CONTEXT_KINDS.find((k) => k.id === suggestion.kind)!
  return (
    <li className="flex items-start gap-3 py-2">
      <div className="min-w-0 flex-1">
        <p className="font-medium">{suggestion.title}</p>
        <p className="text-xs text-muted">
          {kind.label} · {suggestion.detail}
        </p>
      </div>
      <Button onClick={() => void onAdd(suggestion)}>
        <Plus size={15} aria-hidden /> Add as {kind.label.toLowerCase()}
      </Button>
    </li>
  )
}

export function PersonalContext() {
  const items = useLiveQuery(() => repos.contextItems.list(), [])
  const goals = useLiveQuery(() => repos.strategicGoals.list(), [])
  const skills = useLiveQuery(() => repos.skills.list(), [])

  const [editing, setEditing] = useState<ContextItem | 'new' | null>(null)
  const [kind, setKind] = useState<ContextKind>('ambition')
  const [title, setTitle] = useState('')
  const [detail, setDetail] = useState('')
  const [showSuggestions, setShowSuggestions] = useState(false)

  const suggestions = showSuggestions ? suggestContextItems(goals ?? [], skills ?? [], items ?? []) : []

  function open(item: ContextItem | 'new') {
    const current = item === 'new' ? null : item
    setKind(current?.kind ?? 'ambition')
    setTitle(current?.title ?? '')
    setDetail(current?.detail ?? '')
    setEditing(item)
  }

  async function save() {
    if (!title.trim()) return 'Enter a short title.'
    if (editing === 'new') await addContextItem({ kind, title, detail })
    else if (editing) await editContextItem(editing.id, { kind, title, detail })
  }

  async function addSuggestion(s: ContextSuggestion) {
    await addContextItem({ kind: s.kind, title: s.title, detail: s.detail }, 'inferred')
  }

  return (
    <Card>
      <CardHeader
        title="Personal context"
        action={
          <Button onClick={() => open('new')}>
            <Plus size={15} aria-hidden /> Add item
          </Button>
        }
      />
      <p className="mb-3 text-muted">
        What ASCEND should know about your situation: ambitions, constraints, strengths and current responsibilities.
        You decide what is kept here. Suggested items come only from your life goals and skills, never from your journal
        or money records. You can inspect, edit or delete any item at any time.
      </p>
      {items && items.length === 0 ? (
        <EmptyState title="Nothing in your context yet">
          Add an ambition, constraint, strength or responsibility. You can also let ASCEND suggest a few from your life
          goals and skills.
        </EmptyState>
      ) : (
        <div className="space-y-4">
          {CONTEXT_KINDS.map((k) => {
            const list = (items ?? []).filter((i) => i.kind === k.id)
            if (list.length === 0) return null
            return (
              <section key={k.id} aria-label={k.label}>
                <h3 className="label mb-1">{k.label}</h3>
                <ul className="divide-y divide-line">
                  {list.map((item) => (
                    <li key={item.id} className="flex items-start gap-3 py-2">
                      <div className="min-w-0 flex-1">
                        <p className="flex flex-wrap items-center gap-2 font-medium">
                          <span>{item.title}</span>
                          <span
                            className={`rounded-md px-1.5 py-0.5 text-xs ${
                              item.confirmed ? 'bg-elevated text-accent-text' : 'border border-line text-muted'
                            }`}
                          >
                            {item.confirmed ? 'Confirmed' : 'Inferred · not confirmed'}
                          </span>
                        </p>
                        {item.detail ? <p className="mt-0.5 text-sm text-muted">{item.detail}</p> : null}
                        <p className="mt-1 text-xs text-muted">
                          {CONTEXT_SOURCES[item.source]} · added {item.createdAt.slice(0, 10)}
                          {item.confirmedAt ? ` · confirmed ${item.confirmedAt.slice(0, 10)}` : ''}
                        </p>
                      </div>
                      {item.confirmed ? null : (
                        <Button onClick={() => void confirmContextItem(item.id)}>
                          <Check size={15} aria-hidden /> Confirm
                        </Button>
                      )}
                      <Button
                        variant="ghost"
                        className="size-8! px-0!"
                        aria-label={`Edit ${item.title}`}
                        onClick={() => open(item)}
                      >
                        <Pencil size={15} />
                      </Button>
                      <Button
                        variant="ghost"
                        className="size-8! px-0!"
                        aria-label={`Move ${item.title} to Trash`}
                        onClick={() => void trash(repos.contextItems, item.id)}
                      >
                        <Trash2 size={15} />
                      </Button>
                    </li>
                  ))}
                </ul>
              </section>
            )
          })}
        </div>
      )}

      <div className="mt-4 border-t border-line pt-3">
        <Button variant="ghost" onClick={() => setShowSuggestions((v) => !v)} aria-expanded={showSuggestions}>
          {showSuggestions ? 'Hide suggestions' : 'Suggest from my goals and skills'}
        </Button>
        {showSuggestions ? (
          suggestions.length === 0 ? (
            <p className="mt-2 text-xs text-muted">
              Nothing new to suggest from your active life goals and skills at level 4 or higher.
            </p>
          ) : (
            <>
              <ul className="mt-2 divide-y divide-line">
                {suggestions.map((s) => (
                  <SuggestionRow key={`${s.kind}-${s.title}`} suggestion={s} onAdd={addSuggestion} />
                ))}
              </ul>
              <p className="mt-2 text-xs text-muted">
                Suggestions are not saved until you add them. Added suggestions stay marked as inferred until you
                confirm them.
              </p>
            </>
          )
        ) : null}
      </div>

      <FormDialog
        open={editing !== null}
        title={editing === 'new' ? 'Add context item' : 'Edit context item'}
        submitLabel={editing === 'new' ? 'Add item' : 'Save changes'}
        onClose={() => setEditing(null)}
        onSubmit={save}
      >
        <Field label="Kind">
          <select className={inputClass} value={kind} onChange={(e) => setKind(e.target.value as ContextKind)}>
            {CONTEXT_KINDS.map((k) => (
              <option key={k.id} value={k.id}>
                {k.label} — {k.hint}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Title">
          <input className={inputClass} value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} />
        </Field>
        <Field label="Detail (optional)">
          <textarea
            className={`${inputClass} h-20 py-2`}
            value={detail}
            onChange={(e) => setDetail(e.target.value)}
            maxLength={500}
          />
        </Field>
      </FormDialog>
    </Card>
  )
}
