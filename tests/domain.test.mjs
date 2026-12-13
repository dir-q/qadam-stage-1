import { test } from 'node:test'
import assert from 'node:assert/strict'
import { fields, skills, times, toggle, complete, emptyDraft, nextStep } from '../src/domain/model.ts'
import { parseRoute } from '../src/domain/routes.ts'
import { decode, initial } from '../src/domain/storage.ts'
import { recommend } from '../src/domain/match.ts'
import { examples } from '../src/data/tasks.ts'
import { copy } from '../src/data/copy.ts'

const profile = { interests: ['design', 'media'], skills: ['write'], minutes: 15 }

test('Нельзя выбрать больше трёх направлений, можно отменить выбор', () => {
  const three = ['design', 'tech', 'media']
  assert.deepEqual(toggle(three, 'city'), three)
  assert.deepEqual(toggle(three, 'tech'), ['design', 'media'])
  assert.deepEqual(three, ['design', 'tech', 'media'])
})

test('Пустой ответ отличается от осознанного пропуска навыков', () => {
  assert.equal(complete(emptyDraft()), null)
  assert.equal(complete({ ...profile, skills: null }), null)
  assert.ok(complete({ ...profile, skills: [] }))
  assert.equal(nextStep({ ...profile, skills: [] }), 'time')
})

test('Прямая ссылка не позволяет пропустить обязательные шаги', () => {
  assert.equal(parseRoute('#/results', initial).step, 'interests')
  const draft = { ...profile, skills: null, minutes: null }
  assert.equal(parseRoute('#/onboarding/time', { ...initial, draft }).step, 'skills')
  assert.equal(parseRoute('#/results', { ...initial, profile }).kind, 'results')
  assert.equal(parseRoute('#/unknown', initial).section, 'home')
})

test('Хранилище восстанавливает лишь допустимые варианты без сторонних полей', () => {
  const source = {
    language: 'kk',
    profile: { ...profile, unknown: true },
    draft: emptyDraft(),
    other: 1,
  }
  assert.deepEqual(decode(JSON.stringify(source)), { language: 'kk', draft: emptyDraft(), profile })
  for (const value of [null, '{', 'null', '42', '{"language":"other"}'])
    assert.deepEqual(decode(value), initial)
  for (const bad of [
    { minutes: 5 },
    { interests: ['x'] },
    { interests: ['eco', 'eco'] },
    { interests: fields.slice(0, 4) },
    { skills: [true] },
    { skills: null },
  ]) {
    assert.equal(decode(JSON.stringify({ profile: { ...profile, ...bad } })).profile, null)
  }
})

test('Учитываем интерес, затем навыки и время, при равенстве — порядок выбора', () => {
  const [first, next] = recommend(profile, examples)
  assert.equal(first.task.field, 'media')
  assert.deepEqual(first.matched, ['write'])
  assert.equal(first.compact, false)
  assert.equal(next.task.field, 'design')
  assert.equal(next.compact, true)
  const ties = recommend({ ...profile, skills: [], minutes: 60 }, examples)
  assert.deepEqual(
    ties.map((m) => m.task.field),
    profile.interests,
  )
  const withDrawing = recommend({ ...profile, skills: ['draw'] }, examples)
  assert.equal(withDrawing[0].task.field, 'design')
  assert.equal(withDrawing[0].minutes, 15)
})

test('Каждое направление и каждый лимит времени дают выполнимую пробу на двух языках', () => {
  assert.equal(new Set(examples.map((task) => task.id)).size, examples.length)
  for (const field of fields) {
    for (const minutes of times) {
      const result = recommend({ interests: [field], skills: [], minutes }, examples)
      assert.ok(result.length > 0)
      for (const item of result) {
        assert.ok(item.minutes <= minutes)
        assert.equal(item.task.mode, 'demo')
        assert.ok(item.task.skills.every((skill) => skills.includes(skill)))
        for (const lang of ['ru', 'kk']) {
          const content = item.task.content[lang]
          assert.ok(content.title && content.role && content.start && content.result)
          if (item.task.minutes > 15) assert.ok(content.extra)
          assert.ok(copy[lang].fields[field])
        }
      }
    }
  }
})
