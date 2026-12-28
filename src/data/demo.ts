import type { Resume } from '../model.ts'
import { CLASSIC } from '../model.ts'
// An invented person, used for the public example, the landing page picture and the share image.
const e = (
  id: string,
  left: string,
  right: string,
  subleft: string,
  subright: string,
  bullets: string[],
) => ({
  id,
  kind: 'entry' as const,
  left,
  right,
  subleft,
  subright,
  bullets: bullets.map((text, i) => ({ id: `${id}-b${i + 1}`, text })),
})
const HEAD = 'Designer who has also run a very busy café',
  SUM =
    '**{=years(2021-06)|Word} years** of making things clear for people in a hurry, first behind a counter and then on screens. I sketch early, test with whoever is nearby, and like the part where it finally makes sense.'
export const demo: Resume = {
  only: {},
  shared: { regulars: '300+' },
  style: {
    ...CLASSIC,
    font: 'Lato',
    size: 10,
    leading: 1.38,
    marginX: 0.75,
    marginY: 0.7,
    gap: 2.6,
    sectionGap: 13,
    divider: false,
    bullet: '•',
    tracking: 0,
    sep: 0,
  },
  content: {
    name: 'Juno Park',
    headline: HEAD,
    location: 'Leeds, UK · Open to hybrid',
    contact: 'juno@example.com · 01632 960 123 · juno.example.com',
    sections: [
      { id: 'summary', title: 'Hello', blocks: [{ id: 'sum', kind: 'text', text: SUM }] },
      {
        id: 'experience',
        title: 'Experience',
        blocks: [
          e(
            'moss',
            '**Moss & Co** — Neighbourhood café and bakery',
            'Leeds',
            'Shift lead, then designer',
            'Jun 2021 – Present',
            [
              'Redrew the menu so people could order without asking, and cut the Saturday queue from **14 minutes to 6**.',
              'Trained nine new starters with a one-page guide that is still taped next to the till.',
              'Built the loyalty card that {=regulars} regulars now carry, from paper sketch to printed stack.',
            ],
          ),
          e(
            'free',
            '**Freelance** — Posters, menus and small websites',
            'Remote',
            'Graphic designer',
            'Sep 2019 – May 2021',
            [
              'Made 40 posters for local gigs, each in a day or less.',
              'Set up a booking page for a ceramics studio, which filled its first term of classes in a week.',
            ],
          ),
        ],
      },
      {
        id: 'projects',
        title: 'Projects',
        blocks: [
          e('bus', '**Which Bus** — A timetable you can read while running', '2024', '', '', [
            'Tested on real bus stops with 12 strangers. Two of them missed their bus, so version two got bigger numbers.',
          ]),
        ],
      },
      {
        id: 'skills',
        title: 'Skills',
        blocks: [
          {
            id: 'sk',
            kind: 'rows',
            rows: [
              { id: 'sk1', label: 'Design', value: 'Figma, Illustrator, paper prototypes, print' },
              { id: 'sk2', label: 'Web', value: 'HTML, CSS, a careful amount of JavaScript' },
              { id: 'sk3', label: 'People', value: 'Calm at 9am on a Saturday' },
            ],
          },
        ],
      },
      {
        id: 'education',
        title: 'Education',
        blocks: [e('uni', '**Leeds Arts College**', 'Leeds', 'Graphic Design, First', '2018 – 2021', [])],
      },
    ],
  },
  variants: [
    {
      id: 'studio',
      tag: 'blue',
      name: 'Design studio',
      text: { 'header.headline': { value: 'Graphic designer for print and screen', base: HEAD } },
      hidden: ['moss-b2'],
      order: { sections: ['summary', 'projects', 'experience', 'skills', 'education'] },
      style: {},
    },
    {
      id: 'cafe',
      tag: 'orange',
      name: 'Café manager',
      text: {
        'header.headline': { value: 'Café lead who makes busy mornings feel easy', base: HEAD },
        'moss.subleft': { value: 'Shift lead', base: 'Shift lead, then designer' },
      },
      hidden: ['projects', 'sk2'],
      order: {},
      style: {},
    },
    {
      id: 'startup',
      tag: 'plum',
      name: 'Startup',
      text: {
        'header.headline': { value: 'Product designer who ships, then watches people use it', base: HEAD },
        'header.location': { value: 'Leeds, UK · Remote or hybrid', base: 'Leeds, UK · Open to hybrid' },
      },
      hidden: ['free-b1'],
      order: {},
      style: {},
    },
  ],
}
