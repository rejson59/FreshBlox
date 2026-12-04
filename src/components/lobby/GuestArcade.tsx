import type { Lang } from '../../data/locales'
import { FreshBloxLogo, FreshBloxWordmark } from '../brand/FreshBloxBrand'
import { ArrowRight, Gamepad2, LogIn, Sparkles, WifiOff } from 'lucide-react'

export type GuestGameId = 'garden' | 'pets' | 'tycoon' | 'duel' | 'racing'

interface GuestGame {
  id: GuestGameId
  cover: string
  emoji: string
  title: string
  tagPl: string
  tagEn: string
  descPl: string
  descEn: string
  accent: string
}

const GAMES: GuestGame[] = [
  {
    id: 'garden',
    cover: '/worlds/garden.webp',
    emoji: '🌻',
    title: 'Fresh Garden',
    tagPl: 'Nowe · Solo',
    tagEn: 'New · Solo',
    descPl: 'Sadź, podlewaj i zbieraj plony. Pogoda i ulepszenia czekają.',
    descEn: 'Plant, water and harvest. Weather events and upgrades await.',
    accent: '#4ade80',
  },
  {
    id: 'pets',
    cover: '/worlds/pets.webp',
    emoji: '🐾',
    title: 'Pet Legends',
    tagPl: 'Nowe · Kolekcja',
    tagEn: 'New · Collection',
    descPl: 'Wylęgaj jaja i kolekcjonuj 12 pupili w pięciu rzadkościach.',
    descEn: 'Hatch eggs and collect 12 pets across five rarities.',
    accent: '#c4b5fd',
  },
  {
    id: 'tycoon',
    cover: '/worlds/tycoon.webp',
    emoji: '🏭',
    title: 'Bloxy Tycoon',
    tagPl: 'Nowe · Idle',
    tagEn: 'New · Idle',
    descPl: 'Buduj fabrykę, kupuj maszyny i odblokuj prestige.',
    descEn: 'Build a factory, buy machines and unlock prestige.',
    accent: '#fbbf24',
  },
  {
    id: 'duel',
    cover: '/worlds/duel.webp',
    emoji: '⚔️',
    title: 'Blok Brawl',
    tagPl: 'PvP 1v1 · Bot',
    tagEn: '1v1 PvP · Bot',
    descPl: 'Zepchnij rywala z platformy. Zagraj z botem lub na kod pokoju.',
    descEn: 'Shove your rival off the platform. Play a bot or use a room code.',
    accent: '#38bdf8',
  },
  {
    id: 'racing',
    cover: '/worlds/kart.webp',
    emoji: '🏎️',
    title: 'Turbo Kart',
    tagPl: 'Solo · 3 boty',
    tagEn: 'Solo · 3 AI',
    descPl: 'Trzy okrążenia, trzech rywali i doładowanie na finiszu.',
    descEn: 'Three laps, three rivals and a boost on the finish straight.',
    accent: '#38bdf8',
  },
]

