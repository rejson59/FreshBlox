import { useEffect, useMemo, useRef, useState } from 'react'
import { Droplets, Sprout, ShoppingBag, TrendingUp, CloudSun, Sparkles, Package, Coins } from 'lucide-react'
import type { Lang } from '../../data/locales'
import { readLocal } from '../../platform/local'
import { GameShell, fmtCoins, StatPill } from '../shared/GameShell'
import { describeAway, offlineSeconds } from '../shared/offline'
import { useLocalSave } from '../shared/useLocalSave'
import {
  SEEDS, UPGRADES, buyUpgrade, createGarden, harvestAll, harvestPlot, isReady, plantSeed,
  seedById, speedMul, tickGarden, upgradeCost, waterPlot, weatherMul, sellMul,
  type GardenState, type SeedId, type Weather,
} from './sim'

const WEATHERS: { id: Weather; emoji: string; pl: string; en: string }[] = [
  { id: 'sunny', emoji: '☀️', pl: 'Słonecznie', en: 'Sunny' },
  { id: 'rain', emoji: '🌧️', pl: 'Deszcz ×1.6', en: 'Rain ×1.6' },
  { id: 'golden', emoji: '✨', pl: 'Złota Godzina', en: 'Golden Hour' },
]

function growthEmoji(plot: GardenState['plots'][number]): string {
  if (!plot.seedId) return '🟫'
  if (plot.progress >= 1) return seedById(plot.seedId).emoji
  if (plot.progress < 0.33) return '🌱'
  if (plot.progress < 0.66) return '🌿'
  return '🌸'
}

function loadGarden(): { state: GardenState; away: number } {
  const saved = readLocal('gardenSave') as (GardenState & { savedAt?: number }) | null
  if (!saved || !Array.isArray(saved.plots)) return { state: createGarden(), away: 0 }
  const base: GardenState = { ...createGarden(), ...saved }
  const away = offlineSeconds(saved)
  if (away < 5) return { state: base, away: 0 }
  return { state: tickGarden(base, away), away }
}

