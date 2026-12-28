import { toast, useApp } from './store.ts'
import { download } from './exporter.ts'
export async function save(kind: 'pdf' | 'tex' | 'json') {
  const { doc, active } = useApp.getState()
  if (!doc) return
  try {
    const file = await download(kind, doc, active)
    useApp.setState({ open: 'done', last: { file, kind }, editing: null, focus: null, say: `Saved ${file}` })
  } catch (e) {
    console.error(e)
    useApp.setState({ open: null })
    toast('That export didn’t work. Your resume is safe. Try again.')
  }
}
