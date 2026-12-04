import React, { useMemo, useState } from 'react'
import { ArrowRight, Gamepad2, LogIn, Search, Sparkles, UserPlus, X } from 'lucide-react'
import type { Lang } from '../../data/locales'
import type { WorldKind } from '../../data/catalog'
import { getThemeTokens } from '../../data/brandTheme'
import { createDefaultProfile, type PlayerProfile } from '../../store/usePlayerStore'
import { readLocal, saveLocal } from '../../platform/local'
import { FreshBloxLogo, FreshBloxWordmark } from '../brand/FreshBloxBrand'
import { HomeBentoView } from './HomeBentoView'
import { ErrorBoundary } from '../common/ErrorBoundary'

export type GuestGameId = 'garden' | 'pets' | 'tycoon' | 'duel' | 'racing' | 'obby'

const ACCOUNT_ONLY: Record<string, { pl: string; en: string }> = {
  lobby: { pl: 'Lobby Główne 3D', en: 'Main 3D Lobby' },
  arena: { pl: 'Portal Arena', en: 'Portal Arena' },
  frisbee: { pl: 'Frisbee King', en: 'Frisbee King' },
  account: { pl: 'Konta w tym podglądzie', en: 'Accounts in this preview' },
  signin: { pl: 'Konta w tym podglądzie', en: 'Accounts in this preview' },
  avatar: { pl: 'Szatnia awatarów', en: 'Avatar Wardrobe' },
  social: { pl: 'Profil i znajomi', en: 'Profile & friends' },
  party: { pl: 'Drużyna (Party)', en: 'Party / Squad' },
}

/** Builds a local demo profile whose rank reflects progress saved by the solo games. */
function buildGuestProfile(pl: boolean): PlayerProfile {
  const base = createDefaultProfile()
  const rnd = base.freshTag.replace(/[^0-9]/g, '').slice(0, 2) || '01'
  const identity = readLocal('guestIdentity') as Pick<PlayerProfile, 'playerId' | 'username' | 'freshTag'> | null
  const garden = readLocal('gardenSave') as { xp?: number; totalEarned?: number; totalHarvested?: number } | null
  const pets = readLocal('petsSave') as { totalEarned?: number; totalHatched?: number } | null
  const tycoon = readLocal('tycoonSave') as { totalEarned?: number; prestige?: number; totalClicks?: number } | null
  const practice = readLocal('parkourPractice') as { best?: number; completions?: number } | null
  const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : 0)

  const xp = Math.round(
    num(garden?.xp) +
      num(pets?.totalHatched) * 40 +
      num(practice?.completions) * 60 +
      (num(garden?.totalEarned) + num(pets?.totalEarned) + num(tycoon?.totalEarned)) / 50,
  )
  const gems = Math.round(
    (num(garden?.totalEarned) + num(pets?.totalEarned)) / 1500 + num(tycoon?.totalEarned) / 2500 + num(practice?.completions) * 2,
  )

  const profile: PlayerProfile = {
    ...base,
    playerId: identity?.playerId ?? base.playerId,
    username: identity?.username ?? `${pl ? 'Gość' : 'Guest'}${rnd}`,
    freshTag: identity?.freshTag ?? base.freshTag,
    xp,
    freshGems: gems,
    freshCoins: Math.round(num(garden?.totalEarned) + num(pets?.totalEarned) + num(tycoon?.totalEarned)),
    obbyBestStage: Math.min(500, Math.max(1, Math.round(num(practice?.best) || 1))),
    obbyCompletions: num(practice?.completions),
  }
  saveLocal('guestIdentity', { playerId: profile.playerId, username: profile.username, freshTag: profile.freshTag })
  return profile
}

