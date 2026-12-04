/**
 * Shared helpers for the solo 2D worlds: versioned local saves + idle offline catch-up.
 */

export const MAX_OFFLINE_SECONDS = 8 * 60 * 60

export interface SavedEnvelope {
  savedAt?: number
}

/** Seconds the player was away, clamped to [0, cap]. */
export function offlineSeconds(saved: SavedEnvelope | null, now = Date.now(), cap = MAX_OFFLINE_SECONDS): number {
  if (!saved || typeof saved.savedAt !== 'number') return 0
  const raw = (now - saved.savedAt) / 1000
  if (!Number.isFinite(raw) || raw <= 0) return 0
  return Math.min(cap, raw)
}

/** Attach a timestamp so the next session can award offline progress. */
export function stamped<T extends object>(state: T, now = Date.now()): T & { savedAt: number } {
  return { ...state, savedAt: now }
}

export function describeAway(seconds: number, pl: boolean): string {
  const h = Math.floor(seconds / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  const time = h > 0 ? `${h}h ${m}m` : `${Math.max(1, m)}m`
  return pl ? `Byłeś poza grą ${time} — farma pracowała dalej!` : `You were away for ${time} — your game kept running!`
}
