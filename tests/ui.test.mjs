// Запускаем собранный интерфейс в DOM. Для геометрии и скорости нужен отдельный тест на телефоне.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { setTimeout as sleep } from 'node:timers/promises'
import { JSDOM, VirtualConsole } from 'jsdom'
import { storageKey } from '../src/domain/storage.ts'

function mount(t, { hash = '', saved, blocked = false } = {}) {
  const folder = process.env.OFFLINE === '1' ? 'offline' : 'dist'
  const documentText = readFileSync(folder + '/index.html', 'utf8')
  const errors = []
  const console = new VirtualConsole()
  console.on('jsdomError', (error) => errors.push(error.message))
  console.on('error', (...args) => errors.push(String(args[0])))
  const dom = new JSDOM(documentText, {
    url: 'https://qadam.test/' + hash,
    runScripts: 'outside-only',
    virtualConsole: console,
  })
  const { window } = dom
  const { document } = window
  window.scrollTo = () => {}
  window.HTMLElement.prototype.scrollIntoView = () => {}
  if (saved) window.localStorage.setItem(storageKey, saved)
  if (blocked)
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw new Error('blocked')
      },
    })
  const script = document.querySelector('script[type=module]')
  const code = script.src
    ? readFileSync(folder + script.getAttribute('src'), 'utf8')
    : script.textContent
  window.eval(code)
  t.after(async () => {
    await sleep(15)
    dom.window.close()
    assert.deepEqual(errors, [])
  })
  const pick = (selector) => document.querySelector(selector)
  const all = (selector) => [...document.querySelectorAll(selector)]
  const click = async (selector) => {
    const button = pick(selector)
    assert.ok(button, 'Не найден элемент ' + selector)
    button.click()
    await sleep(24)
  }
  const ready = async () => {
    for (let i = 0; i < 100 && !pick('main h1'); i++) await sleep(10)
    assert.ok(pick('main h1'))
    await sleep(25)
  }
  return { pick, all, click, window, ready }
}

test('Главная, RU → KK, ограничение выбора, сохранение черновика и продолжение', async (t) => {
  const app = mount(t)
  await app.ready()
  assert.equal(app.all('.sample').length, 6)
  await app.click('.hero-actions button')
  assert.ok(app.pick('.wizard-actions button').disabled)
  await app.click('.option.design')
  await app.click('.option.media')
  await app.click('.option.tech')
  assert.ok(app.pick('.option.eco').disabled)
  await app.click('.option.media')
  await app.click('.option.tech')
  await app.click('.wizard-actions button')
  await app.click('button[lang="kk"]')
  assert.equal(app.pick('html').lang, 'kk')
  assert.match(app.pick('h1').textContent, /жақсы/)
  await app.click('.unsure')
  const saved = app.window.localStorage.getItem(storageKey)
  const restored = mount(t, { saved })
  await restored.ready()
  assert.equal(restored.pick('html').lang, 'kk')
  await restored.click('.hero-actions button')
  assert.ok(restored.pick('.time'))
  await restored.click('.time button:first-child')
  await restored.click('.wizard-actions button')
  assert.match(restored.pick('article').textContent, /Қысқа нұсқа/)
  await restored.click('article button')
  assert.match(restored.pick('dialog').textContent, /Жайық/)
  assert.doesNotMatch(restored.pick('dialog').textContent, /Жалғасы/)
  await restored.click('dialog .icon-button')
  assert.equal(restored.pick('dialog'), null)
})

test('Объяснение подбора, сохранение профиля, смена времени, удаление', async (t) => {
  const a = mount(t)
  await a.ready()
  await a.click('.hero-actions button')
  await a.click('.option.tech')
  await a.click('.wizard-actions button')
  await a.click('.skills button:first-child')
  await a.click('.wizard-actions button')
  await a.click('.time button:nth-child(2)')
  await a.click('.wizard-actions button')
  assert.match(a.pick('.result-card').textContent, /решать задачи/)
  await a.click('article button')
  assert.match(a.pick('dialog').textContent, /Продолжение/)
  const saved = a.window.localStorage.getItem(storageKey)
  const b = mount(t, { hash: '#/results', saved })
  await b.ready()
  assert.match(b.pick('.result-card').textContent, /библиотеки/)
  await b.click('.results button')
  await b.click('.wizard-actions button')
  await b.click('.wizard-actions button')
  await b.click('.time button:first-child')
  await b.click('.wizard-actions button')
  assert.match(b.pick('.result-card').textContent, /Короткая версия/)
  await b.click('.profile-button')
  await b.click('dialog .text-button')
  await b.click('dialog .bg-red-700')
  assert.equal(b.window.localStorage.getItem(storageKey), null)
  assert.ok(b.pick('.hero'))
})

test('Без localStorage работают просмотр примеров и подбор без регистрации', async (t) => {
  const a = mount(t, { blocked: true })
  await a.ready()
  assert.ok(a.pick('[role=alert]'))
  await a.click('.sample.design')
  assert.ok(a.pick('dialog .test-label'))
  await a.click('dialog .icon-button')
  await a.click('.hero-actions button')
  await a.click('.option.eco')
  await a.click('.wizard-actions button')
  await a.click('.unsure')
  await a.click('.wizard-actions button')
  await a.click('.time button:first-child')
  await a.click('.wizard-actions button')
  assert.match(a.pick('.result-card').textContent, /Эколог/)
})

test('Меню, ссылки на разделы, маркировка демо и локальные ресурсы', async (t) => {
  const a = mount(t, { hash: '#/results', saved: '{' })
  await a.ready()
  assert.ok(a.pick('.interests'))
  await a.click('.menu-button')
  assert.equal(a.pick('.menu-button').getAttribute('aria-expanded'), 'true')
  await a.click('a[href="#/tasks"]')
  assert.ok(a.pick('#tasks'))
  assert.equal(a.pick('.menu-button').getAttribute('aria-expanded'), 'false')
  await a.click('.demo')
  assert.match(a.pick('dialog').textContent, /не поступали от организаций/)
  await a.click('dialog .icon-button')
  for (const element of a.all('img, script[src], link')) {
    const path = element.getAttribute('src') ?? element.getAttribute('href')
    assert.ok(path.startsWith('data:') || path.startsWith('/assets/'))
    if (process.env.OFFLINE === '1') assert.ok(path.startsWith('data:'))
  }
  assert.equal(a.all('input, textarea, iframe, form').length, 0)
})
