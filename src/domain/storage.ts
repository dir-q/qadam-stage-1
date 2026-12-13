import { complete, fields, limit, skills, times } from './model.ts'
import type { Draft, Session } from './model.ts'

// Здесь нет серверного адаптера. До его появления приложение всегда работает в демо.
export const mode = 'demo'
export const storageKey = 'qadam.' + mode + '.v1'
export const initial: Session = { language: 'ru', draft: null, profile: null }

function choices<T>(value: unknown, options: readonly T[]): value is T[] {
  return (
    Array.isArray(value) &&
    value.length <= limit &&
    new Set(value).size === value.length &&
    value.every((item) => options.includes(item))
  )
}

// Пересобираем объект из разрешённых значений. Неизвестные поля отбрасываем.
function parseDraft(input: unknown): Draft | null {
  if (!input || typeof input !== 'object') return null
  const { interests, skills: selected, minutes } = input as Partial<Draft>
  if (!choices(interests, fields)) return null
  if (selected !== null && !choices(selected, skills)) return null
  if (minutes !== null && (!minutes || !times.includes(minutes))) return null
  return { interests, skills: selected, minutes }
}

export function decode(raw: string | null): Session {
  if (!raw) return initial
  try {
    const value = JSON.parse(raw)
    const candidate = parseDraft(value.profile)
    return {
      language: value.language === 'kk' ? 'kk' : 'ru',
      draft: parseDraft(value.draft),
      profile: candidate && complete(candidate),
    }
  } catch {
    return initial
  }
}

export function load(): Session {
  try {
    return decode(window.localStorage.getItem(storageKey))
  } catch {
    return initial
  }
}

export function persist(session: Session): boolean {
  try {
    if (!session.draft && !session.profile && session.language === 'ru') {
      window.localStorage.removeItem(storageKey)
    } else {
      window.localStorage.setItem(storageKey, JSON.stringify(session))
    }
    return true
  } catch {
    return false
  }
}
