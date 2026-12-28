---
name: Hatstand
description: A clean document editor in loden green, where the page leads and each version keeps a colour of its own.
colors:
  surface: "#ffffff"
  subtle: "#f7f9f8"
  canvas: "#e2efe8"
  fill: "#eef1f0"
  fill-hover: "#e6e9e8"
  line: "#d7dad9"
  line-control: "#cbcfcd"
  line-strong: "#868e8b"
  muted: "#5f6563"
  text: "#1a211e"
  brand-hover: "#134f32"
  brand: "#1d5d3e"
  brand-text: "#1b593a"
  brand-fill: "#e4f5ea"
  brand-tone: "#b2dfc4"
  brand-deep: "#132a1d"
  danger: "#ce2c31"
  danger-fill: "#feebec"
  tag-orange: "#f76b15"
  tag-blue: "#3e63dd"
  tag-crimson: "#e93d82"
  tag-cyan: "#00a2c7"
  tag-plum: "#ab4aba"
  tag-amber: "#ffc53d"
typography:
  display:
    fontFamily: "Geist Variable, system-ui, sans-serif"
    fontSize: "4.75rem"
    fontWeight: 600
  headline:
    fontFamily: "Geist Variable, system-ui, sans-serif"
    fontSize: "1.5rem"
    fontWeight: 600
    lineHeight: 1.25
    letterSpacing: "-0.02em"
  title:
    fontFamily: "Geist Variable, system-ui, sans-serif"
    fontSize: "0.8125rem"
    fontWeight: 600
  body:
    fontFamily: "Geist Variable, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.4286
  label:
    fontFamily: "Geist Variable, system-ui, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 500
rounded:
  sm: "3px"
  md: "6px"
  lg: "12px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "16px"
  lg: "24px"
  xl: "32px"
  2xl: "48px"
components:
  button-primary:
    backgroundColor: "{colors.brand}"
    textColor: "{colors.surface}"
    rounded: "{rounded.md}"
    padding: "0 12px"
    height: "32px"
  button-primary-hover:
    backgroundColor: "{colors.brand-hover}"
  button:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    rounded: "{rounded.md}"
    padding: "0 12px"
    height: "32px"
  input:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    rounded: "{rounded.md}"
    padding: "0 10px"
    height: "32px"
  list-row:
    textColor: "{colors.text}"
    rounded: "{rounded.md}"
    padding: "0 8px"
    height: "32px"
  list-row-selected:
    backgroundColor: "{colors.brand-fill}"
---

# Design System: Hatstand

## Overview

Hatstand looks like a document editor people already know how to use. The resume page is the subject. Around it, one green says what you can act on, and each version of the resume brings a colour of its own.

Values come from published systems, so new screens can be checked against a source. The brand green and the icons are the two parts that are Hatstand's own.

| Part | Source |
|---|---|
| Neutrals and version colours | Radix Colors, 12-step scales: 1-2 backgrounds, 3-5 fills, 6-8 borders, 9-10 solids, 11-12 text |
| Brand colour | Loden, drawn for Hatstand on the same 12 steps, OKLCH hue 158 |
| Control sizes and radii | GitHub Primer |
| Spacing and elevation levels | Atlassian Design System |
| Motion durations | IBM Carbon, with one long-settling curve for anything that travels |
| Menus, tabs, popovers, dialogs, tooltips, toggle groups | Radix Primitives, which follow the WAI-ARIA patterns |
| Interface typeface | Geist |
| Icons | Drawn for Hatstand, `src/icons.ts` |
| Accessibility | WCAG 2.2 AA |

Tokens live in `site/tokens.css`. The app (`src/style.css`) and the site (`site/site.css`) both import them.

## Colors

- **Loden** is the green felt good hats are made from. It means "yours to act on": primary actions, selection, focus, links, sliders and the toned part of icons. Things you only read, such as the page length meter, stay neutral. White on it is over 7:1. On the site it also owns whole regions: the hero stage, the closing section and, as a tint, the opening of each guide.
- **Neutrals** are Radix sage, the grey made to sit beside green. White is the working surface. `canvas`, behind the page, carries a faint tint of the brand.
- **Version colours** (orange, blue, crimson, cyan, plum, amber) mean "belongs to this version": step 9 for the dot, step 3 for the tint behind a line and the selected version row, step 11 for text. Master is always neutral. Teal is not offered, because it sits too close to loden.
- **Danger** is red, for deletion, failed saving and a page that runs over. The checks in Export sit on neutral grey with an amber icon, so they are never mistaken for an Amber version.
- Field borders use `line-strong` so they reach 3:1 against white. Text is at least 4.5:1.
- **The logo** is white on loden, the same green as the main action.

