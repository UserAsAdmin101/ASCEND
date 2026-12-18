import { describe, expect, it } from 'vitest'
import { suggestCompletedActivity } from '../../src/services/activityCapture'

describe('completed activity suggestions', () => {
  it('finds an explicit duration and clear fitness activity', () => {
    expect(suggestCompletedActivity(' I exercised for 30 minutes. ')).toEqual({
      title: 'I exercised',
      minutes: 30,
      category: 'Fitness',
    })
    expect(suggestCompletedActivity('Calisthenics workout 45min')).toMatchObject({
      minutes: 45,
      category: 'Calisthenics',
    })
  })

  it('does not infer from unknown or mixed categories or bare numbers', () => {
    expect(suggestCompletedActivity('Called Alex 30')).toEqual({
      title: 'Called Alex 30',
      minutes: null,
      category: null,
    })
    expect(suggestCompletedActivity('I did yoga and played guitar for 20 minutes')).toMatchObject({
      minutes: 20,
      category: null,
    })
    expect(suggestCompletedActivity('exercised for 9999 minutes').minutes).toBeNull()
  })
})
