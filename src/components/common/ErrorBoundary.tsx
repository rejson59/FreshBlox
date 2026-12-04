import React from 'react'

interface Props {
  children: React.ReactNode
  lang?: 'pl' | 'en'
}

interface State {
  error: Error | null
}

/** Keeps one broken widget (e.g. WebGL previews) from blanking the whole platform. */
export class ErrorBoundary extends React.Component<Props, State> {
  state: State = { error: null }

  static getDerivedStateFromError(error: Error): State {
    return { error }
  }

  componentDidCatch(error: Error) {
    console.error('[FreshBlox] UI error boundary:', error)
  }

  render() {
    if (!this.state.error) return this.props.children
    const pl = this.props.lang !== 'en'
    return (
      <div className="m-4 rounded-2xl border border-rose-400/30 bg-rose-500/10 p-5 text-center text-white">
        <div className="text-sm font-black">{pl ? 'Ten widok się zaciął' : 'This view crashed'}</div>
        <p className="mx-auto mt-1 max-w-md text-xs text-slate-300">
          {pl
            ? 'Gry solo nadal działają — wróć do hubu albo przeładuj stronę.'
            : 'Solo games still work — go back to the hub or reload the page.'}
        </p>
        <div className="mt-3 flex justify-center gap-2">
          <button
            type="button"
            onClick={() => {
              this.setState({ error: null })
              window.location.reload()
            }}
            className="rounded-lg bg-sky-400 px-3 py-1.5 text-xs font-black text-slate-950"
          >
            {pl ? 'Przeładuj' : 'Reload'}
          </button>
          <button
            type="button"
            onClick={() => this.setState({ error: null })}
            className="rounded-lg bg-white/10 px-3 py-1.5 text-xs font-black"
          >
            {pl ? 'Spróbuj ponownie' : 'Try again'}
          </button>
        </div>
      </div>
    )
  }
}
