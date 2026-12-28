// Draws one resolved resume version from JSON.
#let d = json("/data.json")
#let s = d.style
#let accent = rgb(s.accent)
#let em = s.size * 72pt / 72.27
#let lead = (s.leading - 1) * em
#set document(title: d.name + " - Resume", author: d.name)
#set page(paper: s.paper, margin: (x: s.marginX * 1in, y: s.marginY * 1in), fill: none)
#set text(font: s.font, size: em, lang: "en", top-edge: 0.7em, bottom-edge: -0.3em, hyphenate: false, tracking: s.tracking * 1em)
#set par(leading: lead, spacing: lead, justify: false)
#set block(spacing: 0pt)
#show heading: set block(spacing: 0pt)
#show " · ": set text(tracking: s.sep * 1em)

#let run(r) = {
  let c = text(r.t)
  if r.at("b", default: false) { c = strong(c) }
  if r.at("i", default: false) { c = emph(c) }
  if r.at("u", default: false) { c = underline(c, offset: 1.5pt) }
  if r.at("href", default: none) != none { c = link(r.href, c) }
  c
}
#let rich(rs) = rs.map(run).join()
#let mark(id, edge) = place(context [#metadata((id: id, edge: edge, page: here().page(), y: here().position().y.pt()))<mark>])
#let track(id, body) = block(width: 100%, { mark(id, "start"); body; mark(id, "end") })
#let split(l, r) = grid(columns: (1fr, auto), column-gutter: 1em, l, align(right, r))

#track("header", {
  track("header.name", text(size: 2.07em, weight: "bold", fill: accent, d.name))
  if d.headline.len() > 0 { v(1.5pt); track("header.headline", text(size: 1.17em, rich(d.headline))) }
  if d.location.len() + d.contact.len() > 0 { v(8.5pt) }
  if d.location.len() > 0 { track("header.location", rich(d.location)); v(lead) }
  if d.contact.len() > 0 { track("header.contact", rich(d.contact)) }
})

#for sec in d.sections {
  mark(sec.id, "start")
  v(s.sectionGap * 1pt)
  // The heading stays with the first block instead of ending a page alone.
  track(sec.id + ".title", block(sticky: true, heading(level: 1, text(size: 0.857em, weight: "bold", fill: accent, sec.title))))
  if s.divider { v(4.1pt); block(sticky: true, line(length: 100%, stroke: 0.5pt + accent)); v(4.5pt) } else { v(3pt) }
  for (n, b) in sec.blocks.enumerate() {
    if b.kind == "text" { if n > 0 { v(lead) }; track(b.id, rich(b.runs)) }
    if b.kind == "rows" {
      if n > 0 { v(lead) }
      grid(columns: (auto, 1fr), column-gutter: 1.2em, row-gutter: lead,
        ..b.rows.map(r => (strong(r.label), track(r.id, rich(r.value)))).flatten())
    }
    if b.kind == "entry" {
      if n > 0 { v(s.gap * 1pt + 2.6pt + lead) }
      let top = b.left.len() + b.right.len() > 0
      let sub = b.subleft.len() + b.subright.len() > 0
      track(b.id, {
        if top { split(rich(b.left), rich(b.right)) }
        if top and sub { v(lead) }
        if sub { split(emph(rich(b.subleft)), emph(rich(b.subright))) }
      })
      for it in b.bullets {
        v(lead + s.gap * 1pt)
        track(it.id, grid(columns: (1.1em, 1fr), text(size: 1.2em, top-edge: 0.583em, bottom-edge: -0.25em, baseline: 0.03em, s.bullet + " "), rich(it.runs)))
      }
    }
  }
  mark(sec.id, "end")
}
