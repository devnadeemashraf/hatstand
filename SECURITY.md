# Security

## Reporting a problem

Please report security problems privately through [GitHub security advisories](https://github.com/devnadeemashraf/hatstand/security/advisories/new), not in a public issue. Say what someone could do with it and how to see it. Only the latest version on `main` gets fixes.

## What Hatstand protects

Hatstand has no server and no accounts. Resumes are kept in the browser's local storage and never sent anywhere. The likeliest way in is a file or a link made by someone else, so:

- Backup files are treated as untrusted. `src/backup.ts` checks every value and drops anything it does not know.
- Links on the page can only be web, email or phone addresses (`safeHref` in `src/model.ts`).
- Formulas run through a small parser. There is no `eval`.
- `render.yaml` sends a Content Security Policy that only allows files from the site itself. If you host Hatstand elsewhere, copy those headers.

Anyone who can use your browser profile can read resumes saved in it. On a shared computer, export a backup and remove the resume when you finish.
