import type { Match, Profile, Task } from './model.ts'

// У каждой учебной пробы есть самостоятельный первый шаг на 15 минут.
export function recommend(profile: Profile, tasks: readonly Task[]): Match[] {
  return tasks
    .filter((task) => profile.interests.includes(task.field))
    .map((task): Match => {
      const matched = task.skills.filter((skill) => profile.skills.includes(skill))
      const compact = task.minutes > profile.minutes
      return {
        task,
        matched,
        compact,
        minutes: compact ? 15 : task.minutes,
        score: 2 * matched.length + (compact ? 0 : 1),
      }
    })
    .sort(
      (a, b) =>
        b.score - a.score ||
        profile.interests.indexOf(a.task.field) - profile.interests.indexOf(b.task.field),
    )
}
