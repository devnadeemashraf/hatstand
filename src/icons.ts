// Hatstand's icons, drawn for this product on one 20px grid and used at 16, 20 and 24px: 1.5px round strokes, and one part filled with the brand tone.
// The tone marks what the icon is about. Small arrows and marks are strokes only. Shared by the app and the static site.
// class t = toned part, class m = the part that moves when its control is used (see "Icons" in site/tokens.css).
const FILE =
  '<path class="t" d="M11.25 2.75H6.5c-.97 0-1.75.78-1.75 1.75v11c0 .97.78 1.75 1.75 1.75h7c.97 0 1.75-.78 1.75-1.75V6.75z"/><path d="M11.25 2.75v2.5c0 .83.67 1.5 1.5 1.5h2.5"/>'
const dot = (x: number, y: number) => `<path d="M${x} ${y}h.01" stroke-width="2"/>`
const LENS = '<g class="m"><circle class="t" cx="9" cy="9" r="5.5"/><path d="m13.1 13.1 3.65 3.65"/></g>'
export const ICONS = {
  // Moving around
  left: '<path class="t" d="M8 3.75H5C3.76 3.75 2.75 4.76 2.75 6v8c0 1.24 1.01 2.25 2.25 2.25h3z"/><path d="M8 3.75h7c1.24 0 2.25 1.01 2.25 2.25v8c0 1.24-1.01 2.25-2.25 2.25H8"/>',
  right:
    '<path class="t" d="M12 3.75h3c1.24 0 2.25 1.01 2.25 2.25v8c0 1.24-1.01 2.25-2.25 2.25h-3z"/><path d="M12 3.75H5C3.76 3.75 2.75 4.76 2.75 6v8c0 1.24 1.01 2.25 2.25 2.25h7"/>',
  search: LENS,
  zoomIn: LENS + '<path d="M9 6.75v4.5M6.75 9h4.5"/>',
  zoomOut: LENS + '<path d="M6.75 9h4.5"/>',
  home: '<path class="t" d="M4.5 6.75h7c.83 0 1.5.67 1.5 1.5v7.5c0 .83-.67 1.5-1.5 1.5h-7c-.83 0-1.5-.67-1.5-1.5v-7.5c0-.83.67-1.5 1.5-1.5z"/><path class="m" d="M7 3.25h8.25c.97 0 1.75.78 1.75 1.75v8.75"/>',
  open: '<path d="M3 14.75V5.5c0-.97.78-1.75 1.75-1.75h2.7c.5 0 .97.21 1.3.58l.98 1.09h4.52c.97 0 1.75.78 1.75 1.75V8.5"/><path class="t m" d="M5.55 8.5h11.1c.77 0 1.32.75 1.1 1.48l-1.56 5.1a1.65 1.65 0 0 1-1.58 1.17H4.15c-.77 0-1.32-.74-1.1-1.48L4.45 9.3c.15-.48.6-.8 1.1-.8z"/>',
  caret: '<path d="m6 8 4 4 4-4"/>',
  next: '<path class="m" d="M4.5 10h11M11 5.5l4.5 4.5-4.5 4.5"/>',
  up: '<path class="m" d="M10 15.5v-11M5.5 9 10 4.5 14.5 9"/>',
  down: '<path class="m" d="M10 4.5v11M5.5 11l4.5 4.5 4.5-4.5"/>',
  // Doing things
  undo: '<path class="m" d="M7 4.25 3.5 7.75 7 11.25M3.75 7.75h8.5a4 4 0 0 1 0 8H8.5"/>',
  redo: '<path class="m" d="m13 4.25 3.5 3.5-3.5 3.5M16.25 7.75h-8.5a4 4 0 0 0 0 8h3.75"/>',
  plus: '<path class="m" d="M10 4.25v11.5M4.25 10h11.5"/>',
  close: '<path class="m" d="m5.25 5.25 9.5 9.5M14.75 5.25l-9.5 9.5"/>',
  more: `<g class="m">${dot(4.75, 10)}${dot(10, 10)}${dot(15.25, 10)}</g>`,
  export:
    '<path class="t" d="M3.25 12v2.25c0 1.24 1.01 2.25 2.25 2.25h9c1.24 0 2.25-1.01 2.25-2.25V12"/><path class="m" d="M10 3.25v8.75M6.5 8.75 10 12.25l3.5-3.5"/>',
  edit: '<g class="m"><path class="t" d="M12.75 3.85a1.65 1.65 0 0 1 2.33 0l1.07 1.07a1.65 1.65 0 0 1 0 2.33l-8.5 8.5-4.15.75.75-4.15z"/><path d="M10.9 5.7 14.3 9.1"/></g>',
  copy: '<path d="M13 6.75V5.25a2 2 0 0 0-2-2H5.25a2 2 0 0 0-2 2V11a2 2 0 0 0 2 2h1.5"/><rect class="t m" x="6.75" y="6.75" width="10" height="10" rx="2"/>',
  trash:
    '<path class="t" d="M5.25 6l.57 8.88A2 2 0 0 0 7.8 16.75h4.4a2 2 0 0 0 1.98-1.87L14.75 6"/><path d="M8.4 9.25v4M11.6 9.25v4"/><path class="m" d="M3.5 6h13M7.5 6V4.5c0-.7.55-1.25 1.25-1.25h2.5c.7 0 1.25.55 1.25 1.25V6"/>',
  eye: '<path class="t" d="M2.25 10S5 4.75 10 4.75 17.75 10 17.75 10 15 15.25 10 15.25 2.25 10 2.25 10z"/><circle class="m pupil" cx="10" cy="10" r="2.25"/>',
  hide: '<path d="M8 4.98A7.4 7.4 0 0 1 10 4.75c5 0 7.75 5.25 7.75 5.25a13.4 13.4 0 0 1-1.95 2.6M13 14.55a7.3 7.3 0 0 1-3 .7C5 15.25 2.25 10 2.25 10A13.7 13.7 0 0 1 6 5.95"/><path d="M8.4 8.4a2.25 2.25 0 0 0 3.2 3.2"/><path class="m" d="m3.75 3.75 12.5 12.5"/>',
  colour:
    '<path class="t" d="M10 2.75c3 3.15 5 5.75 5 8.5a5 5 0 0 1-10 0c0-2.75 2-5.35 5-8.5z"/><path d="M10 13.75a2.5 2.5 0 0 1-2.5-2.5"/>',
  link: '<path d="M8.6 11.4a3.25 3.25 0 0 0 4.6 0l2.6-2.6a3.25 3.25 0 0 0-4.6-4.6l-.95.95"/><path class="m" d="M11.4 8.6a3.25 3.25 0 0 0-4.6 0l-2.6 2.6a3.25 3.25 0 0 0 4.6 4.6l.95-.95"/>',
  bold: '<path stroke-width="2" d="M6.25 4h4.4a2.9 2.9 0 0 1 0 5.8h-4.4zM6.25 9.8h5.1a3.1 3.1 0 0 1 0 6.2h-5.1z"/>',
  italic: '<path d="M8.25 4.25h6M5.75 15.75h6M11.5 4.25l-3 11.5"/>',
  underline: '<path d="M6 3.5v5.25a4 4 0 0 0 8 0V3.5M5 16.5h10"/>',
  // How things stand
  tick: '<path class="m" pathLength="1" d="m4.5 10.5 3.75 3.75 7.25-8"/>',
  done: '<circle class="t" cx="10" cy="10" r="7.25"/><path class="m" pathLength="1" d="m6.75 10.25 2.35 2.35 4.4-4.85"/>',
  saved:
    '<path class="t" d="M5.5 4h9c.97 0 1.75.78 1.75 1.75v7H3.75v-7C3.75 4.78 4.53 4 5.5 4z"/><path d="M2.25 15.75h15.5"/><path class="m" pathLength="1" d="m7.75 8.5 1.6 1.6 2.9-3.2"/>',
  warn: `<path class="t" d="M8.7 3.6a1.5 1.5 0 0 1 2.6 0l5.9 10.4a1.5 1.5 0 0 1-1.3 2.25H4.1A1.5 1.5 0 0 1 2.8 14z"/><path d="M10 7.75v3.5"/>${dot(10, 13.6)}`,
  // Files
  pdf: FILE + '<path class="m" d="M7.75 10.25h4.5M7.75 13.25h2.75"/>',
  tex: FILE + '<path class="m" d="m8.6 10-1.6 1.85 1.6 1.85M11.4 10l1.6 1.85-1.6 1.85"/>',
  backup:
    '<path d="M4 7.5v7c0 .97.78 1.75 1.75 1.75h8.5c.97 0 1.75-.78 1.75-1.75v-7"/><rect class="t m" x="2.75" y="3.75" width="14.5" height="3.75" rx="1.25"/><path d="M8.25 10.75h3.5"/>',
  // Parts of a resume
  contact:
    '<path class="t" stroke="none" d="M5 4.25h5.25v11.5H5c-1.24 0-2.25-1.01-2.25-2.25v-7C2.75 5.26 3.76 4.25 5 4.25z"/><rect x="2.75" y="4.25" width="14.5" height="11.5" rx="2.25"/><circle cx="6.9" cy="8.5" r="1.35"/><path d="M4.9 12.75c.2-.95.95-1.5 2-1.5s1.8.55 2 1.5M12.25 8.5h2.25M12.25 11.5h2.25"/>',
  summary:
    '<rect class="t" x="3" y="3.75" width="14" height="4.75" rx="1.5"/><path d="M3.5 12h13M3.5 15.5h7.5"/>',
  experience:
    '<path class="t" d="M5 6.25h10c1.24 0 2.25 1.01 2.25 2.25v2c-4.6 1.9-9.9 1.9-14.5 0v-2c0-1.24 1.01-2.25 2.25-2.25z"/><path d="M7 6.25V5c0-.97.78-1.75 1.75-1.75h2.5c.97 0 1.75.78 1.75 1.75v1.25M2.75 10.5V14c0 1.24 1.01 2.25 2.25 2.25h10c1.24 0 2.25-1.01 2.25-2.25v-3.5"/>',
  projects:
    '<path class="t" d="m10 3 7.25 3.75L10 10.5 2.75 6.75z"/><path d="M2.75 10 10 13.75 17.25 10M2.75 13.25 10 17l7.25-3.75"/>',
  skills:
    '<rect class="t" x="3" y="4" width="4.5" height="4.5" rx="1.25"/><rect class="t" x="3" y="11.5" width="4.5" height="4.5" rx="1.25"/><path d="M10.75 6.25H17M10.75 13.75H15"/>',
  education:
    '<path class="t" d="M10 4.25 2.25 7.75 10 11.25l7.75-3.5z"/><path d="M5.25 9.35v3.9c0 1.05 2.1 2.25 4.75 2.25s4.75-1.2 4.75-2.25v-3.9M17.75 7.75v4.75"/>',
  section:
    '<circle class="t" cx="4.75" cy="6" r="2"/><circle class="t" cx="4.75" cy="14" r="2"/><path d="M10 6h7M10 14h5"/>',
  // Settings and values
  style:
    '<path d="m2.5 15 4.1-10h.3L11 15M4 11.5h5.5"/><circle class="t" cx="14.6" cy="12.4" r="2.6"/><path d="M17.2 9.5V15"/>',
  values:
    '<rect class="t" stroke="none" x="6.5" y="6" width="7" height="8" rx="1.75"/><path d="M7 3.75c-1.65 0-2.25.8-2.25 2.25v1.85c0 1.15-.6 1.95-1.75 2.15 1.15.2 1.75 1 1.75 2.15V14c0 1.45.6 2.25 2.25 2.25M13 3.75c1.65 0 2.25.8 2.25 2.25v1.85c0 1.15.6 1.95 1.75 2.15-1.15.2-1.75 1-1.75 2.15V14c0 1.45-.6 2.25-2.25 2.25M8.5 8.6h3M8.5 11.4h3"/>',
  years:
    '<path class="t" d="M5.25 4.25h9.5c1.24 0 2.25 1.01 2.25 2.25v1.75H3V6.5c0-1.24 1.01-2.25 2.25-2.25z"/><path d="M3 8.25v6.25c0 1.24 1.01 2.25 2.25 2.25h9.5c1.24 0 2.25-1.01 2.25-2.25V8.25M6.75 2.75v3M13.25 2.75v3"/><path class="m" d="M7.25 12.5h5.25M10.6 10.6l1.9 1.9-1.9 1.9"/>',
  template:
    '<path class="t" d="M6 2.75h8c1.1 0 2 .9 2 2v2.5H4v-2.5c0-1.1.9-2 2-2z"/><path d="M4 7.25v8c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2v-8M7 10.5h6M7 13.5h3.5"/>',
  version:
    '<path d="M5.5 7v6M5.5 12c0-1.8 1.2-2.6 3-2.6h1.75c1.5 0 2.5-.6 2.75-1.65"/><circle cx="5.5" cy="5" r="2"/><circle cx="5.5" cy="15" r="2"/><circle class="t m" cx="14" cy="5.75" r="2.25"/>',
  fit: '<path class="t" d="M6 2.75h8c1.1 0 2 .9 2 2v10.5c0 1.1-.9 2-2 2H6c-1.1 0-2-.9-2-2V4.75c0-1.1.9-2 2-2z"/><path class="m" d="M10 5v3.25M8.25 6.75 10 8.5l1.75-1.75"/><path class="m b" d="M10 15v-3.25M8.25 13.25 10 11.5l1.75 1.75"/>',
  keyboard: `<rect class="t" x="2.25" y="5" width="15.5" height="10.25" rx="2.25"/>${dot(5.75, 8.4)}${dot(8.6, 8.4)}${dot(11.4, 8.4)}${dot(14.25, 8.4)}<path d="M7 12h6"/>`,
} as const
export type IconName = keyof typeof ICONS
/** Strokes stay 1.5px on screen at every size. */
export const shapes = (name: IconName, size: number) =>
  ICONS[name].replace(/stroke-width="2"/g, `stroke-width="${40 / size}"`)
export const icon = (name: IconName, size = 20) =>
  `<svg class="ic i-${name}" width="${size}" height="${size}" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="${30 / size}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${shapes(name, size)}</svg>`
/** The icon that fits a section, judged by its title. Anything unfamiliar gets the plain list. */
export const sectionIcon = (title: string): IconName =>
  /experience|work|employment|career|volunteer/i.test(title)
    ? 'experience'
    : /education|school|degree|course|certif|training/i.test(title)
      ? 'education'
      : /project|portfolio/i.test(title)
        ? 'projects'
        : /skill|language|tool|tech|stack/i.test(title)
          ? 'skills'
          : /summary|profile|about|hello|objective|intro/i.test(title)
            ? 'summary'
            : 'section'