export default function FreshGarden({ lang, onBack }: { lang: Lang; onBack: () => void }) {
  const pl = lang === 'pl'
  const [boot] = useState(loadGarden)
  const [state, setState] = useState<GardenState>(boot.state)
  const [awayNote, setAwayNote] = useState(boot.away > 30)
  const [selectedSeed, setSelectedSeed] = useState<SeedId>('carrot')
  const [weather, setWeather] = useState<Weather>('sunny')
  const [toast, setToast] = useState<string | null>(null)
  const [tab, setTab] = useState<'garden' | 'shop' | 'upgrades'>('garden')
  const toastTimer = useRef<number | null>(null)

  useLocalSave('gardenSave', state)

  useEffect(() => {
    const id = window.setInterval(() => {
      setState((s) => tickGarden(s, 1, weatherMul(weather)))
    }, 1000)
    return () => window.clearInterval(id)
  }, [weather])

  // rotate weather every 45s
  useEffect(() => {
    const id = window.setInterval(() => {
      setWeather((w) => (w === 'sunny' ? 'rain' : w === 'rain' ? 'golden' : 'sunny'))
    }, 45000)
    return () => window.clearInterval(id)
  }, [])

  const showToast = (msg: string) => {
    setToast(msg)
    if (toastTimer.current) window.clearTimeout(toastTimer.current)
    toastTimer.current = window.setTimeout(() => setToast(null), 2200)
  }

  const readyCount = useMemo(() => state.plots.filter(isReady).length, [state.plots])
  const seed = seedById(selectedSeed)
  const wDef = WEATHERS.find((w) => w.id === weather)!

  const handlePlot = (idx: number) => {
    const plot = state.plots[idx]
    if (!plot) return
    if (isReady(plot)) {
      const s = seedById(plot.seedId!)
      const bonus = sellMul(weather)
      setState((st) => {
        const next = harvestPlot(st, idx)
        if (bonus !== 1 && next !== st) {
          const extra = Math.round(s.sell * (bonus - 1))
          return { ...next, coins: next.coins + extra, totalEarned: next.totalEarned + extra }
        }
        return next
      })
      showToast(pl ? `Zebrano: ${s.emoji} ${pl ? s.namePl : s.nameEn} +${fmtCoins(Math.round(s.sell * bonus))}` : `Harvested: ${s.emoji} ${s.nameEn} +${fmtCoins(Math.round(s.sell * bonus))}`)
      return
    }
    if (!plot.seedId) {
      setState((st) => {
        const next = plantSeed(st, idx, selectedSeed)
        if (next === st) showToast(pl ? 'Za mało monet!' : 'Not enough coins!')
        return next
      })
      return
    }
    if (!plot.watered) {
      setState((st) => waterPlot(st, idx))
      showToast(pl ? 'Podlano! ×2 szybciej 💧' : 'Watered! ×2 faster 💧')
    }
  }

  const waterAll = () => {
    setState((st) => {
      let next = st
      next.plots.forEach((_, i) => { next = waterPlot(next, i) })
      return next
    })
    showToast(pl ? 'Podlano wszystko! 💧' : 'Watered everything! 💧')
  }

  return (
    <GameShell lang={lang} title={pl ? 'Fresh Garden' : 'Fresh Garden'} emoji="🌻" coins={state.coins} onBack={onBack} accent="#22c55e"
      extra={<span className="hidden rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5 text-xs font-bold sm:inline">{wDef.emoji} {pl ? wDef.pl : wDef.en}</span>}>
      {awayNote && (
        <div className="mb-3 flex flex-wrap items-center gap-2 rounded-xl border border-emerald-400/40 bg-emerald-500/15 px-3 py-2 text-xs font-bold text-emerald-100">
          <span className="text-base">🌙</span>
          <span className="min-w-0 flex-1">{describeAway(boot.away, pl)}</span>
          <button type="button" onClick={() => setAwayNote(false)} className="rounded-lg bg-white/10 px-2 py-1 text-[10px] font-black hover:bg-white/20">OK</button>
        </div>
      )}

      {/* stats */}
      <div className="mb-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <StatPill label={pl ? 'Poziom' : 'Level'} value={`${state.level}`} accent="#4ade80" />
        <StatPill label={pl ? 'Zebrano' : 'Harvested'} value={`${state.totalHarvested}`} />
        <StatPill label={pl ? 'Zarobiono' : 'Earned'} value={fmtCoins(state.totalEarned)} accent="#fbbf24" />
        <StatPill label={pl ? 'Gotowe' : 'Ready'} value={`${readyCount}/${state.plots.length}`} accent="#38bdf8" />
      </div>

      {/* weather banner */}
      <div className="mb-4 flex flex-wrap items-center gap-2 rounded-2xl border border-white/10 bg-gradient-to-r from-emerald-500/15 to-sky-500/10 p-3">
        <CloudSun className="h-5 w-5 text-emerald-300" />
        <div className="min-w-0 flex-1">
          <div className="text-sm font-extrabold">{wDef.emoji} {pl ? wDef.pl : wDef.en}</div>
          <div className="text-xs text-slate-300">
            {weather === 'rain' ? (pl ? 'Rośliny rosną 60% szybciej!' : 'Crops grow 60% faster!') : weather === 'golden' ? (pl ? 'Sprzedaż +50% i wzrost +30%!' : 'Sell +50% and growth +30%!') : (pl ? 'Spokojny dzień na farmie.' : 'A calm day on the farm.')}
          </div>
        </div>
        <div className="flex gap-1">
          {WEATHERS.map((w) => (
            <button key={w.id} type="button" onClick={() => setWeather(w.id)} className={`rounded-lg px-2 py-1 text-xs font-bold transition ${weather === w.id ? 'bg-emerald-400 text-slate-950' : 'bg-white/10 text-white hover:bg-white/20'}`}>{w.emoji}</button>
          ))}
        </div>
      </div>

      {/* tabs */}
      <div className="mb-4 flex gap-1.5 rounded-2xl border border-white/10 bg-white/5 p-1">
        {([
          { id: 'garden', icon: Sprout, pl: 'Ogród', en: 'Garden' },
          { id: 'shop', icon: ShoppingBag, pl: 'Nasiona', en: 'Seeds' },
          { id: 'upgrades', icon: TrendingUp, pl: 'Ulepszenia', en: 'Upgrades' },
        ] as const).map((t) => {
          const Icon = t.icon
          const active = tab === t.id
          return (
            <button key={t.id} type="button" onClick={() => setTab(t.id)} className={`flex flex-1 items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-extrabold transition ${active ? 'bg-emerald-400 text-slate-950' : 'text-slate-300 hover:bg-white/10'}`}>
              <Icon className="h-4 w-4" /> {pl ? t.pl : t.en}
            </button>
          )
        })}
      </div>

      {tab === 'garden' && (
        <>
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm">
              <span>{seed.emoji}</span>
              <span className="font-bold">{pl ? seed.namePl : seed.nameEn}</span>
              <span className="font-mono text-xs text-amber-300">{fmtCoins(seed.cost)} 🪙</span>
              <span className="font-mono text-xs text-slate-400">{seed.growTime}s</span>
            </div>
            <button type="button" onClick={() => setTab('shop')} className="rounded-xl bg-white/10 px-3 py-2 text-xs font-extrabold hover:bg-white/20">{pl ? 'Zmień nasiono →' : 'Change seed →'}</button>
            {readyCount > 0 && (
              <button type="button" onClick={() => {
                const bonus = sellMul(weather)
                const extra = Math.round(state.plots.filter(isReady).reduce((sum, p) => sum + seedById(p.seedId!).sell, 0) * (bonus - 1))
                setState((s) => {
                  const next = harvestAll(s)
                  return extra > 0 && next !== s ? { ...next, coins: next.coins + extra, totalEarned: next.totalEarned + extra } : next
                })
                showToast(pl ? 'Zebrano wszystko! 🎉' : 'Harvested all! 🎉')
              }} className="ml-auto inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-4 py-2 text-xs font-black text-slate-950 hover:brightness-110">
                <Package className="h-4 w-4" /> {pl ? `Zbierz wszystko (${readyCount})` : `Harvest all (${readyCount})`}
              </button>
            )}
            {state.upgrades.can > 0 && (
              <button type="button" onClick={waterAll} className="inline-flex items-center gap-1.5 rounded-xl bg-sky-500 px-3 py-2 text-xs font-extrabold text-white hover:brightness-110">
                <Droplets className="h-4 w-4" /> {pl ? 'Podlej wszystko' : 'Water all'}
              </button>
            )}
          </div>

          <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-6">
            {state.plots.map((plot, i) => {
              const ready = isReady(plot)
              const s = plot.seedId ? seedById(plot.seedId) : null
              return (
                <button key={i} type="button" onClick={() => handlePlot(i)}
                  className={`relative flex aspect-square flex-col items-center justify-center gap-1 rounded-2xl border-2 p-2 transition active:scale-95 ${ready ? 'border-amber-400 bg-amber-400/15 shadow-[0_0_18px_rgba(251,191,36,0.35)]' : plot.seedId ? 'border-emerald-500/40 bg-emerald-500/10' : 'border-white/10 bg-[#3b2a1a]/60 hover:border-emerald-400/50'}`}>
                  <span className="text-3xl sm:text-4xl">{growthEmoji(plot)}</span>
                  {s && !ready && (
                    <>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-black/40">
                        <div className="h-full rounded-full bg-emerald-400 transition-all" style={{ width: `${Math.round(plot.progress * 100)}%` }} />
                      </div>
                      <span className="font-mono text-[9px] font-bold text-slate-300">{Math.round(plot.progress * 100)}%</span>
                    </>
                  )}
                  {ready && <span className="rounded-md bg-amber-400 px-1.5 py-0.5 text-[9px] font-black text-slate-950">{pl ? 'ZBIERZ!' : 'HARVEST!'}</span>}
                  {!plot.seedId && <span className="text-[9px] font-bold text-slate-400">{pl ? 'Posadź' : 'Plant'}</span>}
                  {plot.watered && plot.seedId && !ready && <span className="absolute right-1.5 top-1.5 text-xs">💧</span>}
                </button>
              )
            })}
          </div>
          <p className="mt-3 text-center text-xs text-slate-400">
            {pl ? 'Kliknij pustą grządkę aby posadzić · kliknij roślinę aby podlać · kliknij gotową aby zebrać' : 'Click empty plot to plant · click plant to water · click ready crop to harvest'}
          </p>
        </>
      )}

      {tab === 'shop' && (
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {SEEDS.map((s) => {
            const active = selectedSeed === s.id
            const afford = state.coins >= s.cost
            return (
              <button key={s.id} type="button" onClick={() => setSelectedSeed(s.id)}
                className={`flex items-center gap-3 rounded-2xl border-2 p-3 text-left transition ${active ? 'border-emerald-400 bg-emerald-400/15' : 'border-white/10 bg-white/5 hover:border-white/25'} ${!afford ? 'opacity-70' : ''}`}>
                <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-black/30 text-3xl">{s.emoji}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-extrabold">{pl ? s.namePl : s.nameEn}</span>
                  <span className="block text-xs text-slate-400">{s.growTime}s · {pl ? 'sprzedaż' : 'sell'} {fmtCoins(s.sell)} · +{s.xp} XP</span>
                  <span className={`mt-1 inline-block rounded-md px-1.5 py-0.5 text-[9px] font-black uppercase ${s.rarity === 'legendary' ? 'bg-amber-400 text-slate-950' : s.rarity === 'epic' ? 'bg-purple-500 text-white' : s.rarity === 'rare' ? 'bg-sky-500 text-white' : 'bg-slate-600 text-white'}`}>{s.rarity}</span>
                </span>
                <span className={`flex items-center gap-1 rounded-lg px-2.5 py-1.5 font-mono text-xs font-black ${afford ? 'bg-amber-400 text-slate-950' : 'bg-white/10 text-slate-400'}`}>
                  <Coins className="h-3.5 w-3.5" />{fmtCoins(s.cost)}
                </span>
              </button>
            )
          })}
        </div>
      )}

      {tab === 'upgrades' && (
        <div className="grid gap-2 sm:grid-cols-3">
          {UPGRADES.map((u) => {
            const owned = state.upgrades[u.id]
            const maxed = owned >= u.max
            const cost = upgradeCost(u, owned)
            const afford = state.coins >= cost
            return (
              <div key={u.id} className="rounded-2xl border border-white/10 bg-white/5 p-4">
                <div className="font-extrabold">{pl ? u.namePl : u.nameEn}</div>
                <div className="mt-1 text-xs text-slate-400">{pl ? u.descPl : u.descEn}</div>
                <div className="mt-2 font-mono text-xs text-slate-300">{owned}/{u.max}</div>
                <button type="button" disabled={maxed || !afford} onClick={() => setState((s) => buyUpgrade(s, u.id))}
                  className={`mt-3 w-full rounded-xl px-3 py-2 text-xs font-black transition ${maxed ? 'bg-emerald-500/20 text-emerald-300' : afford ? 'bg-amber-400 text-slate-950 hover:brightness-110' : 'cursor-not-allowed bg-white/10 text-slate-500'}`}>
                  {maxed ? (pl ? 'MAX ✓' : 'MAX ✓') : `${fmtCoins(cost)} 🪙`}
                </button>
              </div>
            )
          })}
          <div className="rounded-2xl border border-white/10 bg-white/5 p-4 sm:col-span-3">
            <div className="flex items-center gap-2 text-sm font-bold"><Sparkles className="h-4 w-4 text-emerald-300" /> {pl ? 'Szybkość wzrostu' : 'Growth speed'}: ×{speedMul(state).toFixed(2)}</div>
            <div className="mt-1 text-xs text-slate-400">{pl ? 'Podlewanie daje ×2. Deszcz ×1.6. Złota Godzina: sprzedaż +50%.' : 'Watering gives ×2. Rain ×1.6. Golden Hour: sell +50%.'}</div>
          </div>
        </div>
      )}

      {toast && <div className="fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded-xl border border-emerald-400/40 bg-slate-950/95 px-4 py-2.5 text-sm font-bold shadow-2xl">{toast}</div>}
    </GameShell>
  )
}
