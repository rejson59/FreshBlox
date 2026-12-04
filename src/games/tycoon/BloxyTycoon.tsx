import { useEffect, useState } from 'react'
import { Factory, MousePointerClick, RotateCcw, TrendingUp, Zap } from 'lucide-react'
import type { Lang } from '../../data/locales'
import { readLocal } from '../../platform/local'
import { GameShell, fmtCoins, StatPill } from '../shared/GameShell'
import { describeAway, offlineSeconds } from '../shared/offline'
import { useLocalSave } from '../shared/useLocalSave'
import {
  DROPPERS, UPGRADES, buyDropper, buyUpgrade, clickValue, createTycoon, doClick,
  doPrestige, dropperCost, fmt, incomePerSec, prestigeGain, tickTycoon, upgradeCost,
  type TycoonState,
} from './sim'

function loadTycoon(): { state: TycoonState; away: number; gained: number } {
  const saved = readLocal('tycoonSave') as (TycoonState & { savedAt?: number }) | null
  if (!saved || typeof saved.coins !== 'number') return { state: createTycoon(), away: 0, gained: 0 }
  const base: TycoonState = { ...createTycoon(), ...saved }
  const away = offlineSeconds(saved)
  if (away < 5 || incomePerSec(base) <= 0) return { state: base, away: 0, gained: 0 }
  const state = tickTycoon(base, away)
  return { state, away, gained: state.coins - base.coins }
}

