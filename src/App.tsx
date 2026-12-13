import { useEffect, useLayoutEffect, useState } from 'react'
import notices from '../docs/THIRD-PARTY.txt?raw'
import { copy } from './data/copy'
import { emptyDraft, nextStep } from './domain/model'
import type { Draft, Session, Task } from './domain/model'
import { parseRoute, sectionUrl, stepUrl } from './domain/routes'
import { load, persist } from './domain/storage'
import { Header, Logo } from './components/Header'
import { ProfilePanel, TaskPanel } from './components/Panels'
import { LanguageContext, Modal } from './components/Shared'
import { Home } from './pages/Home'
import { Onboarding } from './pages/Onboarding'
import { Results } from './pages/Results'

type Panel = 'demo' | 'profile' | { task: Task; compact: boolean } | null

export default function App() {
  const [session, setSession] = useState(load)
  const [local, setLocal] = useState(true)
  const [hash, setHash] = useState(window.location.hash)
  const [panel, setPanel] = useState<Panel>(null)
  const { draft, profile, language } = session
  const t = copy[language]
  const page = parseRoute(hash, session)
  const section = page.kind === 'home' ? page.section : undefined
  const url =
    page.kind === 'home'
      ? sectionUrl(page.section)
      : page.kind === 'results'
        ? '#/results'
        : stepUrl(page.step)
  const heading = page.kind === 'home' ? t.title : page.kind === 'results' ? t.summary : t.wizard

  useEffect(() => {
    setLocal(persist(session))
  }, [session])
  useEffect(() => {
    document.documentElement.lang = language
    document.title = 'QADAM · ' + heading
  }, [language, heading])

  useEffect(() => {
    function sync() {
      setHash(window.location.hash)
      setPanel(null)
    }
    // Повторное нажатие той же ссылки тоже возвращает к нужному разделу.
    function sameAnchor(event: MouseEvent) {
      if (!(event.target instanceof Element)) return
      const link = event.target.closest('a')
      if (link && link.hash === window.location.hash && link.hash) {
        const page = link.hash.slice(2) || 'home'
        document.getElementById(page)?.scrollIntoView()
      }
    }
    window.addEventListener('hashchange', sync)
    document.addEventListener('click', sameAnchor)
    return () => {
      window.removeEventListener('hashchange', sync)
      document.removeEventListener('click', sameAnchor)
    }
  }, [])
  useLayoutEffect(() => {
    if (hash !== url && window.location.hash === hash && hash) {
      history.replaceState(null, '', url)
      setHash(url)
    }
    const target = document.getElementById(section ?? 'main')
    if (section && section !== 'home') target?.scrollIntoView()
    else window.scrollTo(0, 0)
    document.getElementById('main')?.focus({ preventScroll: true })
  }, [url, section, hash])

  function change(patch: Partial<Session>) {
    setSession((prev) => ({ ...prev, ...patch }))
  }
  function navigate(to: string) {
    setPanel(null)
    setHash(to)
    window.location.hash = to
  }
  function edit() {
    const value: Draft = draft ?? profile ?? emptyDraft()
    if (!draft) change({ draft: value })
    navigate(stepUrl(draft ? nextStep(draft) : 'interests'))
  }
  function start() {
    if (draft || !profile) edit()
    else navigate('#/results')
  }
  function erase() {
    change({ profile: null, draft: null })
    navigate('#/')
  }
  const close = () => setPanel(null)
  const view = (task: Task, compact = false) => setPanel({ task, compact })

  return (
    <LanguageContext.Provider value={language}>
      <a
        href="#main"
        className="skip"
        onClick={(e) => {
          e.preventDefault()
          document.getElementById('main')?.focus()
        }}
      >
        {t.skip}
      </a>
      <Header
        active={section}
        setLanguage={(language) => change({ language })}
        profile={() => setPanel('profile')}
        demo={() => setPanel('demo')}
      />
      {!local && (
        <p role="alert" className="bg-amber-50 text-amber-950 p-3 text-center text-sm">
          {t.noStorage}
        </p>
      )}
      <main id="main" tabIndex={-1}>
        {page.kind === 'home' && (
          <Home action={draft ? t.resume : profile ? t.summary : t.pick} start={start} view={view} />
        )}
        {page.kind === 'onboarding' && (
          <Onboarding
            step={page.step}
            local={local}
            draft={draft ?? profile ?? emptyDraft()}
            update={(draft) => change({ draft })}
            finish={(profile) => {
              change({ profile, draft: null })
              navigate('#/results')
            }}
          />
        )}
        {page.kind === 'results' && profile && <Results profile={profile} edit={edit} view={view} />}
      </main>
      <footer>
        <div className="shell flex flex-wrap items-center justify-between gap-4 py-7">
          <Logo />
          <button
            className="text-sm font-semibold text-muted hover:text-brand"
            onClick={() => setPanel('demo')}
          >
            {t.demoTitle} · {t.test}
          </button>
        </div>
      </footer>
      {panel === 'demo' && (
        <Modal title={t.demoTitle} close={close}>
          <p className="leading-relaxed text-muted">{t.demoInfo}</p>
          <p className="leading-relaxed text-muted mt-4">{local ? t.onDevice : t.noStorage}</p>
          <details className="border-none">
            <summary className="text-base text-brand">{t.licenses}</summary>
            <pre lang="en" className="whitespace-pre-wrap break-words text-sm">
              {notices}
            </pre>
          </details>
        </Modal>
      )}
      {panel === 'profile' && (
        <ProfilePanel session={session} close={close} start={edit} erase={erase} local={local} />
      )}
      {panel && typeof panel === 'object' && <TaskPanel {...panel} close={close} />}
    </LanguageContext.Provider>
  )
}
