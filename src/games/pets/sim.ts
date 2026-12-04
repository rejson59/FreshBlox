/**
 * Pet Legends — Pet Simulator style hatch & collect sim (pure, testable).
 */

export type Rarity = 'common' | 'rare' | 'epic' | 'legendary' | 'mythic'

export interface PetDef {
  id: string
  emoji: string
  namePl: string
  nameEn: string
  rarity: Rarity
  coinsPerSec: number
  power: number
}

export const RARITY_ORDER: Rarity[] = ['common', 'rare', 'epic', 'legendary', 'mythic']
export const RARITY_COLOR: Record<Rarity, string> = {
  common: '#94a3b8',
  rare: '#38bdf8',
  epic: '#a78bfa',
  legendary: '#f59e0b',
  mythic: '#f43f5e',
}
export const RARITY_WEIGHT: Record<Rarity, number> = {
  common: 55,
  rare: 28,
  epic: 11,
  legendary: 4.5,
  mythic: 1.5,
}

export const PETS: PetDef[] = [
  { id: 'bunny', emoji: '🐰', namePl: 'Króliczek', nameEn: 'Bunny', rarity: 'common', coinsPerSec: 1, power: 5 },
  { id: 'cat', emoji: '🐱', namePl: 'Kotek', nameEn: 'Kitty', rarity: 'common', coinsPerSec: 2, power: 10 },
  { id: 'dog', emoji: '🐶', namePl: 'Piesek', nameEn: 'Puppy', rarity: 'common', coinsPerSec: 3, power: 15 },
  { id: 'fox', emoji: '🦊', namePl: 'Lisek', nameEn: 'Fox', rarity: 'rare', coinsPerSec: 8, power: 40 },
  { id: 'panda', emoji: '🐼', namePl: 'Panda', nameEn: 'Panda', rarity: 'rare', coinsPerSec: 12, power: 60 },
  { id: 'owl', emoji: '🦉', namePl: 'Sowa', nameEn: 'Owl', rarity: 'rare', coinsPerSec: 18, power: 90 },
  { id: 'unicorn', emoji: '🦄', namePl: 'Jednorożec', nameEn: 'Unicorn', rarity: 'epic', coinsPerSec: 45, power: 220 },
  { id: 'dragon', emoji: '🐲', namePl: 'Smok', nameEn: 'Dragon', rarity: 'epic', coinsPerSec: 70, power: 350 },
  { id: 'phoenix', emoji: '🔥', namePl: 'Feniks', nameEn: 'Phoenix', rarity: 'legendary', coinsPerSec: 180, power: 900 },
  { id: 'kraken', emoji: '🐙', namePl: 'Kraken', nameEn: 'Kraken', rarity: 'legendary', coinsPerSec: 260, power: 1300 },
  { id: 'celestial', emoji: '🌟', namePl: 'Niebieski', nameEn: 'Celestial', rarity: 'mythic', coinsPerSec: 650, power: 3200 },
  { id: 'void', emoji: '🌌', namePl: 'Void', nameEn: 'Void Lord', rarity: 'mythic', coinsPerSec: 1000, power: 5000 },
]

export interface EggDef {
  id: string
  emoji: string
  namePl: string
  nameEn: string
  cost: number
  luck: number // multiplier on rarity weights (higher = better pets)
  color: string
}

export const EGGS: EggDef[] = [
  { id: 'basic', emoji: '🥚', namePl: 'Zwykłe Jajo', nameEn: 'Basic Egg', cost: 100, luck: 1, color: '#e2e8f0' },
  { id: 'rare', emoji: '🔵', namePl: 'Rzadkie Jajo', nameEn: 'Rare Egg', cost: 800, luck: 1.8, color: '#38bdf8' },
  { id: 'epic', emoji: '🟣', namePl: 'Epickie Jajo', nameEn: 'Epic Egg', cost: 5000, luck: 3, color: '#a78bfa' },
  { id: 'golden', emoji: '🌟', namePl: 'Złote Jajo', nameEn: 'Golden Egg', cost: 25000, luck: 5.5, color: '#f59e0b' },
]

export interface OwnedPet {
  uid: string
  petId: string
}

export interface PetsState {
  coins: number
  totalHatched: number
  totalEarned: number
  pets: OwnedPet[]
  equipped: string[] // uids, max 3
  luckLevel: number
  clickPower: number
}

export function createPets(): PetsState {
  return {
    coins: 250,
    totalHatched: 0,
    totalEarned: 0,
    pets: [{ uid: 'starter-1', petId: 'bunny' }],
    equipped: ['starter-1'],
    luckLevel: 0,
    clickPower: 5,
  }
}

