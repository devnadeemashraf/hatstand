// If a screen breaks, people still get a way out and a copy of their work.
import { Component, type ReactNode } from 'react'
import { save } from './save.ts'
import { close, useApp } from './store.ts'

const ISSUES = 'https://github.com/devnadeemashraf/hatstand/issues'

export class Safety extends Component<{ children: ReactNode }, { broken: boolean }> {
  state = { broken: false }
  static getDerivedStateFromError = () => ({ broken: true })
  componentDidCatch(error: Error) {
    console.error(error)
  }
  render() {
    if (!this.state.broken) return this.props.children
    const open = !!useApp.getState().doc
    return (
      <main className="broken" role="alert">
        <h1>Something went wrong</h1>
        <p>
          {open
            ? 'This resume couldn’t be shown. It is still saved on this device.'
            : 'The start screen couldn’t be shown. Your resumes are still saved on this device.'}
        </p>
        <div className="row">
          {open ? (
            <>
              <button className="btn primary" onClick={close}>
                All resumes
              </button>
              <button className="btn" onClick={() => save('json')}>
                Save a backup
              </button>
            </>
          ) : (
            <button className="btn primary" onClick={() => location.reload()}>
              Reload
            </button>
          )}
        </div>
        <p>
          <a href={ISSUES}>Report the problem</a>. Leave your personal details out of it.
        </p>
      </main>
    )
  }
}
