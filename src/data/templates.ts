import type { Content, Resume, Style } from '../model.ts'
import { CLASSIC } from '../model.ts'
const base = CLASSIC
export const TEMPLATES: { id: string; name: string; note: string; css: string; style: Style }[] = [
  { id: 'classic', name: 'Classic', note: 'The LaTeX look', css: 'New Computer Modern', style: base },
  {
    id: 'plain',
    name: 'Plain',
    note: 'Clean and modern',
    css: 'Lato',
    style: {
      ...base,
      font: 'Lato',
      size: 9.5,
      leading: 1.36,
      marginX: 0.7,
      marginY: 0.65,
      gap: 2.4,
      sectionGap: 12,
      divider: false,
      bullet: '–',
      tracking: 0,
      sep: 0,
    },
  },
  {
    id: 'bookish',
    name: 'Bookish',
    note: 'Warm and roomy',
    css: 'Libertinus Serif',
    style: {
      ...base,
      font: 'Libertinus Serif',
      size: 10.8,
      leading: 1.26,
      marginX: 0.75,
      marginY: 0.7,
      gap: 2.6,
      sectionGap: 11,
      tracking: 0,
      sep: 0,
    },
  },
]
const starter: Content = {
  name: 'Your Name',
  headline: 'The job you do, in a few words',
  location: 'City, country · Open to remote',
  contact: 'you@example.com · +00 000 000 000 · linkedin.com/in/you',
  sections: [
    {
      id: 'summary',
      title: 'Summary',
      blocks: [
        {
          id: 'sum',
          kind: 'text',
          text: '**{=years(2020-01)|Word} years** doing this work. Say who you help, what you are best at, and the kind of role you want next. Two lines is plenty.',
        },
      ],
    },
    {
      id: 'experience',
      title: 'Experience',
      blocks: [
        {
          id: 'job1',
          kind: 'entry',
          left: '**Company name** — what they do',
          right: 'City or remote',
          subleft: 'Your role',
          subright: 'Jan 2022 – Present',
          bullets: [
            { id: 'job1a', text: 'Start with the result: what got better, for whom, and **by how much**.' },
            {
              id: 'job1b',
              text: 'Then say how you did it, naming the tools that matter for the job you want.',
            },
            {
              id: 'job1c',
              text: 'Keep each point to two lines. If it runs longer, it is probably two points.',
            },
          ],
        },
        {
          id: 'job2',
          kind: 'entry',
          left: '**Earlier company** — what they do',
          right: 'City',
          subleft: 'Your role',
          subright: 'Jan 2020 – Dec 2021',
          bullets: [
            { id: 'job2a', text: 'Older jobs need fewer points. Two strong ones beat five thin ones.' },
            { id: 'job2b', text: 'Show growth: something you owned, led, or taught to others.' },
          ],
        },
      ],
    },
    {
      id: 'projects',
      title: 'Projects',
      blocks: [
        {
          id: 'pr1',
          kind: 'entry',
          left: '**Project name** — what it is for',
          right: 'Year',
          subleft: '',
          subright: '',
          bullets: [{ id: 'pr1a', text: 'One line on what you made and one number that shows it worked.' }],
        },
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
            { id: 'sk1', label: 'Tools', value: 'The ones you would be happy to be asked about' },
            { id: 'sk2', label: 'Languages', value: 'English, and any others you work in' },
          ],
        },
      ],
    },
    {
      id: 'education',
      title: 'Education',
      blocks: [
        {
          id: 'ed1',
          kind: 'entry',
          left: '**School or university**',
          right: 'City',
          subleft: 'What you studied',
          subright: '2016 – 2020',
          bullets: [],
        },
      ],
    },
  ],
}
const empty: Content = { name: '', headline: '', location: '', contact: '', sections: [] }
export const fromTemplate = (id: string): Resume => ({
  content: structuredClone(id === 'empty' ? empty : starter),
  style: { ...(TEMPLATES.find(t => t.id === id)?.style ?? base) },
  shared: {},
  variants: [],
  only: {},
})
