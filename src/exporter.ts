// PDF, LaTeX and backup downloads.
import type { Resume } from './model.ts'
import { toTemplate } from './model.ts'
import { pdf } from './engine.ts'
import { latex } from './latex.ts'
export async function download(
  kind: 'pdf' | 'tex' | 'json',
  doc: Resume,
  active: string | null,
): Promise<string> {
  const v = doc.variants.find(x => x.id === active)?.name,
    person = () => {
      try {
        return toTemplate(doc, active).name
      } catch {
        return ''
      }
    },
    stem = [person() || 'Resume', v]
      .filter(Boolean)
      .join(' - ')
      .replace(/[\\/:*?"<>|]/g, '')
  const body =
    kind === 'pdf'
      ? new Blob([(await pdf(toTemplate(doc, active))) as BlobPart], { type: 'application/pdf' })
      : kind === 'tex'
        ? new Blob([latex(doc, active)], { type: 'text/plain' })
        : new Blob([JSON.stringify(doc, null, 2)], { type: 'application/json' })
  const name = `${stem}.${kind}`,
    a = document.createElement('a')
  a.href = URL.createObjectURL(body)
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 5000)
  return name
}
