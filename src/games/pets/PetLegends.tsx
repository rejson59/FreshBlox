import { useEffect, useMemo, useRef, useState } from 'react'
import { Egg, MousePointerClick, Sparkles, Trash2, Zap, Trophy } from 'lucide-react'
import type { Lang } from '../../data/locales'
import { readLocal } from '../../platform/local'
import { GameShell, fmtCoins, StatPill } from '../shared/GameShell'
import { describeAway, offlineSeconds } from '../shared/offline'
import { useLocalSave } from '../shared/useLocalSave'
import {
  EGGS, RARITY_COLOR, buyLuck, clickEarn, coinsPerSec, createPets, hatch, luckCost,
  petById, sellDuplicates, sellPet, tickPets, toggleEquip,
  type PetsState, type PetDef,
} from './sim'

function loadPets(): { state: PetsState; away: number; gained: number } {
  const saved = readLocal('petsSave') as (PetsState & { savedAt?: number }) | null
  if (!saved || !Array.isArray(saved.pets)) return { state: createPets(), away: 0, gained: 0 }
  const base: PetsState = { ...createPets(), ...saved }
  const away = offlineSeconds(saved)
  if (away < 5) return { state: base, away: 0, gained: 0 }
  const state = tickPets(base, away)
  return { state, away, gained: state.coins - base.coins }
}

