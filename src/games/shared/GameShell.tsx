import React from 'react'
import { ArrowLeft, Coins } from 'lucide-react'
import type { Lang } from '../../data/locales'

export function fmtCoins(n: number): string {
  if (n < 1000) return Math.floor(n).toLocaleString('pl-PL')
  const units = ['K', 'M', 'B', 'T']
  let u = -1
  let v = n
  while (v >= 1000 && u < units.length - 1) {
    v /= 1000
    u++
  }
  return `${v.toFixed(v >= 100 ? 0 : 1)}${units[u]}`
}

export function GameShell({
  lang,
  title,
  emoji,
  coins,
  coinsPerSec,
  onBack,
  accent,
  children,
  extra,
}: {
  lang: Lang
  title: string
  emoji: string
  coins: number
  coinsPerSec?: number
  onBack: () => void
  accent: string
  children: React.ReactNode
  extra?: React.ReactNode
}) {
  const pl = lang === 'pl'
  return (
    <div className="min-h-dvh w-full text-white" style={{ background: 'linear-gradient(180deg,#071524 0%,#0a1f33 55%,#071524 100%)' }}>
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#071524]/90 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl items-center gap-2 px-3 py-2.5 sm:gap-3 sm:px-5">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 text-xs font-extrabold transition hover:bg-white/10"
          >
            <ArrowLeft className="h-4 w-4" />
            <span className="hidden sm:inline">{pl ? 'Odkrywaj' : 'Discover'}</span>
          </button>
          <div className="flex min-w-0 items-center gap-2">
            <span className="text-2xl">{emoji}</span>
            <div className="min-w-0">
              <h1 className="truncate font-display text-base font-extrabold leading-tight sm:text-lg">{title}</h1>
              <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">FreshBlox · {pl ? 'Gra solo' : 'Solo game'}</p>
            </div>
          </div>
          <div className="ml-auto flex items-center gap-2">
            {extra}
            <div className="flex items-center gap-2 rounded-xl border border-amber-400/30 bg-amber-400/10 px-3 py-1.5">
              <Coins className="h-4 w-4 text-amber-300" />
              <div className="leading-none">
                <div className="font-mono text-sm font-black text-amber-200">{fmtCoins(coins)}</div>
                {coinsPerSec !== undefined && coinsPerSec > 0 && (
                  <div className="mt-0.5 font-mono text-[9px] font-bold text-amber-300/80">+{fmtCoins(coinsPerSec)}/s</div>
                )}
              </div>
            </div>
          </div>
        </div>
        <div className="h-0.5 w-full" style={{ background: `linear-gradient(90deg, ${accent}, transparent)` }} />
      </header>
      <main className="mx-auto w-full max-w-6xl px-3 pb-10 pt-4 sm:px-5">{children}</main>
    </div>
  )
}

export function StatPill({ label, value, accent }: { label: string; value: string; accent?: string }) {
  return (
    <div className="rounded-xl border border-white/10 bg-white/5 px-3 py-2">
      <div className="text-[9px] font-extrabold uppercase tracking-widest text-slate-400">{label}</div>
      <div className="mt-0.5 font-mono text-sm font-black" style={{ color: accent ?? '#fff' }}>{value}</div>
    </div>
  )
}
