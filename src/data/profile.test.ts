import { describe, expect, it } from 'vitest'
import { cleanNickname, defaultProfile, parseProfile, readProfile, recordRun, STORAGE_KEY, writeProfile, type Run } from './profile'

function makeRun(value: number, score = value): Run {
  return { id: `run-${value}`, nickname: 'Bae', score, gems: value, seconds: 5, endedAt: value }
}

describe('local profile', () => {
  it.each([null, '{broken', '42', '[]', '{"version":99}'])('handles invalid stored data %s', (value) => {
    expect(parseProfile(value)).toEqual(defaultProfile())
  })

  it('recovers valid records and settings from partially malformed data', () => {
    const run = makeRun(1)
    const data = parseProfile(JSON.stringify({ settings: { nickname: '  Alex  ', sound: 0 }, history: [run, null, { ...run, score: -4 }, run] }))
    expect(data.settings).toEqual({ nickname: 'Alex', sound: true })
    expect(data.history).toEqual([run])
    expect(data.leaderboard).toEqual([run])
  })

  it('keeps the latest 30 unique runs and the all-time top 10', () => {
    let profile = recordRun(defaultProfile(), makeRun(0, 999))
    for (let index = 1; index <= 42; index++) profile = recordRun(profile, makeRun(index))
    profile = recordRun(profile, makeRun(42))
    expect(profile.history.map(({ gems }) => gems)).toEqual(Array.from({ length: 30 }, (_, index) => 42 - index))
    expect(profile.leaderboard.map(({ score }) => score)).toEqual([999, 42, 41, 40, 39, 38, 37, 36, 35, 34])
    expect(parseProfile(JSON.stringify(profile))).toEqual(profile)
  })

  it('stores and reloads data under the profile key', () => {
    const data = new Map<string, string>()
    const storage = { getItem: (key: string) => data.get(key) ?? null, setItem: (key: string, value: string) => { data.set(key, value) } }
    const profile = recordRun(defaultProfile(), makeRun(1))
    expect(writeProfile(profile, storage)).toBe(true)
    expect(data.has(STORAGE_KEY)).toBe(true)
    expect(readProfile(storage)).toEqual(profile)
  })

  it('handles blocked storage and limits nickname length in Unicode code points', () => {
    const blocked = () => { throw new Error('Storage blocked') }
    expect(readProfile({ getItem: blocked })).toEqual(defaultProfile())
    expect(writeProfile(defaultProfile(), { setItem: blocked })).toBe(false)
    expect(cleanNickname('  ')).toBe('Runner')
    expect(cleanNickname('🏃'.repeat(25))).toBe('🏃'.repeat(20))
  })
})
