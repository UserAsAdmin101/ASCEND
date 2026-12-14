import { describe, expect, it } from 'vitest'
import type { PlannedMission } from '../../src/lib/journalTasks'
import { journalTasks, taskFromLine, withoutPlanned } from '../../src/lib/journalTasks'

describe('a line that reads like work', () => {
  it('takes a bullet, with the marker removed', () => {
    expect(taskFromLine('- Pay the electricity bill')).toBe('Pay the electricity bill')
    expect(taskFromLine('* Read chapter 4')).toBe('Read chapter 4')
    expect(taskFromLine('2) Send the invoice')).toBe('Send the invoice')
  })

  it('takes an intention and keeps only the action', () => {
    expect(taskFromLine('I need to finish the CSS chapter')).toBe('Finish the CSS chapter')
    expect(taskFromLine('I should call the bank.')).toBe('Call the bank')
    expect(taskFromLine('Tomorrow I will write the summary')).toBe('Write the summary')
  })

  it('leaves a question, a short fragment and plain text alone', () => {
    expect(taskFromLine('Should I take the course?')).toBeNull()
    expect(taskFromLine('should')).toBeNull()
    expect(taskFromLine('A good day overall.')).toBeNull()
    expect(taskFromLine('30 minutes of study')).toBeNull()
    expect(taskFromLine('')).toBeNull()
  })

  it('does not treat a longer word as a cue', () => {
    expect(taskFromLine('My shoulder hurts')).toBeNull()
  })

  it('shortens a long line at a word and marks the cut', () => {
    const line = `I need to ${'write '.repeat(40).trim()}`
    const task = taskFromLine(line)
    expect(task?.length).toBeLessThanOrEqual(101)
    expect(task?.endsWith('…')).toBe(true)
  })
})

describe('a whole entry', () => {
  it('finds tasks across lines and sentences, in writing order', () => {
    const entry = [
      'Today went well. I need to review the subnet notes.',
      '',
      '- Pay the electricity bill',
      'Feeling tired but fine.',
      '3) Book the exam slot',
    ].join('\n')
    expect(journalTasks(entry)).toEqual(['Review the subnet notes', 'Pay the electricity bill', 'Book the exam slot'])
  })

  it('repeats nothing', () => {
    expect(journalTasks('- Read chapter 4\n- read chapter 4\nI need to read chapter 4')).toEqual(['Read chapter 4'])
  })

  it('stops at five', () => {
    const entry = [
      '- one task here',
      '- two task here',
      '- three task here',
      '- four task here',
      '- five task here',
      '- six task here',
    ].join('\n')
    expect(journalTasks(entry)).toHaveLength(5)
  })

  it('returns nothing for an entry with no work in it', () => {
    expect(journalTasks('A calm day. Nothing to do, and that was good.')).toEqual([])
  })
})

const mission = (title: string, patch: Partial<PlannedMission> = {}): PlannedMission => ({
  title,
  scheduledDate: '2026-12-14',
  status: 'planned',
  deletedAt: null,
  ...patch,
})

describe('a task that is already planned', () => {
  it('is not offered again on the same day', () => {
    expect(withoutPlanned(['Pay the bill'], [mission('Pay the bill')], '2026-12-14')).toEqual([])
  })

  it('is matched whatever the case, spacing or final full stop', () => {
    const tasks = ['Send the invoice']
    expect(withoutPlanned(tasks, [mission('  send   the invoice.')], '2026-12-14')).toEqual([])
  })

  it('is kept when the mission is for another day, completed or in the Trash', () => {
    const tasks = ['Pay the bill']
    expect(withoutPlanned(tasks, [mission('Pay the bill', { scheduledDate: '2026-12-15' })], '2026-12-14')).toEqual(
      tasks,
    )
    expect(withoutPlanned(tasks, [mission('Pay the bill', { status: 'completed' })], '2026-12-14')).toEqual(tasks)
    expect(
      withoutPlanned(tasks, [mission('Pay the bill', { deletedAt: '2026-12-14T10:00:00Z' })], '2026-12-14'),
    ).toEqual(tasks)
  })

  it('leaves the other tasks of the entry alone', () => {
    expect(withoutPlanned(['Pay the bill', 'Book the exam'], [mission('Pay the bill')], '2026-12-14')).toEqual([
      'Book the exam',
    ])
  })
})
