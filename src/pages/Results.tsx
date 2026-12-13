import { Check, PenLine, Sparkles } from 'lucide-react'
import type { Match, Profile, Task } from '../domain/model'
import { recommend } from '../domain/match'
import { examples } from '../data/tasks'
import { Art, Duration, TestLabel, useCopy } from '../components/Shared'

interface Props {
  profile: Profile
  edit: () => void
  view: (task: Task, compact: boolean) => void
}

function Reasons({ match }: { match: Match }) {
  const { t } = useCopy()
  const reasons = [
    t.byInterest + ' — ' + t.fields[match.task.field],
    match.matched.length
      ? t.bySkill + ' — ' + match.matched.map((skill) => t.abilities[skill].toLowerCase()).join(', ')
      : '',
    (match.compact ? t.short : t.long) + ' · ' + match.minutes + ' ' + t.min,
  ]
  return (
    <ul className="space-y-1.5 mt-2 mb-5 text-muted">
      {reasons.filter(Boolean).map((text) => (
        <li key={text} className="flex items-start gap-2">
          <Check size={18} className="mt-1 text-mint shrink-0" />
          {text}
        </li>
      ))}
    </ul>
  )
}

export function Results({ profile, edit, view }: Props) {
  const { t, language } = useCopy()
  const matches = recommend(profile, examples)
  return (
    <div className="page-bg">
      <section className="results">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="inline-flex items-center gap-2 text-brand font-bold">
            <Sparkles size={20} />
            {t.summary}
          </span>
          <button className="text-button text-brand" onClick={edit}>
            <PenLine size={17} />
            {t.change}
          </button>
        </div>
        <h1 className="page-heading">{t.results}</h1>
        <p className="text-muted mt-3 mb-6">
          <TestLabel /> <span className="text-sm">{t.demoInfo}</span>
        </p>
        {matches.map((match) => {
          const { task, compact, minutes } = match
          const content = task.content[language]
          return (
            <article className="page-card result-card enter" key={task.id}>
              <div className={'result-art ' + task.field}>
                <Art field={task.field} />
              </div>
              <div>
                <div className="text-muted flex gap-3 items-center flex-wrap text-sm font-bold">
                  {content.role}
                  <Duration minutes={minutes} />
                </div>
                <h2 className="mt-2 mb-5 font-extrabold tracking-tight text-2xl">{content.title}</h2>
                <h3 className="font-bold">{t.why}</h3>
                <Reasons match={match} />
                <button className="btn primary" onClick={() => view(task, compact)}>
                  {t.open}
                </button>
              </div>
            </article>
          )
        })}
        <a href="#/tasks" className="text-button text-brand mt-6">
          {t.examplesLink}
        </a>
      </section>
    </div>
  )
}
