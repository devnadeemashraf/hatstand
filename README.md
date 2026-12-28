<p align="center"><img src="public/icon.svg" width="72" height="72" alt=""></p>
<h1 align="center">Hatstand</h1>
<p align="center">A free, open-source resume builder.<br>Type straight onto the finished page, and keep a version for every job.</p>

![The Hatstand editor: a resume in the middle, its versions on the left, and the inspector on the right](docs/images/editor.png)

## What it does

- **The page is the editor.** Click a line and type. What you see is the PDF, and nothing you do can break the layout.
- **One resume, a version for every job.** Versions follow your master resume and keep only what you change, so a new phone number is typed once.
- **Values that keep themselves up to date.** Years of experience are worked out from a date, and shared facts are typed once.
- **Fits on one page.** One button tightens the spacing in the order people notice least.
- **Yours to keep.** Export a PDF, a LaTeX file, or a backup with every version. There is no account, and your resume never leaves your browser.

Everything works from the keyboard, with a screen reader in mind, and with reduced motion.

## Run it

You need [Node.js](https://nodejs.org) 24 or newer.

```sh
git clone https://github.com/devnadeemashraf/hatstand.git
cd hatstand
npm install
npm run dev
```

Then open the address it prints. The site is at `/` and the editor at `/app/`.

| Command | What it does |
|---|---|
| `npm run dev` | Starts the development server |
| `npm run build` | Checks the types and builds the site into `dist` |
| `npm run preview` | Serves the built site |
| `npm test` | Runs the unit tests |
| `npm run test:browser` | Runs the browser tests. Needs Google Chrome |
| `npm run check` | Formatting, types, unit tests and build, as in CI |

## Put it online

Hatstand builds to static files, so any static host works. [`render.yaml`](render.yaml) sets everything up on [Render](https://render.com), including the security headers:

[![Deploy to Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy?repo=https://github.com/devnadeemashraf/hatstand)

These settings are optional and are read when the site is built:

| Variable | Use |
|---|---|
| `SITE_URL` | Your own domain, for canonical links and the sitemap. Without it, Render's address is used |
| `REPO_URL` | Where the "GitHub" link goes. Change it if you run a changed copy |
| `SPONSOR_URL` | Adds a "Support the project" link to the footer |
| `GOOGLE_SITE_VERIFICATION` | The code from Google Search Console |

## How it works

[Typst](https://typst.app) runs in the browser as WebAssembly and draws the page, both on screen and in the PDF. The section you are editing is live text laid exactly over that drawing. The first visit to the editor downloads the typesetting engine, which is large; after that it comes from the browser's cache.

| Folder | What is in it |
|---|---|
| `src/` | The editor. Start with `model.ts` (the document and its versions) and `store.ts` (every edit) |
| `public/template.typ` | The Typst template that draws a resume |
| `site/` | Styles, scripts and shared pieces of the static pages |
| `index.html`, `*/index.html` | The landing page and guides |
| `tests/` | Unit tests and browser tests |
| `docs/` | [The core loop](docs/CORE-LOOP.md), [the glossary](docs/GLOSSARY.md) and [search](docs/SEARCH.md) |

[PRODUCT.md](PRODUCT.md) says who Hatstand is for, and [DESIGN.md](DESIGN.md) how it should look and move.

## Not there yet

- Editing on a phone. Phones can read, switch versions and export.
- Word export, PDF import, and sync between devices.
- LaTeX export covers Latin text. Other scripts need XeLaTeX or LuaLaTeX and a font that has them.

## Help out

Bug reports, fixes and ideas are welcome. [CONTRIBUTING.md](CONTRIBUTING.md) explains how, and [SECURITY.md](SECURITY.md) how to report a security problem privately.

## Licence

[AGPL-3.0](LICENSE). You can use, change and share Hatstand. If you run a changed version for other people, share your changes too. Fonts and packages keep their own licences, listed in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
