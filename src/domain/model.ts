export const fields = ['tech', 'design', 'media', 'city', 'eco', 'business'] as const
export const skills = ['logic', 'draw', 'write', 'research', 'numbers', 'plan'] as const
export const times = [15, 30, 60] as const
export const steps = ['interests', 'skills', 'time'] as const
export const limit = 3

export type Field = (typeof fields)[number]
export type Skill = (typeof skills)[number]
export type Minutes = (typeof times)[number]
export type Step = (typeof steps)[number]
export type Language = 'ru' | 'kk'
export type Draft = {
  interests: Field[]
  // null — вопрос ещё не пройден, [] — осознанный выбор «пока не знаю».
  skills: Skill[] | null
  minutes: Minutes | null
}
export type Profile = { interests: Field[]; skills: Skill[]; minutes: Minutes }
export type Session = { language: Language; draft: Draft | null; profile: Profile | null }

export interface Task {
  id: string
  field: Field
  skills: readonly Skill[]
  minutes: Minutes
  mode: 'demo'
  content: Record<
    Language,
    {
      title: string
      role: string
      start: string
      extra?: string
      result: string
    }
  >
}
export type Match = {
  task: Task
  matched: Skill[]
  minutes: Minutes
  compact: boolean
  score: number
}

export function emptyDraft(): Draft {
  return { interests: [], skills: null, minutes: null }
}

export function nextStep(draft: Draft): Step {
  if (!draft.interests.length) return 'interests'
  return draft.skills === null ? 'skills' : 'time'
}

export function toggle<T>(items: T[], value: T): T[] {
  if (items.includes(value)) return items.filter((item) => item !== value)
  return items.length < limit ? [...items, value] : items
}

export function complete(draft: Draft): Profile | null {
  const { interests, skills, minutes } = draft
  if (!interests.length || skills === null || minutes === null) return null
  return { interests, skills, minutes }
}
