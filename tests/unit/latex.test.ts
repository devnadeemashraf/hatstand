import assert from 'node:assert/strict'
import { test } from 'node:test'
import { demo } from '../../src/data/demo.ts'
import { latex } from '../../src/latex.ts'

test('special characters are escaped', () => {
  const d = structuredClone(demo)
  d.content.headline = '100% of R&D_costs #1 {x} ~ ^ $5 \\\\input'
  const out = latex(d, null)
  assert.ok(
    out.includes(
      '100\\% of R\\&D\\_costs \\#1 \\{x\\} \\textasciitilde{} \\textasciicircum{} \\$5 \\textbackslash{}input',
    ),
    out.split('\n').find(l => l.includes('100')),
  )
})

test('symbols people use in results compile', () => {
  const d = structuredClone(demo)
  d.content.headline = '€5 ₹50 ≥3 → 20°'
  assert.ok(latex(d, null).includes('\\texteuro{}5 Rs\\,50 $\\geq$3 $\\rightarrow$ 20\\textdegree{}'))
})

test('every environment that opens is closed', () => {
  for (const v of [null, ...demo.variants.map(x => x.id)]) {
    const out = latex(demo, v)
    for (const env of ['document', 'itemize', 'tabularx'])
      assert.equal(out.split(`\\begin{${env}}`).length, out.split(`\\end{${env}}`).length, env)
    assert.equal(out.split(/(?<!\\)\{/).length, out.split(/(?<!\\)\}/).length, 'braces')
  }
})

test('a version exports its own wording', () => {
  assert.ok(latex(demo, 'cafe').includes('Café lead who makes busy mornings feel easy'))
  assert.ok(!latex(demo, null).includes('Café lead who makes busy mornings feel easy'))
})
