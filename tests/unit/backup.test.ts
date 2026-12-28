import assert from 'node:assert/strict'
import { test } from 'node:test'
import { readBackup } from '../../src/backup.ts'
import { leftovers } from '../../src/check.ts'
import { demo } from '../../src/data/demo.ts'
import { fromTemplate, TEMPLATES } from '../../src/data/templates.ts'
import { CLASSIC } from '../../src/model.ts'

type Json = Record<string, any>
const copy = (): Json => structuredClone(demo) as Json
const read = (d: unknown) => readBackup(JSON.stringify(d))

test('a backup reads back exactly as it was saved', () => {
  assert.deepEqual(read(demo), demo)
  for (const t of TEMPLATES) assert.deepEqual(read(fromTemplate(t.id)), fromTemplate(t.id))
})

test('files that are not backups are refused', () => {
  for (const bad of ['', 'hello', '[]', 'null', '{"a":1}', '{"content":{"name":"x"},"variants":[]}'])
    assert.throws(() => readBackup(bad), /isn’t a Hatstand backup/, bad)
})

test('ids that could break a selector or an object are refused', () => {
  for (const id of ['a"]', '', '__proto__', 'constructor', 7, null]) {
    const d = copy()
    d.content.sections[0].id = id
    assert.throws(() => read(d), /isn’t a Hatstand backup/, String(id))
  }
})

test('settings the page cannot be drawn with fall back or are limited', () => {
  const d = copy()
  Object.assign(d.style, { paper: 'bogus', font: 'Nope', size: 9999, leading: 'x', accent: 'red;' })
  const { style } = read(d)
  assert.equal(style.paper, CLASSIC.paper)
  assert.equal(style.font, CLASSIC.font)
  assert.equal(style.size, 16)
  assert.equal(style.leading, CLASSIC.leading)
  assert.equal(style.accent, CLASSIC.accent)
})

test('missing and mistyped text becomes empty instead of crashing', () => {
  const d = copy()
  d.content.headline = 42
  delete d.content.sections[0].title
  d.content.sections[0].blocks.push({ kind: 'video', id: 'v' })
  d.shared = { ok: '1', toString: 'x', n: 5 }
  const r = read(d)
  assert.equal(r.content.headline, '')
  assert.equal(r.content.sections[0].title, '')
  assert.equal(r.content.sections[0].blocks.length, 1)
  assert.deepEqual(r.shared, { ok: '1', n: '' })
})

test('sample text is noticed until it is replaced', () => {
  assert.ok(leftovers(fromTemplate('classic'), null).length > 10)
  assert.equal(leftovers(demo, null).length, 0)
})