export function petById(id: string): PetDef {
  return PETS.find((p) => p.id === id) ?? PETS[0]
}

/** Deterministic-ish roll: rng() in [0,1). Luck boosts rare weights. */
export function rollPet(rng: () => number, luckMul = 1): PetDef {
  const weights = RARITY_ORDER.map((r) => {
    const base = RARITY_WEIGHT[r]
    const boost = r === 'common' ? 1 : Math.pow(luckMul, r === 'rare' ? 1 : r === 'epic' ? 1.6 : r === 'legendary' ? 2.2 : 3)
    return base * boost
  })
  const total = weights.reduce((a, b) => a + b, 0)
  let roll = rng() * total
  let rarity: Rarity = 'common'
  for (let i = 0; i < RARITY_ORDER.length; i++) {
    roll -= weights[i]
    if (roll <= 0) {
      rarity = RARITY_ORDER[i]
      break
    }
  }
  const pool = PETS.filter((p) => p.rarity === rarity)
  return pool[Math.floor(rng() * pool.length)] ?? pool[0]
}

export function hatch(state: PetsState, eggId: string, rng: () => number = Math.random): { state: PetsState; pet: PetDef | null } {
  const egg = EGGS.find((e) => e.id === eggId)
  if (!egg || state.coins < egg.cost) return { state, pet: null }
  const luck = egg.luck * (1 + state.luckLevel * 0.15)
  const pet = rollPet(rng, luck)
  const uid = `pet-${Date.now().toString(36)}-${Math.floor(rng() * 1e6).toString(36)}`
  const pets = [...state.pets, { uid, petId: pet.id }]
  // auto-equip if slot free and pet is better than worst equipped
  let equipped = [...state.equipped]
  if (equipped.length < 3) {
    equipped.push(uid)
  } else {
    const equippedPets = equipped.map((u) => ({ uid: u, def: petById(state.pets.find((p) => p.uid === u)?.petId ?? 'bunny') }))
    const worst = equippedPets.reduce((a, b) => (a.def.power < b.def.power ? a : b))
    if (pet.power > worst.def.power) {
      equipped = equipped.map((u) => (u === worst.uid ? uid : u))
    }
  }
  return {
    state: { ...state, coins: state.coins - egg.cost, pets, equipped, totalHatched: state.totalHatched + 1 },
    pet,
  }
}

export function coinsPerSec(state: PetsState): number {
  return state.equipped.reduce((sum, uid) => {
    const owned = state.pets.find((p) => p.uid === uid)
    return sum + (owned ? petById(owned.petId).coinsPerSec : 0)
  }, 0)
}

export function tickPets(state: PetsState, dt: number): PetsState {
  const gain = coinsPerSec(state) * dt
  if (gain <= 0) return state
  return { ...state, coins: state.coins + gain, totalEarned: state.totalEarned + gain }
}

export function clickEarn(state: PetsState): PetsState {
  return { ...state, coins: state.coins + state.clickPower, totalEarned: state.totalEarned + state.clickPower }
}

export function toggleEquip(state: PetsState, uid: string): PetsState {
  const isEq = state.equipped.includes(uid)
  if (isEq) return { ...state, equipped: state.equipped.filter((u) => u !== uid) }
  if (state.equipped.length >= 3) return state
  return { ...state, equipped: [...state.equipped, uid] }
}

export function sellPet(state: PetsState, uid: string): PetsState {
  const owned = state.pets.find((p) => p.uid === uid)
  if (!owned) return state
  const def = petById(owned.petId)
  const value = Math.round(def.power * 0.6 + def.coinsPerSec * 20)
  return {
    ...state,
    coins: state.coins + value,
    pets: state.pets.filter((p) => p.uid !== uid),
    equipped: state.equipped.filter((u) => u !== uid),
  }
}

export function sellDuplicates(state: PetsState): PetsState {
  const seen = new Set<string>()
  let s = state
  for (const p of [...state.pets]) {
    if (seen.has(p.petId) && !s.equipped.includes(p.uid)) {
      s = sellPet(s, p.uid)
    } else {
      seen.add(p.petId)
    }
  }
  return s
}

export function buyLuck(state: PetsState): PetsState {
  const cost = 1000 * Math.pow(2, state.luckLevel)
  if (state.coins < cost || state.luckLevel >= 10) return state
  return { ...state, coins: state.coins - cost, luckLevel: state.luckLevel + 1 }
}
export function luckCost(state: PetsState): number {
  return 1000 * Math.pow(2, state.luckLevel)
}
