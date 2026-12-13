import { emptyDraft, nextStep, steps } from './model.ts'
import type { Session, Step } from './model.ts'

export const sections = ['home', 'tasks', 'how', 'questions'] as const
export type Section = (typeof sections)[number]
export type Page =
  | { kind: 'home'; section: Section }
  | { kind: 'onboarding'; step: Step }
  | { kind: 'results' }

export const sectionUrl = (key: Section) => (key === 'home' ? '#/' : '#/' + key)
export const stepUrl = (value: Step) => '#/onboarding/' + value

export function parseRoute(hash: string, session: Session): Page {
  const section = sections.find((key) => sectionUrl(key) === hash)
  if (hash === '#/results' && session.profile) return { kind: 'results' }
  const requested = steps.find((step) => stepUrl(step) === hash)
  if (requested || hash === '#/results' || hash === '#/onboarding') {
    const furthest = nextStep(session.draft ?? session.profile ?? emptyDraft())
    const step = requested && steps.indexOf(requested) < steps.indexOf(furthest) ? requested : furthest
    return { kind: 'onboarding', step }
  }
  return { kind: 'home', section: section ?? 'home' }
}
