// The resume as a .tex file.
import type { Resume, Run } from './model.ts'
import { toTemplate } from './model.ts'
const TEX: Record<string, string> = {
  '\\': '\\textbackslash{}',
  '&': '\\&',
  '%': '\\%',
  $: '\\$',
  '#': '\\#',
  _: '\\_',
  '{': '\\{',
  '}': '\\}',
  '~': '\\textasciitilde{}',
  '^': '\\textasciicircum{}',
  '·': '$\\cdot$',
  '–': '--',
  '—': '---',
  '’': "'",
  '‘': '`',
  '“': '``',
  '”': "''",
  '•': '\\textbullet{}',
  '…': '\\ldots{}',
  '€': '\\texteuro{}',
  '₹': 'Rs\\,',
  '°': '\\textdegree{}',
  '×': '$\\times$',
  '÷': '$\\div$',
  '−': '$-$',
  '±': '$\\pm$',
  '≈': '$\\approx$',
  '≤': '$\\leq$',
  '≥': '$\\geq$',
  '→': '$\\rightarrow$',
}
const SPECIAL = new RegExp(`[${Object.keys(TEX).join('').replace(/[\\^]/g, '\\$&')}]`, 'g')
const t = (s: string) => s.replace(SPECIAL, c => TEX[c])
const run = (r: Run) => {
  let s = t(r.t)
  if (r.u) s = `\\underline{${s}}`
  if (r.i) s = `\\textit{${s}}`
  if (r.b) s = `\\textbf{${s}}`
  if (r.href) s = `\\href{${r.href.replace(/[%#&\\{}]/g, c => '\\' + c)}}{${s}}`
  return s
}
const rich = (rs: Run[]) => rs.map(run).join('')
export function latex(doc: Resume, active: string | null): string {
  const d = toTemplate(doc, active),
    s = d.style,
    L: string[] = []
  L.push(
    `% ${t(d.name)}. Made with Hatstand. Compiles with pdfLaTeX, XeLaTeX or LuaLaTeX.`,
    `\\documentclass[${s.paper === 'a4' ? 'a4paper' : 'letterpaper'},10pt]{article}`,
    `\\usepackage[hmargin=${s.marginX}in,vmargin=${s.marginY}in]{geometry}`,
    '\\usepackage{iftex}',
    // Real accented letters, so text copied out of the PDF stays correct. Other scripts need XeLaTeX or LuaLaTeX and a font that has them.
    '\\ifpdftex\\usepackage[T1]{fontenc}\\usepackage{textcomp,lmodern}\\input{glyphtounicode}\\pdfgentounicode=1\\else\\usepackage{fontspec}\\fi',
    '\\usepackage{titlesec,enumitem,tabularx}',
    '\\usepackage[hidelinks]{hyperref}',
    '\\pagestyle{empty}\\setlength{\\parindent}{0pt}\\raggedright',
    `\\titleformat{\\section}{\\large\\bfseries}{}{0em}{}${s.divider ? '[\\vspace{-6pt}\\rule{\\linewidth}{0.5pt}\\vspace{-4pt}]' : ''}`,
    '\\titlespacing*{\\section}{0pt}{9pt}{5pt}',
    `\\setlist[itemize]{leftmargin=1.1em,itemsep=${s.gap}pt,parsep=0pt,topsep=2pt,label={${s.bullet === '•' ? '\\small$\\bullet$' : t(s.bullet)}}}`,
    '\\begin{document}',
    '',
  )
  L.push(`{\\fontsize{22}{24}\\selectfont\\bfseries ${t(d.name)}}\\par\\vspace{3pt}`)
  if (d.headline.length) L.push(`{\\large ${rich(d.headline)}}\\par\\vspace{8pt}`)
  for (const x of [d.location, d.contact]) if (x.length) L.push(`${rich(x)}\\par`)
  for (const sec of d.sections) {
    L.push('', `\\section{${t(sec.title)}}`)
    sec.blocks.forEach((b, n) => {
      if (b.kind === 'text') L.push(rich(b.runs!) + '\\par')
      if (b.kind === 'rows')
        L.push(
          '\\begin{tabularx}{\\linewidth}{@{}l X@{}}',
          ...b.rows!.map(r => `\\textbf{${t(r.label)}} & ${rich(r.value)} \\\\`),
          '\\end{tabularx}',
        )
      if (b.kind === 'entry') {
        const e = b as unknown as {
          left: Run[]
          right: Run[]
          subleft: Run[]
          subright: Run[]
          bullets: { runs: Run[] }[]
        }
        if (n) L.push('\\vspace{2pt}')
        if (e.left.length || e.right.length) L.push(`${rich(e.left)}\\hfill ${rich(e.right)}\\par`)
        if (e.subleft.length || e.subright.length)
          L.push(`\\textit{${rich(e.subleft)}}\\hfill\\textit{${rich(e.subright)}}\\par`)
        if (e.bullets.length)
          L.push('\\begin{itemize}', ...e.bullets.map(x => `  \\item ${rich(x.runs)}`), '\\end{itemize}')
      }
    })
  }
  return [...L, '', '\\end{document}', ''].join('\n')
}
