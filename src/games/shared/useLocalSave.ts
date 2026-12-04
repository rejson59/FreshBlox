import { useEffect, useRef } from 'react'
import { saveLocal } from '../../platform/local'
import { stamped } from './offline'

/**
 * Debounced persistence for the solo games.
 * Writes at most once per `delay` ms, and flushes on unmount / page hide so
 * closing the tab never loses the last few seconds of progress.
 */
export function useLocalSave<T extends object>(key: string, state: T, delay = 800) {
  const latest = useRef(state)
  latest.current = state

  useEffect(() => {
    const id = window.setTimeout(() => saveLocal(key, stamped(latest.current)), delay)
    return () => window.clearTimeout(id)
  }, [key, state, delay])

  useEffect(() => {
    const flush = () => saveLocal(key, stamped(latest.current))
    window.addEventListener('pagehide', flush)
    window.addEventListener('beforeunload', flush)
    return () => {
      flush()
      window.removeEventListener('pagehide', flush)
      window.removeEventListener('beforeunload', flush)
    }
  }, [key])
}
