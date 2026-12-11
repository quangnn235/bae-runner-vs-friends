import type { RunStats } from '../game/world'

export const STORAGE_KEY = 'bae-runner-and-friends:profile'
export const NICKNAME_LIMIT = 20
export const HISTORY_LIMIT = 30
export const LEADERBOARD_LIMIT = 10
const DEFAULT_NICKNAME = 'Runner'

export type Settings = { nickname: string; sound: boolean }
export type Run = RunStats & { id: string; nickname: string; endedAt: number }
export type Profile = { version: 1; settings: Settings; history: Run[]; leaderboard: Run[] }
type ReadStorage = Pick<Storage, 'getItem'>
type WriteStorage = Pick<Storage, 'setItem'>

export function cleanNickname(value: string) {
  return Array.from(value.replace(/\p{Cc}/gu, '').trim()).slice(0, NICKNAME_LIMIT).join('') || DEFAULT_NICKNAME
}

export function defaultProfile(): Profile {
  return { version: 1, settings: { nickname: DEFAULT_NICKNAME, sound: true }, history: [], leaderboard: [] }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function validNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= Number.MAX_SAFE_INTEGER
}

function parseRun(value: unknown): Run | undefined {
  if (!isRecord(value)) return undefined
  const { id, nickname, score, gems, seconds, endedAt } = value
  if (typeof id !== 'string' || !id || id.length > 80 || typeof nickname !== 'string' ||
      !validNumber(score) || !validNumber(gems) || !validNumber(seconds) ||
      !validNumber(endedAt) || endedAt > 8.64e15) return undefined

  return { id, nickname: cleanNickname(nickname), score: Math.floor(score), gems: Math.floor(gems), seconds, endedAt }
}

function parseRuns(values: unknown) {
  return Array.isArray(values) ? values.map(parseRun).filter((run) => run !== undefined) : []
}

function uniqueRuns(runs: Run[]) {
  return Array.from(new Map(runs.map((run) => [run.id, run])).values())
}

function rankRuns(runs: Run[]) {
  return uniqueRuns(runs)
    .sort((a, b) => b.score - a.score || b.gems - a.gems || a.endedAt - b.endedAt)
    .slice(0, LEADERBOARD_LIMIT)
}

export function parseProfile(raw: string | null): Profile {
  const defaults = defaultProfile()
  if (raw === null) return defaults
  try {
    const value: unknown = JSON.parse(raw)
    if (!isRecord(value) || (value.version !== undefined && value.version !== 1)) return defaults

    if (isRecord(value.settings)) {
      const { nickname, sound } = value.settings
      if (typeof nickname === 'string') defaults.settings.nickname = cleanNickname(nickname)
      if (typeof sound === 'boolean') defaults.settings.sound = sound
    }
    const history = uniqueRuns(parseRuns(value.history)).sort((a, b) => b.endedAt - a.endedAt)
    return {
      ...defaults,
      history: history.slice(0, HISTORY_LIMIT),
      leaderboard: rankRuns([...parseRuns(value.leaderboard), ...history]),
    }
  } catch {
    return defaults
  }
}

export function readProfile(storage?: ReadStorage) {
  try {
    return parseProfile((storage ?? window.localStorage).getItem(STORAGE_KEY))
  } catch {
    return defaultProfile()
  }
}

export function writeProfile(profile: Profile, storage?: WriteStorage) {
  try {
    (storage ?? window.localStorage).setItem(STORAGE_KEY, JSON.stringify(profile))
    return true
  } catch {
    return false
  }
}

export function recordRun(profile: Profile, run: Run): Profile {
  return {
    ...profile,
    history: uniqueRuns([run, ...profile.history]).sort((a, b) => b.endedAt - a.endedAt).slice(0, HISTORY_LIMIT),
    leaderboard: rankRuns([run, ...profile.leaderboard]),
  }
}

export function createRun(stats: RunStats, nickname: string): Run {
  const endedAt = Date.now()
  const id = globalThis.crypto?.randomUUID?.() ?? `${endedAt}-${Math.random().toString(36).slice(2)}`
  return { ...stats, id, nickname, endedAt }
}
