# Search

How people should be able to find Hatstand, and what is left to do.

## What each page is for

| Page | Someone searching for |
|---|---|
| `/` | free resume builder, resume builder no sign up |
| `/resume-templates/` | free resume templates |
| `/ats-friendly-resume/` | ATS friendly resume, how to check a resume for ATS |
| `/tailor-your-resume/` | tailor resume for each job |
| `/latex-resume/` | LaTeX resume builder, LaTeX resume without coding |
| `/open-source-resume-builder/` | open source resume builder |

`/app/` is kept out of search on purpose, because it has nothing to read. The landing page answers those searches.

## What to expect

"Resume builder" alone is dominated by large, old sites with thousands of links. A new site will not reach the first page for it soon, and no change to this code can promise that. The realistic order is the narrow searches first (open source, LaTeX, no sign-up), then the broader ones as other sites link here.

## After the first deploy

1. Use your own domain and set `SITE_URL`. Links and history built up on an `onrender.com` address do not all move with you, so do this early.
2. Open an address that does not exist and check that the "Page not found" page appears with status 404.
3. Add the site to [Google Search Console](https://search.google.com/search-console) and [Bing Webmaster Tools](https://www.bing.com/webmasters), then submit `/sitemap.xml`.
4. Fill in the GitHub repository's description, website and topics (`resume-builder`, `resume`, `cv`, `typst`, `latex`).
5. Tell people where it helps: lists of open-source software, AlternativeTo, Show HN, and resume communities that allow it. Links from real sites matter more than anything on the page.
6. After a month, look in Search Console for searches that show Hatstand but get few clicks, and improve that page's title and first paragraph.

## Rules for new pages

- One page for one question, and answer it in the first paragraph. Don't make near-copies of a page for similar searches.
- Only claim what the app does today. No made-up ratings in structured data.
- Add the page to `PAGES` in `vite.config.ts`, link to it from a related page, and update its date there when the content really changes.