export function GuestArcade({
  lang,
  onPlay,
  onSignIn,
  onToggleLang,
}: {
  lang: Lang
  onPlay: (game: GuestGameId) => void
  onSignIn: () => void
  onToggleLang: () => void
}) {
  const pl = lang === 'pl'
  return (
    <div className="min-h-dvh w-full text-white" style={{ background: 'radial-gradient(1200px 600px at 15% -10%, #123 0%, #071524 45%, #050d18 100%)' }}>
      <header className="mx-auto flex w-full max-w-6xl items-center gap-3 px-4 py-4 sm:px-6">
        <FreshBloxLogo size={34} />
        <FreshBloxWordmark mode="dark" size="sm" />
        <div className="ml-auto flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleLang}
            className="rounded-lg border border-white/15 bg-white/5 px-2.5 py-1.5 text-[11px] font-black uppercase tracking-wide hover:bg-white/10"
          >
            {lang === 'pl' ? 'EN' : 'PL'}
          </button>
          <button
            type="button"
            onClick={onSignIn}
            className="inline-flex items-center gap-1.5 rounded-lg bg-sky-400 px-3 py-1.5 text-xs font-black text-slate-950 hover:brightness-110"
          >
            <LogIn className="h-3.5 w-3.5" />
            {pl ? 'Zaloguj się' : 'Sign in'}
          </button>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl px-4 pb-14 sm:px-6">
        <section className="mt-2 overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-emerald-500/20 via-sky-500/10 to-purple-500/20 p-6 sm:p-9">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/40 bg-emerald-400/15 px-3 py-1 text-[11px] font-black uppercase tracking-widest text-emerald-200">
            <Sparkles className="h-3.5 w-3.5" /> {pl ? 'Tryb gościa' : 'Guest mode'}
          </span>
          <h1 className="mt-3 font-display text-3xl font-black leading-tight sm:text-4xl">
            {pl ? 'Zagraj od razu — bez konta.' : 'Play right away — no account needed.'}
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-300">
            {pl
              ? 'Świeże gry solo działają w pełni offline: postęp zapisuje się na tym urządzeniu. Konto odblokuje ranking, znajomych i wspólne światy 3D.'
              : 'Fresh solo games run fully offline: progress is saved on this device. An account unlocks leaderboards, friends and shared 3D worlds.'}
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-2 text-[11px] font-bold text-slate-300">
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-950/40 px-2.5 py-1">
              <WifiOff className="h-3.5 w-3.5 text-emerald-300" /> {pl ? 'Bez internetu' : 'Works offline'}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-950/40 px-2.5 py-1">
              <Gamepad2 className="h-3.5 w-3.5 text-sky-300" /> {pl ? 'Zapis lokalny' : 'Local save'}
            </span>
          </div>
        </section>

        <h2 className="mt-7 mb-3 text-sm font-black uppercase tracking-[0.2em] text-slate-400">
          {pl ? 'Wybierz grę' : 'Pick a game'}
        </h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {GAMES.map((g) => (
            <button
              key={g.id}
              type="button"
              onClick={() => onPlay(g.id)}
              className="group relative flex flex-col overflow-hidden rounded-2xl border border-white/10 bg-white/5 text-left transition hover:-translate-y-1 hover:border-white/25 hover:shadow-[0_18px_40px_-18px_rgba(56,189,248,0.55)]"
            >
              <div className="relative aspect-[16/10] w-full overflow-hidden">
                <img src={g.cover} alt={g.title} className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" draggable={false} />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#050d18] via-[#050d18]/25 to-transparent" />
                <span className="absolute left-2.5 top-2.5 rounded-md px-2 py-0.5 text-[10px] font-black text-slate-950" style={{ background: g.accent }}>
                  {pl ? g.tagPl : g.tagEn}
                </span>
                <span className="absolute bottom-2.5 left-3 text-3xl drop-shadow-lg">{g.emoji}</span>
              </div>
              <div className="flex flex-1 flex-col gap-1 p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display text-base font-extrabold">{g.title}</span>
                  <ArrowRight className="h-4 w-4 shrink-0 text-slate-400 transition-transform group-hover:translate-x-1 group-hover:text-white" />
                </div>
                <p className="text-xs leading-relaxed text-slate-400">{pl ? g.descPl : g.descEn}</p>
              </div>
            </button>
          ))}
        </div>

        <div className="mt-8 flex flex-col items-center gap-2 rounded-2xl border border-white/10 bg-white/5 px-4 py-5 text-center">
          <p className="text-sm font-bold">{pl ? 'Chcesz więcej? Konto jest darmowe.' : 'Want more? Accounts are free.'}</p>
          <p className="text-xs text-slate-400">
            {pl ? 'Lobby 3D, rankingi, znajomi, czat i wspólne światy.' : '3D lobby, leaderboards, friends, chat and shared worlds.'}
          </p>
          <button type="button" onClick={onSignIn} className="mt-1 rounded-xl bg-sky-400 px-4 py-2 text-xs font-black text-slate-950 hover:brightness-110">
            {pl ? 'Utwórz konto lub zaloguj się' : 'Create an account or sign in'}
          </button>
        </div>
      </main>
    </div>
  )
}
