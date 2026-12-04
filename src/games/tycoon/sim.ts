/**
 * Bloxy Tycoon — idle factory tycoon sim (pure, testable).
 */

export interface DropperDef {
  id: string
  emoji: string
  namePl: string
  nameEn: string
  baseCost: number
  baseIncome: number // coins/sec per unit
  costMul: number
  max: number
}

export const DROPPERS: DropperDef[] = [
  { id: 'clicker', emoji: '👆', namePl: 'Klikacz', nameEn: 'Clicker Bot', baseCost: 15, baseIncome: 1, costMul: 1.15, max: 999 },
  { id: 'conveyor', emoji: '🏭', namePl: 'Taśma', nameEn: 'Conveyor', baseCost: 100, baseIncome: 6, costMul: 1.18, max: 999 },
  { id: 'robot', emoji: '🤖', namePl: 'Robot', nameEn: 'Robot Arm', baseCost: 600, baseIncome: 28, costMul: 1.2, max: 999 },
  { id: 'mine', emoji: '⛏️', namePl: 'Kopalnia', nameEn: 'Mine', baseCost: 3500, baseIncome: 130, costMul: 1.22, max: 999 },
  { id: 'lab', emoji: '🧪', namePl: 'Laboratorium', nameEn: 'Lab', baseCost: 20000, baseIncome: 650, costMul: 1.25, max: 999 },
  { id: 'portal', emoji: '🌀', namePl: 'Portal', nameEn: 'Portal', baseCost: 120000, baseIncome: 3200, costMul: 1.28, max: 999 },
  { id: 'dragon', emoji: '🐉', namePl: 'Smocza Fabryka', nameEn: 'Dragon Factory', baseCost: 800000, baseIncome: 16000, costMul: 1.3, max: 999 },
]

export interface UpgradeDef {
  id: string
  emoji: string
  namePl: string
  nameEn: string
  descPl: string
  descEn: string
  baseCost: number
  max: number
}

export const UPGRADES: UpgradeDef[] = [
  { id: 'click', emoji: '💪', namePl: 'Silny Klik', nameEn: 'Strong Click', descPl: '+1 za kliknięcie', descEn: '+1 per click', baseCost: 50, max: 50 },
  { id: 'boost', emoji: '⚡', namePl: 'Boost x2', nameEn: 'Boost x2', descPl: 'Podwójny dochód', descEn: 'Double income', baseCost: 5000, max: 5 },
  { id: 'auto', emoji: '🤖', namePl: 'Auto-Klik', nameEn: 'Auto-Click', descPl: '+5 kliknięć / sek', descEn: '+5 clicks / sec', baseCost: 2500, max: 20 },
]

export interface TycoonState {
  coins: number
  totalEarned: number
  totalClicks: number
  owned: Record<string, number>
  upgrades: Record<string, number>
  prestige: number
  prestigeMul: number
}

export function createTycoon(): TycoonState {
  return { coins: 0, totalEarned: 0, totalClicks: 0, owned: {}, upgrades: {}, prestige: 0, prestigeMul: 1 }
}

export function dropperCost(def: DropperDef, owned: number): number {
  return Math.ceil(def.baseCost * Math.pow(def.costMul, owned))
}

export function upgradeCost(def: UpgradeDef, owned: number): number {
  return Math.ceil(def.baseCost * Math.pow(1.8, owned))
}

export function clickValue(state: TycoonState): number {
  const clickLvl = state.upgrades['click'] ?? 0
  return (1 + clickLvl) * state.prestigeMul
}

export function incomePerSec(state: TycoonState): number {
  const boost = Math.pow(2, state.upgrades['boost'] ?? 0)
  const auto = (state.upgrades['auto'] ?? 0) * 5 * clickValue(state)
  let base = 0
  for (const d of DROPPERS) base += (state.owned[d.id] ?? 0) * d.baseIncome
  return (base * boost + auto) * state.prestigeMul
}

export function buyDropper(state: TycoonState, id: string): TycoonState {
  const def = DROPPERS.find((d) => d.id === id)
  if (!def) return state
  const owned = state.owned[id] ?? 0
  if (owned >= def.max) return state
  const cost = dropperCost(def, owned)
  if (state.coins < cost) return state
  return { ...state, coins: state.coins - cost, owned: { ...state.owned, [id]: owned + 1 } }
}

export function buyUpgrade(state: TycoonState, id: string): TycoonState {
  const def = UPGRADES.find((u) => u.id === id)
  if (!def) return state
  const owned = state.upgrades[id] ?? 0
  if (owned >= def.max) return state
  const cost = upgradeCost(def, owned)
  if (state.coins < cost) return state
  return { ...state, coins: state.coins - cost, upgrades: { ...state.upgrades, [id]: owned + 1 } }
}

export function doClick(state: TycoonState): TycoonState {
  const v = clickValue(state)
  return { ...state, coins: state.coins + v, totalEarned: state.totalEarned + v, totalClicks: state.totalClicks + 1 }
}

export function tickTycoon(state: TycoonState, dt: number): TycoonState {
  const gain = incomePerSec(state) * dt
  if (gain <= 0) return state
  return { ...state, coins: state.coins + gain, totalEarned: state.totalEarned + gain }
}

export function prestigeGain(state: TycoonState): number {
  return Math.floor(Math.sqrt(state.totalEarned / 10000))
}

export function doPrestige(state: TycoonState): TycoonState {
  const gain = prestigeGain(state)
  if (gain <= 0) return state
  return {
    coins: 0,
    totalEarned: 0,
    totalClicks: state.totalClicks,
    owned: {},
    upgrades: {},
    prestige: state.prestige + gain,
    prestigeMul: state.prestigeMul * (1 + gain * 0.25),
  }
}

export function fmt(n: number): string {
  if (n < 1000) return Math.floor(n).toString()
  const units = ['K', 'M', 'B', 'T', 'Qa', 'Qi']
  let u = -1
  let v = n
  while (v >= 1000 && u < units.length - 1) {
    v /= 1000
    u++
  }
  return `${v.toFixed(v >= 100 ? 0 : v >= 10 ? 1 : 2)}${units[u]}`
}
