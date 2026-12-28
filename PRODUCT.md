# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

React, TypeScript and Vite, with Typst (WebAssembly) typesetting the PDF in the browser. Hosted on Render as a static site.

## Users

People who already have a resume and apply across several roles or countries. They are usually at a desktop, mid-application, and need a version that fits one posting without breaking the layout. Students writing a first resume come later.

## Product Purpose

Write and tailor a resume directly on the finished page, with no LaTeX knowledge and no way to break the layout. Success is a person leaving with a PDF they trust, and coming back for the next application instead of starting another file.

## Positioning

One resume holds every version of itself. Versions follow Master and keep only what they change, so an edit made once reaches all of them.

## Operating Context

- First visit: choose a template or an empty page, edit, export. No account and no storage prompt.
- Each application: create or duplicate a version, tailor it, export it.
- Upkeep: edit Master once; every version follows, except where it has its own wording.

## Capabilities and Constraints

- The page is the editor. A focused section is editable in place; an unfocused one shows the exact PDF rendering.
- Master stays hidden until the first version exists.
- Limited vocabulary only: bold, italic, underline, links; header, section, entry, bullets, label-and-value rows, paragraph. No raw LaTeX, equations, floats or free positioning.
- Smart values calculate text such as years of experience. Shared values are typed once and reused.
- A version keeps its own line when Master changes, and shows that there is something to review.
- A version can use its own template and its own order.
- Export: PDF, DOCX, .tex, JSON. Exports freeze smart values, and a dated copy of each is kept.
- AI uses the person's own provider key and proposes changes to accept or reject.
- The first public release has no accounts. Optional sync comes later.
- PDF import is in the first public release, after the editor works.
- Desktop first. Phones view and export.
- Must run at no hosting cost apart from a domain.
- Licence: AGPL-3.0.

## Brand Commitments

- Name: Hatstand.
- It must not sound or feel like a traditional resume builder. The site may call itself a "free resume builder" where people look for one.
- Binding visual direction from the owner: professional, built on public design systems and what the industry uses, accessible and easy to control, and still with some life. One clean, unique brand colour that fits the product (loden green), a little rounded, animation that makes it feel live, strong icons and hierarchy. The logo is loden, like every other thing that is Hatstand's own. A cartoon direction with a mascot and hats was tried and rejected as "AI slop".
- Someone new must feel at home right away.
- Free, with no paid tier. Support is a quiet GitHub Sponsors link, never a pop-up.

## Evidence on Hand

- No users, testimonials, press or usage numbers exist. Do not invent any.

## Product Principles

1. The page comes first; the interface stays out of its way.
2. Nothing a person does can break the layout.
3. Write once; every version keeps up.
4. Say what is true and specific. No scores, no hype.
5. The person's data stays on their device unless they choose otherwise.

## Accessibility & Inclusion

WCAG 2.2 AA. Every action works from the keyboard, dragging always has an alternative, changes are announced to screen readers, and reduced-motion settings are respected.
