import { useEffect, useRef } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useLiveQuery } from 'dexie-react-hooks'
import { z } from 'zod'
import { X } from 'lucide-react'
import { Button, IconButton, inputClass } from '../../components/ui/Button'
import { repos } from '../../database/repositories'
import { useSetting } from '../../hooks/useSetting'
import { todayIn } from '../../lib/dates'
import { DEFAULT_MISSION_SIZE, defaultEstimateFor, type MissionSize } from '../../services/planning'
import { useUi } from '../../stores/ui'

const schema = z.object({
  title: z.string().trim().min(1, 'Enter a title for the mission').max(120, 'Keep the title under 120 characters'),
  scheduledDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Choose a date'),
  estimateMin: z.string(),
  priority: z.enum(['low', 'medium', 'high']),
  categoryId: z.string(),
  skillId: z.string(),
  strategicGoalId: z.string(),
})
type FormValues = z.infer<typeof schema>

const ESTIMATES = ['15', '20', '30', '45', '60', '90', '120']

export function QuickAddDialog() {
  const open = useUi((s) => s.quickAddOpen)
  const close = useUi((s) => s.closeQuickAdd)
  const ref = useRef<HTMLDialogElement>(null)
  const [tz] = useSetting('timezone', 'Asia/Kolkata')
  const [missionSize] = useSetting<MissionSize>('missionSize', DEFAULT_MISSION_SIZE)
  const defaultEstimate = String(defaultEstimateFor(missionSize))
  const categories = useLiveQuery(async () => (await repos.categories.list()).filter((c) => c.type === 'mission'), [])
  const skills = useLiveQuery(() => repos.skills.list(), [])
  const goals = useLiveQuery(() => repos.strategicGoals.list(), [])

  const {
    register,
    handleSubmit,
    reset,
    setFocus,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      title: '',
      scheduledDate: todayIn(tz),
      estimateMin: defaultEstimate,
      priority: 'medium',
      categoryId: '',
      skillId: '',
      strategicGoalId: '',
    },
  })

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) {
      reset({
        title: '',
        scheduledDate: todayIn(tz),
        estimateMin: defaultEstimate,
        priority: 'medium',
        categoryId: '',
        skillId: '',
        strategicGoalId: '',
      })
      dialog.showModal()
      setFocus('title')
    }
    if (!open && dialog.open) dialog.close()
  }, [open, reset, setFocus, tz, defaultEstimate])

  const submit = handleSubmit(async (values) => {
    await repos.missions.create({
      title: values.title,
      description: '',
      categoryId: values.categoryId || null,
      skillId: values.skillId || null,
      templateId: null,
      strategicGoalId: values.strategicGoalId || null,
      scheduledDate: values.scheduledDate,
      status: 'planned',
      priority: values.priority,
      estimateMin: values.estimateMin ? Number(values.estimateMin) : null,
      actualMin: 0,
      completionNotes: '',
      completedAt: null,
    })
    close()
  })

  return (
    <dialog
      ref={ref}
      onClose={close}
      aria-labelledby="quick-add-title"
      className="modal m-auto w-[min(520px,calc(100vw-28px))]"
    >
      <div className="modal-head">
        <span id="quick-add-title">Add mission</span>
        <IconButton aria-label="Close" onClick={close}>
          <X size={14} />
        </IconButton>
      </div>
      <form onSubmit={submit} className="modal-body flex flex-col gap-4" noValidate>
        <label className="block">
          <span className="label mb-1.5 block">Title</span>
          <input
            className={inputClass}
            {...register('title')}
            aria-invalid={!!errors.title}
            placeholder="Subnetting practice, 10 problems"
          />
          {errors.title ? (
            <span role="alert" className="mt-1 block text-xs text-danger">
              {errors.title.message}
            </span>
          ) : null}
        </label>

        <div className="grid grid-cols-2 gap-4">
          <label className="block">
            <span className="label mb-1.5 block">Date</span>
            <input type="date" className={inputClass} {...register('scheduledDate')} />
            {errors.scheduledDate ? (
              <span role="alert" className="mt-1 block text-xs text-danger">
                {errors.scheduledDate.message}
              </span>
            ) : null}
          </label>
          <label className="block">
            <span className="label mb-1.5 block">Estimate</span>
            <select className={inputClass} {...register('estimateMin')}>
              <option value="">No estimate</option>
              {ESTIMATES.map((m) => (
                <option key={m} value={m}>
                  {m} min
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="label mb-1.5 block">Priority</span>
            <select className={inputClass} {...register('priority')}>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>
          </label>
          <label className="block">
            <span className="label mb-1.5 block">Category</span>
            <select className={inputClass} {...register('categoryId')}>
              <option value="">None</option>
              {categories?.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
        </div>

        <label className="block">
          <span className="label mb-1.5 block">Skill (optional)</span>
          <select className={inputClass} {...register('skillId')}>
            <option value="">None</option>
            {skills?.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </label>

        <label className="block">
          <span className="label mb-1.5 block">Life goal (optional)</span>
          <select className={inputClass} {...register('strategicGoalId')}>
            <option value="">None</option>
            {goals?.map((g) => (
              <option key={g.id} value={g.id}>
                {g.title}
              </option>
            ))}
          </select>
        </label>

        <p className="-mt-2 text-xs text-muted">
          Skill and life goal are optional. Leave them empty for small administrative tasks.
        </p>

        <div className="mt-2 flex justify-end gap-2">
          <Button variant="ghost" onClick={close}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" disabled={isSubmitting}>
            Add mission
          </Button>
        </div>
      </form>
    </dialog>
  )
}
