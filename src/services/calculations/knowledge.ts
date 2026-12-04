import type { ReadingListItem, Resource, ResourceSkill, ResourceStatus, ResourceType } from '../../database/schema'

export const TYPE_LABEL: Record<ResourceType, string> = {
  website: 'Website',
  video: 'Video',
  course: 'Course',
  documentation: 'Documentation',
  pdf: 'PDF',
  book: 'Book',
  note: 'Note',
  exercise: 'Exercise',
  repository: 'Repository',
}
export const STATUS_LABEL: Record<ResourceStatus, string> = {
  to_learn: 'To learn',
  in_progress: 'In progress',
  completed: 'Completed',
  archived: 'Archived',
}

export interface ResourceFilter {
  query: string
  type: ResourceType | 'all'
  /** "open" hides archived items. */
  status: ResourceStatus | 'all' | 'open'
  skillId: string
  categoryId: string
  bookmarkedOnly: boolean
  listId: string
}

export const EMPTY_FILTER: ResourceFilter = {
  query: '',
  type: 'all',
  status: 'open',
  skillId: '',
  categoryId: '',
  bookmarkedOnly: false,
  listId: '',
}

export function filterResources(
  resources: Resource[],
  f: ResourceFilter,
  links: { skillLinks: ResourceSkill[]; listItems: ReadingListItem[] },
): Resource[] {
  const q = f.query.trim().toLowerCase()
  const skillIds = new Set(
    links.skillLinks.filter((l) => l.deletedAt === null && l.skillId === f.skillId).map((l) => l.resourceId),
  )
  const listIds = new Set(
    links.listItems.filter((l) => l.deletedAt === null && l.listId === f.listId).map((l) => l.resourceId),
  )
  return resources.filter((r) => {
    if (r.deletedAt !== null) return false
    if (q && !r.title.toLowerCase().includes(q)) return false
    if (f.type !== 'all' && r.type !== f.type) return false
    if (f.status === 'open' ? r.status === 'archived' : f.status !== 'all' && r.status !== f.status) return false
    if (f.categoryId && r.categoryId !== f.categoryId) return false
    if (f.bookmarkedOnly && !r.bookmarked) return false
    if (f.skillId && !skillIds.has(r.id)) return false
    if (f.listId && !listIds.has(r.id)) return false
    return true
  })
}

export type ResourceSort = 'recent' | 'status' | 'title' | 'rating'
const STATUS_ORDER: Record<ResourceStatus, number> = { in_progress: 0, to_learn: 1, completed: 2, archived: 3 }

export function sortResources(resources: Resource[], sort: ResourceSort): Resource[] {
  const list = [...resources]
  if (sort === 'recent') return list.sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  if (sort === 'status')
    return list.sort((a, b) => STATUS_ORDER[a.status] - STATUS_ORDER[b.status] || a.title.localeCompare(b.title))
  if (sort === 'rating') return list.sort((a, b) => b.rating - a.rating || a.title.localeCompare(b.title))
  return list.sort((a, b) => a.title.localeCompare(b.title))
}
