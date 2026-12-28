# Third-party notices

Hatstand itself is licensed under the [AGPL-3.0](LICENSE). It includes or builds on the work below, which keeps its own licence.

## Fonts included in this repository

| Font | Where | Licence |
|---|---|---|
| Lato 2.015 | `public/fonts`, `public/webfonts` | [SIL Open Font License 1.1](public/fonts/LICENSE-Lato.txt) |
| Libertinus Serif 7.051 | `public/fonts`, `public/webfonts` | [SIL Open Font License 1.1](public/fonts/LICENSE-Libertinus.txt) |
| New Computer Modern 7.0.1 | `public/fonts`, `public/webfonts` | [GUST Font License](public/fonts/LICENSE-NewComputerModern.txt) |

`public/webfonts` holds copies made for browsers by `scripts/webfonts.mjs`. Lato is only compressed. The other two are also reduced to the characters a resume needs.

## Packages that end up in the built site

| Package | Licence |
|---|---|
| [Typst](https://github.com/typst/typst), through [typst.ts](https://github.com/Myriad-Dreamin/typst.ts) | Apache-2.0 |
| [React](https://github.com/facebook/react) | MIT |
| [Radix Primitives](https://github.com/radix-ui/primitives) and [Radix Colors](https://github.com/radix-ui/colors) | MIT |
| [Motion](https://github.com/motiondivision/motion) | MIT |
| [Zustand](https://github.com/pmndrs/zustand) | MIT |
| [Geist](https://github.com/vercel/geist-font), through [Fontsource](https://github.com/fontsource/fontsource) | SIL Open Font License 1.1 |

Exact versions are in `package-lock.json`, and each package's full licence text is in its folder under `node_modules` after `npm install`.