const DEMO_BOARD = [
  { id: 'g1', username: 'GardenKing', freshTag: '#FB-1042', xp: 4820, obbyBestStage: 187, obbyCompletions: 42, obbyBestTimeMs: 65210, lastWorld: 'obby' as WorldKind, lastRoom: 'OBBY-1', isOnline: true },
  { id: 'g2', username: 'PetHunter', freshTag: '#FB-2231', xp: 4210, obbyBestStage: 152, obbyCompletions: 31, obbyBestTimeMs: 70110, lastWorld: 'obby' as WorldKind, lastRoom: 'OBBY-1', isOnline: true },
  { id: 'g3', username: 'BloxyBoss', freshTag: '#FB-3390', xp: 3980, obbyBestStage: 133, obbyCompletions: 27, obbyBestTimeMs: 74300, lastWorld: 'obby' as WorldKind, lastRoom: 'OBBY-1', isOnline: true },
]

export function GuestHub({
  lang,
  onPlay,
  onSignIn,
  onToggleLang,
  accountAvailable = true,
}: {
  lang: Lang
  onPlay: (game: GuestGameId) => void
  onSignIn: () => void
  onToggleLang: () => void
  /** False when this deployment has no account backend (local preview). */
  accountAvailable?: boolean
}) {
  const pl = lang === 'pl'
  const tokens = getThemeTokens('dark')
  const [profile, setProfile] = useState<PlayerProfile>(() => buildGuestProfile(pl))
  const [query, setQuery] = useState('')
  const [gate, setGate] = useState<string | null>(null)

  const board = useMemo(() => DEMO_BOARD, [])
  const openGate = (key: string) => setGate(key)
  const gateLabel = gate ? (pl ? ACCOUNT_ONLY[gate]?.pl : ACCOUNT_ONLY[gate]?.en) ?? (pl ? 'Ta funkcja' : 'This feature') : ''

  const handleEnterWorld = (world: WorldKind, _roomId: string) => {
    if (world === 'racing' || world === 'obby') onPlay(world)
    else openGate(world)
  }

  const claimQuest = (questId: string) => {
    setProfile((p) => ({
      ...p,
      quests: { ...p.quests, claimed: { ...p.quests.claimed, [questId]: true } },
    }))
  }

  return (
    <div className="flex min-h-dvh w-full flex-col" style={{ background: tokens.pageBg, color: tokens.textPrimary }}>
      <header
        className="sticky top-0 z-40 flex h-14 shrink-0 items-center gap-2 border-b px-3 backdrop-blur-xl sm:gap-3 sm:px-5"
        style={{ background: tokens.navBg, borderColor: 'rgba(148,163,184,0.16)' }}
      >
        <div className="flex shrink-0 items-center gap-2">
          <FreshBloxLogo size={30} />
          <span className="hidden sm:block">
            <FreshBloxWordmark mode="dark" size="sm" />
          </span>
        </div>

        <label className="ml-1 flex h-9 min-w-0 flex-1 items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-2.5 sm:max-w-md">
          <Search className="h-4 w-4 shrink-0 text-slate-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={pl ? 'Szukaj gry…' : 'Search games…'}
            className="w-full min-w-0 bg-transparent text-xs font-semibold text-white outline-none placeholder:text-slate-500"
            aria-label={pl ? 'Szukaj gry' : 'Search games'}
          />
        </label>

        <span className="ml-auto hidden items-center gap-1.5 rounded-lg border border-emerald-400/30 bg-emerald-400/10 px-2.5 py-1.5 text-[10px] font-black uppercase tracking-widest text-emerald-300 md:inline-flex">
          <Sparkles className="h-3.5 w-3.5" /> {pl ? 'Tryb gościa' : 'Guest mode'}
        </span>
        <button
          type="button"
          onClick={onToggleLang}
          className="rounded-lg border border-white/15 bg-white/5 px-2.5 py-1.5 text-[11px] font-black uppercase hover:bg-white/10"
          title={pl ? 'Zmień język' : 'Switch language'}
        >
          {pl ? 'EN' : 'PL'}
        </button>
        <button
          type="button"
          onClick={accountAvailable ? onSignIn : () => openGate('signin')}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-sky-400 px-2.5 py-1.5 text-[11px] font-black text-slate-950 hover:brightness-110 sm:px-3"
        >
          <LogIn className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">{accountAvailable ? (pl ? 'Zaloguj się' : 'Sign in') : pl ? 'Konta' : 'Accounts'}</span>
        </button>
      </header>

      <div className="flex flex-wrap items-center gap-2 border-b border-white/10 bg-white/[0.03] px-3 py-2 text-[11px] font-bold text-slate-300 sm:px-5">
        <Gamepad2 className="h-3.5 w-3.5 text-sky-400" />
        <span>{pl ? 'Grasz bez konta — postęp zapisuje się na tym urządzeniu.' : 'Playing without an account — progress stays on this device.'}</span>
        <button type="button" onClick={() => openGate('party')} className="ml-auto inline-flex items-center gap-1 font-black text-sky-300 hover:underline">
          {pl ? 'Co daje konto?' : 'What do accounts unlock?'} <ArrowRight className="h-3 w-3" />
        </button>
      </div>

      <main className="min-h-0 flex-1 overflow-y-auto">
        <ErrorBoundary lang={lang}>
        <HomeBentoView
          profile={profile}
          mode="dark"
          lang={lang}
          searchQuery={query}
          onEnterWorld={handleEnterWorld}
          onOpenDuel={() => onPlay('duel')}
          onOpenSolo={(solo) => onPlay(solo)}
          onOpenAvatar={() => openGate('avatar')}
          onOpenProfile={() => openGate('social')}
          onClaimQuest={claimQuest}
          onFetchLeaderboard={async () => (accountAvailable ? [] : board)}
        />
        </ErrorBoundary>
      </main>

      {gate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm" role="dialog" aria-modal="true">
          <div className="w-full max-w-sm rounded-2xl border border-white/15 bg-[#0B1526] p-5 text-white shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-400/15 text-sky-300">
                  <UserPlus className="h-4 w-4" />
                </span>
                <div>
                  <div className="text-sm font-black">{pl ? 'Potrzebne konto' : 'Account required'}</div>
                  <div className="text-[11px] text-slate-400">{gateLabel}</div>
                </div>
              </div>
              <button type="button" onClick={() => setGate(null)} className="rounded-lg p-1 text-slate-400 hover:bg-white/10" aria-label={pl ? 'Zamknij' : 'Close'}>
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-slate-300">
              {accountAvailable
                ? pl
                  ? 'Światy 3D, znajomi i ranking wymagają darmowego konta. Gry solo — Fresh Garden, Pet Legends, Bloxy Tycoon, Blok Brawl i Turbo Kart — działają bez logowania.'
                  : '3D worlds, friends and leaderboards need a free account. Solo games — Fresh Garden, Pet Legends, Bloxy Tycoon, Blok Brawl and Turbo Kart — work without signing in.'
                : pl
                  ? 'W tym podglądzie usługa kont nie jest podłączona, więc światy 3D są wyłączone. Wszystkie gry solo działają w pełni — z lokalnym zapisem postępu.'
                  : 'This preview has no account backend, so 3D worlds are disabled. Every solo game works fully, with local progress saving.'}
            </p>
            <div className="mt-4 flex flex-col gap-2 sm:flex-row">
              {accountAvailable && (
                <button type="button" onClick={onSignIn} className="flex-1 rounded-xl bg-sky-400 px-3 py-2 text-xs font-black text-slate-950 hover:brightness-110">
                  {pl ? 'Zaloguj się / utwórz konto' : 'Sign in / create account'}
                </button>
              )}
              <button type="button" onClick={() => { setGate(null); onPlay('garden') }} className="flex-1 rounded-xl bg-emerald-400 px-3 py-2 text-xs font-black text-slate-950 hover:brightness-110">
                {pl ? 'Zagraj w Fresh Garden' : 'Play Fresh Garden'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