export default function PetLegends({ lang, onBack }: { lang: Lang; onBack: () => void }) {
  const pl = lang === 'pl'
  const [boot] = useState(loadPets)
  const [state, setState] = useState<PetsState>(boot.state)
  const [awayNote, setAwayNote] = useState(boot.away > 30)
  const stateRef = useRef(state)
  stateRef.current = state
  const [hatching, setHatching] = useState(false)
  const [lastPet, setLastPet] = useState<PetDef | null>(null)
  const [filter, setFilter] = useState<'all' | 'equipped'>('all')
  const [floats, setFloats] = useState<{ id: number; x: number; y: number }[]>([])
  const idRef = useRef(0)

  useLocalSave('petsSave', state)
  useEffect(() => {
    const id = window.setInterval(() => setState((s) => tickPets(s, 1)), 1000)
    return () => window.clearInterval(id)
  }, [])

  const cps = coinsPerSec(state)
  const sortedPets = useMemo(() => {
    const list = [...state.pets].sort((a, b) => petById(b.petId).power - petById(a.petId).power)
    return filter === 'equipped' ? list.filter((p) => state.equipped.includes(p.uid)) : list
  }, [state.pets, state.equipped, filter])

  const doHatch = (eggId: string) => {
    if (hatching) return
    const egg = EGGS.find((e) => e.id === eggId)!
    if (state.coins < egg.cost) return
    setHatching(true)
    setLastPet(null)
    window.setTimeout(() => {
      const { state: next, pet } = hatch(stateRef.current, eggId)
      setState(next)
      setLastPet(pet)
      setHatching(false)
    }, 900)
  }

  const doClick = (e: React.MouseEvent) => {
    setState((s) => clickEarn(s))
    const id = ++idRef.current
    setFloats((f) => [...f.slice(-8), { id, x: e.clientX, y: e.clientY }])
    window.setTimeout(() => setFloats((f) => f.filter((x) => x.id !== id)), 900)
  }

  const luckC = luckCost(state)

  return (
    <GameShell lang={lang} title="Pet Legends" emoji="🐾" coins={state.coins} coinsPerSec={cps} onBack={onBack} accent="#a78bfa"
      extra={<span className="hidden rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5 text-xs font-bold sm:inline">🍀 ×{(1 + state.luckLevel * 0.15).toFixed(2)}</span>}>
      {awayNote && (
        <div className="mb-3 flex flex-wrap items-center gap-2 rounded-xl border border-emerald-400/40 bg-emerald-500/15 px-3 py-2 text-xs font-bold text-emerald-100">
          <span className="text-base">🌙</span>
          <span className="min-w-0 flex-1">{describeAway(boot.away, pl)} <span className="font-mono text-amber-300">+{fmtCoins(boot.gained)} 🪙</span></span>
          <button type="button" onClick={() => setAwayNote(false)} className="rounded-lg bg-white/10 px-2 py-1 text-[10px] font-black hover:bg-white/20">OK</button>
        </div>
      )}
      <div className="mb-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <StatPill label={pl ? 'Wylęgnięto' : 'Hatched'} value={`${state.totalHatched}`} accent="#c4b5fd" />
        <StatPill label={pl ? 'Pupile' : 'Pets'} value={`${state.pets.length}`} />
        <StatPill label={pl ? 'Zarobiono' : 'Earned'} value={fmtCoins(state.totalEarned)} accent="#fbbf24" />
        <StatPill label={pl ? 'Moc ekipy' : 'Team power'} value={`${state.equipped.reduce((s, u) => s + (state.pets.find((p) => p.uid === u) ? petById(state.pets.find((p) => p.uid === u)!.petId).power : 0), 0)}`} accent="#38bdf8" />
      </div>

      {/* click zone */}
      <button type="button" onClick={doClick} className="relative mb-4 flex w-full flex-col items-center gap-1 overflow-hidden rounded-3xl border-2 border-purple-400/40 bg-gradient-to-br from-purple-500/25 via-fuchsia-500/10 to-sky-500/15 px-4 py-6 transition active:scale-[0.99]">
        <MousePointerClick className="h-8 w-8 text-purple-300" />
        <span className="font-display text-xl font-extrabold">{pl ? 'Klikaj i zarabiaj!' : 'Click to earn!'}</span>
        <span className="font-mono text-sm font-bold text-amber-300">+{state.clickPower} 🪙 / klik</span>
        <span className="text-xs text-slate-300">{pl ? 'Wyposażone pupile zarabiają automatycznie' : 'Equipped pets earn automatically'}</span>
      </button>
      {floats.map((f) => (
        <span key={f.id} className="pointer-events-none fixed z-50 font-mono text-sm font-black text-amber-300" style={{ left: f.x, top: f.y, transform: 'translate(-50%,-100%)', animation: 'popUpFade 0.9s ease-out forwards' }}>+{state.clickPower}</span>
      ))}

      {/* hatch */}
      <h2 className="mb-2 flex items-center gap-2 text-sm font-extrabold uppercase tracking-wider text-slate-300"><Egg className="h-4 w-4 text-purple-300" /> {pl ? 'Wylęgaj jaja' : 'Hatch eggs'}</h2>
      <div className="mb-4 grid grid-cols-2 gap-2 lg:grid-cols-4">
        {EGGS.map((egg) => {
          const afford = state.coins >= egg.cost
          return (
            <button key={egg.id} type="button" disabled={hatching || !afford} onClick={() => doHatch(egg.id)}
              className={`flex flex-col items-center gap-1 rounded-2xl border-2 p-4 transition active:scale-95 ${afford ? 'border-white/20 bg-white/5 hover:border-purple-400/60' : 'cursor-not-allowed border-white/10 bg-white/5 opacity-60'}`}>
              <span className="text-5xl" style={{ filter: `drop-shadow(0 0 12px ${egg.color})` }}>{egg.emoji}</span>
              <span className="text-sm font-extrabold">{pl ? egg.namePl : egg.nameEn}</span>
              <span className="font-mono text-xs font-bold text-amber-300">{fmtCoins(egg.cost)} 🪙</span>
              <span className="text-[10px] text-slate-400">🍀 ×{egg.luck}</span>
            </button>
          )
        })}
      </div>

      {hatching && (
        <div className="mb-4 flex items-center justify-center gap-3 rounded-2xl border border-purple-400/40 bg-purple-500/15 p-5">
          <span className="animate-bounce text-5xl">🥚</span>
          <span className="font-display text-lg font-extrabold">{pl ? 'Wylęga się…' : 'Hatching…'}</span>
        </div>
      )}
      {lastPet && !hatching && (
        <div className="mb-4 flex items-center gap-4 rounded-2xl border-2 p-4" style={{ borderColor: RARITY_COLOR[lastPet.rarity], background: `${RARITY_COLOR[lastPet.rarity]}22` }}>
          <span className="text-6xl">{lastPet.emoji}</span>
          <div className="min-w-0 flex-1">
            <div className="text-xs font-black uppercase tracking-widest" style={{ color: RARITY_COLOR[lastPet.rarity] }}>{lastPet.rarity}</div>
            <div className="font-display text-xl font-extrabold">{pl ? lastPet.namePl : lastPet.nameEn}</div>
            <div className="font-mono text-xs text-slate-300">+{lastPet.coinsPerSec}/s · ⚡{lastPet.power}</div>
          </div>
          <Trophy className="h-8 w-8 shrink-0" style={{ color: RARITY_COLOR[lastPet.rarity] }} />
        </div>
      )}

      {/* luck + actions */}
      <div className="mb-4 flex flex-wrap gap-2">
        <button type="button" disabled={state.coins < luckC || state.luckLevel >= 10} onClick={() => setState((s) => buyLuck(s))}
          className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-400 px-4 py-2 text-xs font-black text-slate-950 disabled:cursor-not-allowed disabled:opacity-50">
          <Sparkles className="h-4 w-4" /> {pl ? `Szczęście +15% (${fmtCoins(luckC)})` : `Luck +15% (${fmtCoins(luckC)})`}
        </button>
        <button type="button" onClick={() => setState((s) => sellDuplicates(s))} className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 px-4 py-2 text-xs font-extrabold hover:bg-white/20">
          <Trash2 className="h-4 w-4" /> {pl ? 'Sprzedaj duplikaty' : 'Sell duplicates'}
        </button>
        <div className="ml-auto flex gap-1 rounded-xl border border-white/10 bg-white/5 p-1">
          {(['all', 'equipped'] as const).map((f) => (
            <button key={f} type="button" onClick={() => setFilter(f)} className={`rounded-lg px-3 py-1.5 text-xs font-extrabold ${filter === f ? 'bg-purple-400 text-slate-950' : 'text-slate-300'}`}>
              {f === 'all' ? (pl ? 'Wszystkie' : 'All') : (pl ? 'Ekipa' : 'Equipped')}
            </button>
          ))}
        </div>
      </div>

      {/* pets grid */}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
        {sortedPets.map((owned) => {
          const def = petById(owned.petId)
          const eq = state.equipped.includes(owned.uid)
          return (
            <div key={owned.uid} className={`rounded-2xl border-2 p-3 transition ${eq ? 'bg-white/10' : 'border-white/10 bg-white/5'}`} style={{ borderColor: eq ? RARITY_COLOR[def.rarity] : undefined }}>
              <div className="flex items-start justify-between">
                <span className="text-4xl">{def.emoji}</span>
                <span className="rounded-md px-1.5 py-0.5 text-[9px] font-black uppercase text-slate-950" style={{ background: RARITY_COLOR[def.rarity] }}>{def.rarity}</span>
              </div>
              <div className="mt-1 truncate font-extrabold">{pl ? def.namePl : def.nameEn}</div>
              <div className="font-mono text-[11px] text-slate-400">+{def.coinsPerSec}/s · ⚡{def.power}</div>
              <div className="mt-2 flex gap-1.5">
                <button type="button" onClick={() => setState((s) => toggleEquip(s, owned.uid))}
                  className={`flex flex-1 items-center justify-center gap-1 rounded-lg px-2 py-1.5 text-[11px] font-black ${eq ? 'bg-purple-400 text-slate-950' : 'bg-white/10 text-white hover:bg-white/20'}`}>
                  <Zap className="h-3 w-3" /> {eq ? (pl ? 'W ekipie ✓' : 'Equipped ✓') : (pl ? 'Wyposaż' : 'Equip')}
                </button>
                <button type="button" onClick={() => setState((s) => sellPet(s, owned.uid))} title={pl ? 'Sprzedaj' : 'Sell'} className="rounded-lg bg-white/10 px-2 py-1.5 text-[11px] font-bold hover:bg-rose-500/30">💰</button>
              </div>
            </div>
          )
        })}
        {sortedPets.length === 0 && <p className="col-span-full py-8 text-center text-sm text-slate-400">{pl ? 'Brak pupili — wylęgaj jajo!' : 'No pets — hatch an egg!'}</p>}
      </div>
      <p className="mt-3 text-center text-xs text-slate-500">{pl ? 'Max 3 pupile w ekipie. Najlepsze automatycznie się wyposażają przy wylęgu.' : 'Max 3 equipped pets. Best ones auto-equip on hatch.'}</p>
    </GameShell>
  )
}
