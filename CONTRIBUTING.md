# Contributing

Thank you for helping. Small fixes can go straight to a pull request. For anything bigger, open an issue first so nobody builds something twice.

## Getting started

```sh
npm install
npm run dev
```

Before you open a pull request:

```sh
npm run format
npm run check
npm run test:browser
```

The browser tests drive Google Chrome. If it is somewhere unusual, set `CHROME_PATH`. To run one file, use `npm run test:browser -- editing`.

## Working with your own resume

Never commit a real resume. Examples and tests use Juno Park, who is invented. To develop with your own, create `src/data/mine.local.ts` that exports `sample` (a `Resume` from `src/model.ts`). It appears on the start screen while you develop. Git ignores every `*.local.ts` file and builds leave them out.

## What fits Hatstand

- **The page comes first.** Keep controls out of its way.
- **Nothing can break the layout.** That is why there is no raw LaTeX and no free positioning.
- **Resumes stay on the device.** No analytics, tracking or network calls with anything a person typed.
- **Everything works from the keyboard**, with visible focus and names for screen readers. The target is WCAG 2.2 AA.
- **Plain words.** Use the terms in [docs/GLOSSARY.md](docs/GLOSSARY.md): a "version", never a "variant" or "copy", in anything people read.
- **No invented numbers, reviews or scores** on the site.

[DESIGN.md](DESIGN.md) covers colours, icons and motion.

## A few things worth knowing

- A version stores only its differences (`Variant` in `src/model.ts`). `resolve` puts them on top of Master.
- `src/backup.ts` lists every field a backup may contain. If you add one to the model, add it there and to `tests/unit/backup.test.ts`, or it is lost when a backup is opened.
- The site is served with a strict Content Security Policy (`render.yaml`). `tests/browser/production.mjs` runs the built site under it, because the development server does not.
- `src/Editor.tsx` has to line up with `public/template.typ` to the pixel. If you change spacing in one, change the other.
- Static pages use `<!--include:name-->`, `{{icon:name:size}}` and `<!--if:name-->` blocks, filled in by `vite.config.ts`. A new page also goes in `PAGES` there, which puts it in the sitemap.

By contributing, you agree that your work is shared under the [AGPL-3.0](LICENSE), and to follow the [code of conduct](CODE_OF_CONDUCT.md).
