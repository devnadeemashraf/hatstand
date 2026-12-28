// Makes browser versions of the page fonts. Typst keeps using the originals in public/fonts.
// Run it after changing a font: node scripts/webfonts.mjs
import fs from 'node:fs'
import path from 'node:path'
import fontverter from 'fontverter'
import subset from 'subset-font'

/** Latin, Greek and Cyrillic, with the punctuation, currency signs and arrows a resume needs. */
const RANGES = [
  [0x20, 0x24f],
  [0x2c6, 0x2dd],
  [0x370, 0x3ff],
  [0x400, 0x45f],
  [0x1e00, 0x1eff],
  [0x2010, 0x203a],
  [0x20a0, 0x20bf],
  [0x2100, 0x2122],
  [0x2190, 0x2193],
  [0x2212, 0x2212],
  [0xfb00, 0xfb04],
]
const chars = RANGES.flatMap(([a, b]) =>
  Array.from({ length: b - a + 1 }, (_, i) => String.fromCodePoint(a + i)),
).join('')

fs.mkdirSync('public/webfonts', { recursive: true })
for (const file of fs.readdirSync('public/fonts').filter(f => /\.(otf|ttf)$/.test(f))) {
  const { name } = path.parse(file)
  const font = fs.readFileSync(`public/fonts/${file}`)
  // Lato's licence reserves its name for unchanged fonts, so it is only compressed.
  const web = name.startsWith('Lato')
    ? await fontverter.convert(font, 'woff2')
    : await subset(font, chars, { targetFormat: 'woff2' })
  fs.writeFileSync(`public/webfonts/${name}.woff2`, web)
  console.log(name, Math.round(web.length / 1024), 'kB')
}