## Typography

Geist everywhere in the interface. The app works at 14px, with 13px section titles and 12px panel labels. The site uses fluid headlines up to 4.75rem with tight tracking, and 16 to 21px reading text.

New Computer Modern, Lato and Libertinus Serif belong to the resume templates. They appear on a page, or in a picture of one, and never in a control.

## Iconography

One set, drawn on a 20px grid with 1.5px round strokes, used at 16, 20 and 24px. Strokes stay 1.5px on screen at every size.

- **One toned part.** The part the icon is about is filled with `brand-tone`. Small arrows and marks are strokes only.
- **One moving part.** On hover it moves the way the action does: Export drops, the bin opens, Undo turns back, plus turns a quarter.
- **State shows in the tone.** The panel buttons are filled while their panel is open. Unselected tabs are not. Disabled icons lose their tone.
- **Sections name themselves.** `sectionIcon` picks from the section's title, and anything unfamiliar gets the plain list.
- Icons sit beside words. An icon alone always has a name and a tooltip.
- To add one, add its shapes to `icons.ts`: class `t` for the toned part, `m` for the moving part. Static pages use `{{icon:name:size}}`.

## Layout

- **Editor:** a 48px top bar, a 240px left panel (versions, page outline, hidden lines), the page on a sunken canvas at up to 794px, and a 280px inspector (Edit, Style, Values) with page length fixed at its foot.
- Below 1180px the left panel floats over the page, and below 1000px so does the inspector. Floating panels close once used. While the inspector is closed, page length moves to the top bar.
- Phones and small touch tablets read, switch versions and export. They do not edit.
- **Site:** a 1200px column, hairlines between sections, and headline left with explanation right. It becomes one column at 720px.

## Elevation & Depth

Four levels: sunken canvas, flat surface, raised page, and overlay (menus, popovers, dialogs, floating panels). Panels are separated by hairlines, not shadows.

## Shapes

3px for small marks, 6px for controls, 8px for menus and site buttons, 12px for dialogs and the hero stage. The page itself is almost square, because it is paper.

## Motion

Motion shows one page becoming another, and shows where things went.

| Moment | What moves | Time |
|---|---|---|
| Picking or leaving a resume | The sheet grows into the page, or shrinks back onto the shelf | 420ms in, 280ms out |
| Switching version, template or order | The new page is drawn down over the old. Each of the version's lines is stroked in once the new page has reached it | 360ms, strokes 400ms |
| Choosing in a list, tab or toggle | One highlight glides to the choice | 240ms |
| Moving to another section | The outline travels there | 240ms |
| Reordering or adding a line | Lines slide to their places | 200 to 240ms |
| Panels | Slide with the canvas, on one time and curve | 240ms |
| Saving, exporting | The tick is drawn | 420ms |
| Landing hero | Changes through three jobs once, then stops. Any touch stops it | under 5s |
| Landing templates | Three sheets are dealt from one pile, once | 700ms |

- Travel uses `--out`, cubic-bezier(.16, 1, .3, 1). Hover and colour take 110 to 150ms.
- Never let two texts show through each other. Never make someone wait for motion before they can type.
- Reduced motion removes travel and keeps short fades and colour changes.

## Components

- **Buttons:** loden for the one main action in view, white with a hairline for the rest, icon-only for repeated tools.
- **Version row:** colour dot, name, and a count when lines changed in Master. The selected row takes the version's tint.
- **Version line on the page:** a tint in the version's colour with a dot in the margin. An outline instead of a tint means Master changed underneath it.
- **Editable section:** a loden outline around live text laid exactly over the PDF drawing.
- **Export:** a popover with checks first and files after. Checks never block.
- **Toast:** one at a time, with Undo whenever something was removed or replaced.

Targets are at least 24px, and 44px for touch. Focus is a 2px loden outline.

## Do's and Don'ts

- Do name actions with words when a newcomer needs them ("Add bullet"). Use bare icons only for repeated tools.
- Do let the real product demonstrate a claim before writing about it.
- Do give every animation a job: feedback, state or place. Honour reduced motion.
- Don't use a version colour for an action, or loden to mark a version.
- Don't mix in icons from another set.
- Don't use mascots, bubble lettering, gradients, bounce or decorative illustration. The owner rejected that direction.
- Don't show numbers, reviews or logos that do not exist.
