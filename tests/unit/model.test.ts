import assert from 'node:assert/strict'
import { test } from 'node:test'
import { demo } from '../../src/data/demo.ts'
import { evaluate, parse, resolve, safeHref, smart } from '../../src/model.ts'

const NOW = new Date(2026, 11, 29)
const work = (src: string, shared = {}) => evaluate(src, shared, NOW)

test('formulas follow normal arithmetic', () => {
  assert.equal(work('2 + 3 * 4'), 14)
  assert.equal(work('(2 + 3) × 4 ÷ 2'), 10)
  assert.equal(work('-3 + 1'), -2)
  assert.equal(work('roundup(7 / 2)'), 4)
  assert.equal(work('team * 2', { team: '12' }), 24)
})

test('formulas explain what is wrong', () => {
  assert.throws(() => work('1 / 0'), /Cannot divide by zero/)
  assert.throws(() => work('nope(2)'), /Unknown function/)
  assert.throws(() => work('missing + 1'), /Unknown value/)
  assert.throws(() => work('years(2021)'), /Use a month like/)
  assert.throws(() => work('2 +'), /Unfinished formula/)
})

test('names built into JavaScript are not shared values', () => {
  assert.throws(() => smart('constructor', {}, NOW), /Unknown value/)
  assert.throws(() => smart('toString', {}, NOW), /Unknown value/)
})

test('years of experience only count whole years', () => {
  assert.equal(smart('years(2021-12)', {}, NOW), '5')
  assert.equal(smart('years(2022-01)', {}, NOW), '4')
  assert.equal(smart('years(2021-12)|plus', {}, NOW), '5+')
  assert.equal(smart('years(2021-12)|Word', {}, NOW), 'Five')
  assert.equal(smart('years(2030-01)', {}, NOW), '0')
})

test('markup becomes styled runs', () => {
  const run = (s: string) => parse(s, b => `<${b}>`)
  assert.deepEqual(run('a **b** __c__'), [{ t: 'a ' }, { t: 'b', b: true }, { t: ' ' }, { t: 'c', i: true }])
  assert.deepEqual(run('\\*\\*plain'), [{ t: '**plain' }])
  assert.deepEqual(run('{=x|plus}'), [{ t: '<x|plus>' }])
})

test('only web, mail and phone links survive', () => {
  assert.equal(safeHref('https://example.com'), 'https://example.com')
  assert.equal(safeHref('mailto:a@example.com'), 'mailto:a@example.com')
  for (const bad of ['javascript:alert(1)', ' JaVaScRiPt:alert(1)', 'data:text/html,x', '//example.com'])
    assert.equal(safeHref(bad), undefined, bad)
  assert.deepEqual(
    parse('[me](javascript:alert(1)', () => ''),
    [{ t: 'me' }],
  )
})

test('a version changes only what it says it changes', () => {
  const master = resolve(demo, null)
  const cafe = resolve(demo, 'cafe')
  assert.notEqual(cafe.headline, master.headline)
  assert.equal(cafe.name, master.name)
  const edited = structuredClone(demo)
  edited.content.name = 'New Name'
  edited.content.headline = 'New headline'
  assert.equal(resolve(edited, 'cafe').name, 'New Name')
  assert.equal(resolve(edited, 'cafe').headline, cafe.headline)
})