export default function BloxyTycoon({ lang, onBack }: { lang: Lang; onBack: () => void }) {
  const pl = lang === 'pl'
  const [boot] = useState(loadTycoon)
  const [state, setState] = useState<TycoonState>(boot.state)
  const [awayNote, setAwayNote] = useState(boot.away > 30 && boot.gained > 0)
  const [big, setBig] = useState(false)
  const [floats, setFloats] = useState<{ id: number; x: number; y: number }[]>([])

  useLocalSave('tycoonSave', state)
  useEffect(() => {
    const id = window.setInterval(() => setState((s) => tickTycoon(s, 0.25)), 250)
    return () => window.clearInterval(id)
  }, [])

  const ips = incomePerSec(state)
  const cv = clickValue(state)
  const pg = prestigeGain(state)

  const handleClick = (e: React.MouseEvent) => {
    setState((s) => doClick(s))
    setBig(true)
    window.setTimeout(() => setBig(false), 120)
    const id = Date.now() + Math.random()
    setFloats((f) => [...f.slice(-10), { id, x: e.clientX, y: e.clientY }])
    window.setTimeout(() => setFloats((f) => f.filter((x) => x.id !== id)), 900)
  }

  return (
    <GameShell lang={lang} title="Bloxy Tycoon" emoji="🏭" coins={state.coins} coinsPerSec={ips} onBack={onBack} accent="#f59e0b"
      extra={<span className="hidden rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5 text-xs font-bold sm:inline">⭐ ×{state.prestigeMul.toFixed(2)}</span>}>
      {awayNote && (
        <div className="mb-3 flex flex-wrap items-center gap-2 rounded-xl border border-amber-400/40 bg-amber-500/15 px-3 py-2 text-xs font-bold text-amber-100">
          <span className="text-base">🌙</span>
          <span className="min-w-0 flex-1">{describeAway(boot.away, pl)} <span className="font-mono text-amber-300">+{fmt(boot.gained)} 🪙</span></span>
          <button type="button" onClick={() => setAwayNote(false)} className="rounded-lg bg-white/10 px-2 py-1 text-[10px] font-black hover:bg-white/20">OK</button>
        </div>
      )}
      <div className="mb-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <StatPill label={pl ? 'Kliknięcia' : 'Clicks'} value={`${state.totalClicks}`} />
        <StatPill label={pl ? 'Dochód / s' : 'Income / s'} value={fmt(ips)} accent="#4ade80" />
        <StatPill label={pl ? 'Zarobiono' : 'Earned'} value={fmt(state.totalEarned)} accent="#fbbf24" />
        <StatPill label={pl ? 'Prestige' : 'Prestige'} value={`${state.prestige} ⭐`} accent="#c4b5fd" />
      </div>

      {/* big clicker */}
      <button type="button" onClick={handleClick}
        className="relative mb-4 flex w-full flex-col items-center gap-2 overflow-hidden rounded-3xl border-2 border-amber-400/40 bg-gradient-to-br from-amber-500/20 via-orange-500/10 to-rose-500/10 px-4 py-8 transition active:scale-[0.99]">
        <span className={`flex h-28 w-28 items-center justify-center rounded-full border-4 border-amber-300/60 bg-gradient-to-br from-amber-400 to-orange-500 shadow-[0_0_40px_rgba(245,158,11,0.45)] transition-transform ${big ? 'scale-90' : 'scale-100'}`}>
          <MousePointerClick className="h-12 w-12 text-slate-950" />
        </span>
        <span className="font-display text-2xl font-extrabold">{pl ? 'Kliknij, aby zarobić!' : 'Click to earn!'}</span>
        <span className="font-mono text-sm font-bold text-amber-300">+{fmt(cv)} 🪙 / klik</span>
      </button>
      {floats.map((f) => (
        <span key={f.id} className="pointer-events-none fixed z-50 font-mono text-base font-black text-amber-300" style={{ left: f.x, top: f.y, transform: 'translate(-50%,-100%)', animation: 'popUpFade 0.9s ease-out forwards' }}>+{fmt(cv)}</span>
      ))}

      {/* droppers */}
      <h2 className="mb-2 flex items-center gap-2 text-sm font-extrabold uppercase tracking-wider text-slate-300"><Factory className="h-4 w-4 text-amber-300" /> {pl ? 'Fabryka — maszyny' : 'Factory — machines'}</h2>
      <div className="mb-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {DROPPERS.map((d) => {
          const owned = state.owned[d.id] ?? 0
          const cost = dropperCost(d, owned)
          const afford = state.coins >= cost
          return (
            <button key={d.id} type="button" disabled={!afford} onClick={() => setState((s) => buyDropper(s, d.id))}
              className={`flex items-center gap-3 rounded-2xl border-2 p-3 text-left transition active:scale-[0.98] ${afford ? 'border-white/20 bg-white/5 hover:border-amber-400/60' : 'cursor-not-allowed border-white/10 bg-white/5 opacity-60'}`}>
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-black/30 text-3xl">{d.emoji}</span>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-extrabold">{pl ? d.namePl : d.nameEn} <span className="font-mono text-xs text-slate-400">×{owned}</span></span>
                <span className="block text-xs text-slate-400">+{fmt(d.baseIncome)}/s {pl ? 'każda' : 'each'}</span>
              </span>
              <span className={`shrink-0 rounded-lg px-2.5 py-1.5 font-mono text-xs font-black ${afford ? 'bg-amber-400 text-slate-950' : 'bg-white/10 text-slate-400'}`}>{fmt(cost)} 🪙</span>
            </button>
          )
        })}
      </div>

      {/* upgrades */}
      <h2 className="mb-2 flex items-center gap-2 text-sm font-extrabold uppercase tracking-wider text-slate-300"><TrendingUp className="h-4 w-4 text-emerald-300" /> {pl ? 'Ulepszenia' : 'Upgrades'}</h2>
      <div className="mb-4 grid gap-2 sm:grid-cols-3">
        {UPGRADES.map((u) => {
          const owned = state.upgrades[u.id] ?? 0
          const maxed = owned >= u.max
          const cost = upgradeCost(u, owned)
          const afford = state.coins >= cost
          return (
            <div key={u.id} className="rounded-2xl border border-white/10 bg-white/5 p-4">
              <div className="flex items-center gap-2 font-extrabold"><span className="text-xl">{u.emoji}</span> {pl ? u.namePl : u.nameEn}</div>
              <div className="mt-1 text-xs text-slate-400">{pl ? u.descPl : u.descEn} · {owned}/{u.max}</div>
              <button type="button" disabled={maxed || !afford} onClick={() => setState((s) => buyUpgrade(s, u.id))}
                className={`mt-3 w-full rounded-xl px-3 py-2 text-xs font-black ${maxed ? 'bg-emerald-500/20 text-emerald-300' : afford ? 'bg-amber-400 text-slate-950 hover:brightness-110' : 'cursor-not-allowed bg-white/10 text-slate-500'}`}>
                {maxed ? 'MAX ✓' : `${fmt(cost)} 🪙`}
              </button>
            </div>
          )
        })}
      </div>

      {/* prestige */}
      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-purple-400/30 bg-purple-500/10 p-4">
        <RotateCcw className="h-6 w-6 text-purple-300" />
        <div className="min-w-0 flex-1">
          <div className="font-extrabold">{pl ? 'Prestige — nowy start, większy mnożnik' : 'Prestige — fresh start, bigger multiplier'}</div>
          <div className="text-xs text-slate-300">
            {pg > 0 ? (pl ? `Zresetuj fabrykę i zyskaj +${pg} ⭐ (×${(state.prestigeMul * (1 + pg * 0.25)).toFixed(2)})` : `Reset factory and gain +${pg} ⭐ (×${(state.prestigeMul * (1 + pg * 0.25)).toFixed(2)})`) : (pl ? 'Zarób 10 000, aby odblokować prestige.' : 'Earn 10,000 to unlock prestige.')}
          </div>
        </div>
        <button type="button" disabled={pg <= 0} onClick={() => setState((s) => doPrestige(s))}
          className="inline-flex items-center gap-1.5 rounded-xl bg-purple-400 px-4 py-2.5 text-xs font-black text-slate-950 disabled:cursor-not-allowed disabled:opacity-40">
          <Zap className="h-4 w-4" /> Prestige {pg > 0 ? `+${pg}` : ''}
        </button>
      </div>
    </GameShell>
  )
}
