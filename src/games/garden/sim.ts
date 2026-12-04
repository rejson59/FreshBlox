/**
 * Fresh Garden — Grow-a-Garden style farming sim (pure, testable).
 * Plots grow over time; watering doubles speed; harvest -> sell -> coins -> better seeds.
 */

export type SeedId = 'carrot' | 'tomato' | 'pumpkin' | 'strawberry' | 'dragon' | 'golden'

export interface SeedDef {
  id: SeedId
  emoji: string
  namePl: string
  nameEn: string
  cost: number
  growTime: number // seconds
  sell: number
  xp: number
  rarity: 'common' | 'rare' | 'epic' | 'legendary'
}

export const SEEDS: SeedDef[] = [
  { id: 'carrot', emoji: '🥕', namePl: 'Marchewka', nameEn: 'Carrot', cost: 10, growTime: 8, sell: 28, xp: 5, rarity: 'common' },
  { id: 'tomato', emoji: '🍅', namePl: 'Pomidor', nameEn: 'Tomato', cost: 35, growTime: 16, sell: 95, xp: 10, rarity: 'common' },
  { id: 'strawberry', emoji: '🍓', namePl: 'Truskawka', nameEn: 'Strawberry', cost: 90, growTime: 28, sell: 260, xp: 18, rarity: 'rare' },
  { id: 'pumpkin', emoji: '🎃', namePl: 'Dynia', nameEn: 'Pumpkin', cost: 220, growTime: 45, sell: 680, xp: 30, rarity: 'rare' },
  { id: 'dragon', emoji: '🐉', namePl: 'Smoczy Owoc', nameEn: 'Dragon Fruit', cost: 600, growTime: 75, sell: 2100, xp: 55, rarity: 'epic' },
  { id: 'golden', emoji: '🍎', namePl: 'Złote Jabłko', nameEn: 'Golden Apple', cost: 1800, growTime: 120, sell: 7500, xp: 100, rarity: 'legendary' },
]

export const seedById = (id: SeedId): SeedDef => SEEDS.find((s) => s.id === id) ?? SEEDS[0]

export interface Plot {
  seedId: SeedId | null
  /** 0..1 growth progress */
  progress: number
  watered: boolean
}

export interface GardenState {
  coins: number
  xp: number
  level: number
  plots: Plot[]
  totalHarvested: number
  totalEarned: number
  upgrades: { plots: number; speed: number; can: number }
}

export const MAX_PLOTS = 24

export function createGarden(): GardenState {
  return {
    coins: 120,
    xp: 0,
    level: 1,
    plots: Array.from({ length: 6 }, () => ({ seedId: null, progress: 0, watered: false })),
    totalHarvested: 0,
    totalEarned: 0,
    upgrades: { plots: 0, speed: 0, can: 0 },
  }
}

export function levelForXp(xp: number): number {
  // level n requires 100 * n*(n-1)/2 cumulative-ish; simple curve
  let lvl = 1
  let need = 0
  while (xp >= need + lvl * 100) {
    need += lvl * 100
    lvl++
  }
  return lvl
}

export function speedMul(state: GardenState): number {
  return 1 + state.upgrades.speed * 0.25
}

export function canPlant(state: GardenState, plotIdx: number, seed: SeedDef): boolean {
  const plot = state.plots[plotIdx]
  return !!plot && plot.seedId === null && state.coins >= seed.cost
}

export function plantSeed(state: GardenState, plotIdx: number, seedId: SeedId): GardenState {
  const seed = seedById(seedId)
  if (!canPlant(state, plotIdx, seed)) return state
  const plots = state.plots.map((p, i) => (i === plotIdx ? { seedId, progress: 0, watered: false } : p))
  return { ...state, coins: state.coins - seed.cost, plots }
}

export function waterPlot(state: GardenState, plotIdx: number): GardenState {
  const plot = state.plots[plotIdx]
  if (!plot || !plot.seedId || plot.progress >= 1 || plot.watered) return state
  const plots = state.plots.map((p, i) => (i === plotIdx ? { ...p, watered: true } : p))
  return { ...state, plots }
}

export function isReady(plot: Plot): boolean {
  return !!plot.seedId && plot.progress >= 1
}

export function harvestPlot(state: GardenState, plotIdx: number): GardenState {
  const plot = state.plots[plotIdx]
  if (!plot || !isReady(plot) || !plot.seedId) return state
  const seed = seedById(plot.seedId)
  const plots = state.plots.map((p, i) => (i === plotIdx ? { seedId: null, progress: 0, watered: false } : p))
  const xp = state.xp + seed.xp
  return {
    ...state,
    coins: state.coins + seed.sell,
    xp,
    level: levelForXp(xp),
    plots,
    totalHarvested: state.totalHarvested + 1,
    totalEarned: state.totalEarned + seed.sell,
  }
}

export function harvestAll(state: GardenState): GardenState {
  let s = state
  s.plots.forEach((p, i) => {
    if (isReady(p)) s = harvestPlot(s, i)
  })
  return s
}

/** Advance growth by dt seconds. Watered plots grow 2x. */
export function tickGarden(state: GardenState, dt: number, weatherMul = 1): GardenState {
  const mul = speedMul(state) * weatherMul
  let changed = false
  const plots = state.plots.map((p) => {
    if (!p.seedId || p.progress >= 1) return p
    const seed = seedById(p.seedId)
    const rate = (dt * mul * (p.watered ? 2 : 1)) / seed.growTime
    const next = Math.min(1, p.progress + rate)
    if (next !== p.progress) changed = true
    return { ...p, progress: next }
  })
  return changed ? { ...state, plots } : state
}

export interface UpgradeDef {
  id: 'plots' | 'speed' | 'can'
  namePl: string
  nameEn: string
  descPl: string
  descEn: string
  baseCost: number
  max: number
}

export const UPGRADES: UpgradeDef[] = [
  { id: 'plots', namePl: 'Nowa Grządka', nameEn: 'New Plot', descPl: '+1 grządka', descEn: '+1 plot', baseCost: 150, max: 18 },
  { id: 'speed', namePl: 'Szybki Wzrost', nameEn: 'Fast Growth', descPl: '+25% szybkości', descEn: '+25% speed', baseCost: 200, max: 8 },
  { id: 'can', namePl: 'Konewka Pro', nameEn: 'Pro Watering Can', descPl: 'Podlewaj wszystko jednym kliknięciem', descEn: 'Water all with one click', baseCost: 300, max: 1 },
]

export function upgradeCost(def: UpgradeDef, owned: number): number {
  return Math.round(def.baseCost * Math.pow(1.65, owned))
}

export function buyUpgrade(state: GardenState, id: UpgradeDef['id']): GardenState {
  const def = UPGRADES.find((u) => u.id === id)!
  const owned = state.upgrades[id]
  if (owned >= def.max) return state
  const cost = upgradeCost(def, owned)
  if (state.coins < cost) return state
  const upgrades = { ...state.upgrades, [id]: owned + 1 }
  let plots = state.plots
  if (id === 'plots') {
    plots = [...plots, { seedId: null, progress: 0, watered: false }]
  }
  return { ...state, coins: state.coins - cost, upgrades, plots }
}

export type Weather = 'sunny' | 'rain' | 'golden'
export function weatherMul(w: Weather): number {
  return w === 'rain' ? 1.6 : w === 'golden' ? 1.3 : 1
}
export function sellMul(w: Weather): number {
  return w === 'golden' ? 1.5 : 1
}
