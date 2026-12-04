import assert from 'node:assert/strict'
import test from 'node:test'
import {
  MAX_PLOTS,
  SEEDS,
  UPGRADES,
  buyUpgrade,
  canPlant,
  createGarden,
  harvestAll,
  harvestPlot,
  isReady,
  levelForXp,
  plantSeed,
  seedById,
  sellMul,
  speedMul,
  tickGarden,
  upgradeCost,
  waterPlot,
  weatherMul,
} from '../src/games/garden/sim.ts'
import {
  EGGS,
  PETS,
  RARITY_ORDER,
  buyLuck,
  clickEarn,
  coinsPerSec,
  createPets,
  hatch,
  petById,
  rollPet,
  sellDuplicates,
  sellPet,
  tickPets,
  toggleEquip,
} from '../src/games/pets/sim.ts'
import { MAX_OFFLINE_SECONDS, describeAway, offlineSeconds, stamped } from '../src/games/shared/offline.ts'
import {
  DROPPERS,
  UPGRADES as TYCOON_UPGRADES,
  buyDropper,
  buyUpgrade as buyTycoonUpgrade,
  clickValue,
  createTycoon,
  doClick,
  doPrestige,
  fmt,
  incomePerSec,
  prestigeGain,
  tickTycoon,
} from '../src/games/tycoon/sim.ts'

/* ---------------------------------- garden --------------------------------- */

test('garden: starts with starting coins and six empty plots', () => {
  const g = createGarden()
  assert.equal(g.coins, 120)
  assert.equal(g.level, 1)
  assert.equal(g.plots.length, 6)
  assert.ok(g.plots.every((p) => p.seedId === null && p.progress === 0))
})

test('garden: plant spends coins and blocks unaffordable / occupied plots', () => {
  const g = createGarden()
  const planted = plantSeed(g, 0, 'carrot')
  assert.equal(planted.coins, 110)
  assert.equal(planted.plots[0].seedId, 'carrot')
  assert.equal(plantSeed(planted, 0, 'carrot'), planted)
  assert.equal(canPlant(g, 1, seedById('golden')), false)
  assert.equal(plantSeed(g, 1, 'golden'), g)
})

test('garden: watered plots grow twice as fast, weather multiplies speed', () => {
  const base = plantSeed(createGarden(), 0, 'carrot')
  const dry = tickGarden(base, 4)
  const wet = tickGarden(waterPlot(base, 0), 4)
  assert.ok(Math.abs(dry.plots[0].progress - 0.5) < 1e-9)
  assert.ok(Math.abs(wet.plots[0].progress - 1) < 1e-9)
  assert.ok(wet.plots[0].progress > dry.plots[0].progress)
  const rainy = tickGarden(base, 4, weatherMul('rain'))
  assert.ok(Math.abs(rainy.plots[0].progress - 0.8) < 1e-9)
  assert.ok(weatherMul('golden') > 1)
  assert.equal(sellMul('golden'), 1.5)
})

test('garden: crop becomes ready at 100% and harvest pays out plus xp', () => {
  let g = plantSeed(createGarden(), 0, 'carrot')
  g = tickGarden(g, 8)
  assert.equal(isReady(g.plots[0]), true)
  const harvested = harvestPlot(g, 0)
  assert.equal(harvested.coins, g.coins + SEEDS[0].sell)
  assert.equal(harvested.totalHarvested, 1)
  assert.equal(harvested.totalEarned, SEEDS[0].sell)
  assert.equal(harvested.plots[0].seedId, null)
  assert.ok(harvested.xp >= SEEDS[0].xp)
  assert.equal(harvestAll(g).totalHarvested, 1)
})

test('garden: growth is capped at 1 and does not overflow', () => {
  const g = plantSeed(createGarden(), 0, 'carrot')
  const done = tickGarden(g, 10_000)
  assert.equal(done.plots[0].progress, 1)
  assert.equal(tickGarden(done, 60), done)
})

test('garden: upgrades cost more each level and add plots up to the cap', () => {
  const def = UPGRADES.find((u) => u.id === 'plots')
  assert.ok(upgradeCost(def, 1) > upgradeCost(def, 0))
  const purse = 1e15
  let g = { ...createGarden(), coins: purse }
  for (let i = 0; i < 30; i++) g = buyUpgrade(g, 'plots')
  assert.equal(g.plots.length, MAX_PLOTS)
  assert.equal(g.upgrades.plots, def.max)
  assert.ok(Math.abs(g.coins - (purse - [...Array(def.max).keys()].reduce((s, n) => s + upgradeCost(def, n), 0))) < 1e-3)
  assert.equal(buyUpgrade(createGarden(), 'speed').coins, createGarden().coins)
  const fast = buyUpgrade({ ...createGarden(), coins: 5000, xp: 0 }, 'speed')
  assert.equal(speedMul(fast), 1.25)
})

test('garden: level curve increases monotonically', () => {
  let prev = 0
  for (const xp of [0, 50, 100, 300, 1000, 5000]) {
    const lvl = levelForXp(xp)
    assert.ok(lvl >= prev)
    prev = lvl
  }
  assert.equal(levelForXp(0), 1)
  assert.ok(levelForXp(5000) > levelForXp(100))
})

/* ----------------------------------- pets ---------------------------------- */

test('pets: catalog integrity — 12 pets, unique eggs, valid rarities', () => {
  assert.equal(PETS.length, 12)
  assert.equal(new Set(PETS.map((p) => p.id)).size, PETS.length)
  assert.equal(new Set(EGGS.map((e) => e.id)).size, EGGS.length)
  assert.ok(PETS.every((p) => RARITY_ORDER.includes(p.rarity)))
  assert.ok(EGGS.every((e) => e.cost > 0 && e.luck >= 1))
})

test('pets: deterministic rolls follow the rng and luck shifts the odds', () => {
  const low = () => 0
  const high = () => 0.999
  assert.equal(rollPet(low, 1).rarity, 'common')
  assert.equal(rollPet(high, 1).rarity, 'mythic')
  // A huge luck multiplier must make high-value rarities show up far more often.
  let mythics = 0
  let seed = 1
  const rng = () => {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  }
  for (let i = 0; i < 4000; i++) if (rollPet(rng, 8).rarity === 'mythic') mythics++
  assert.ok(mythics > 200, `expected many mythics, got ${mythics}`)
})

test('pets: hatching costs coins, adds the pet and records stats', () => {
  const state = createPets()
  const { state: next, pet } = hatch(state, 'basic')
  assert.ok(pet)
  assert.equal(next.coins, state.coins - EGGS[0].cost)
  assert.equal(next.pets.length, state.pets.length + 1)
  assert.equal(next.totalHatched, 1)
  assert.equal(hatch({ ...state, coins: 0 }, 'basic').pet, null)
  assert.equal(hatch(state, 'nope').pet, null)
})

test('pets: team is capped at three and passive income matches equipped pets', () => {
  let s = createPets()
  s = { ...s, coins: 1e9 }
  for (let i = 0; i < 6; i++) s = hatch(s, 'golden', mulberry32(i + 7)).state
  s.equipped.forEach((uid) => (s = toggleEquip(s, uid)))
  assert.equal(s.equipped.length, 0)
  for (const owned of s.pets.slice(0, 5)) s = toggleEquip(s, owned.uid)
  assert.equal(s.equipped.length, 3)
  const expected = s.equipped.reduce((sum, uid) => sum + petById(s.pets.find((p) => p.uid === uid).petId).coinsPerSec, 0)
  assert.equal(coinsPerSec(s), expected)
  const richer = tickPets(s, 2)
  assert.ok(Math.abs(richer.coins - (s.coins + expected * 2)) < 1e-6)
})

test('pets: clicking, selling and duplicate cleanup keep the collection consistent', () => {
  const s = createPets()
  const clicked = clickEarn(s)
  assert.equal(clicked.coins, s.coins + s.clickPower)
  const sold = sellPet(s, 'starter-1')
  assert.equal(sold.pets.length, 0)
  assert.equal(sold.equipped.length, 0)
  assert.ok(sold.coins > s.coins)
  assert.equal(sellPet(s, 'missing'), s)

  const dupes = {
    ...s,
    pets: [
      { uid: 'a', petId: 'bunny' },
      { uid: 'b', petId: 'bunny' },
      { uid: 'c', petId: 'bunny' },
      { uid: 'd', petId: 'cat' },
    ],
    equipped: ['a'],
  }
  const cleaned = sellDuplicates(dupes)
  assert.equal(cleaned.pets.length, 2)
  assert.deepEqual(cleaned.pets.map((p) => p.uid).sort(), ['a', 'd'])

  const lucky = buyLuck({ ...s, coins: 10_000 })
  assert.equal(lucky.luckLevel, 1)
  const broke = { ...s, coins: 0 }
  assert.equal(buyLuck(broke), broke)
})

test('pets: a long idle tick never goes negative and stays finite', () => {
  let s = { ...createPets(), coins: 1e9 }
  for (let i = 0; i < 25; i++) s = hatch(s, 'epic', mulberry32(i + 1)).state
  const idled = tickPets(s, 3600)
  assert.ok(Number.isFinite(idled.coins))
  assert.ok(idled.coins >= s.coins)
})

/* ---------------------------------- tycoon --------------------------------- */

const mulberry32 = (a) => () => {
  a |= 0
  a = (a + 0x6d2b79f5) | 0
  let t = Math.imul(a ^ (a >>> 15), 1 | a)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

test('tycoon: fresh factory has no income until something is bought', () => {
  const t = createTycoon()
  assert.equal(t.coins, 0)
  assert.equal(incomePerSec(t), 0)
  assert.equal(tickTycoon(t, 1), t)
  assert.equal(clickValue(t), 1)
  assert.equal(doClick(t).coins, 1)
})

test('tycoon: droppers cost progressively more and raise income', () => {
  let t = { ...createTycoon(), coins: 1e6 }
  const before = incomePerSec(t)
  t = buyDropper(t, 'conveyor')
  assert.ok(incomePerSec(t) > before)
  const def = DROPPERS.find((d) => d.id === 'conveyor')
  const secondCost = Math.ceil(def.baseCost * Math.pow(def.costMul, 1))
  const t2 = buyDropper(t, 'conveyor')
  assert.equal(t2.owned.conveyor, 2)
  assert.ok(t.coins - t2.coins >= secondCost)
  const fresh = createTycoon()
  assert.equal(buyDropper(fresh, 'conveyor'), fresh)
  assert.equal(buyDropper(t, 'nope'), t)
})

test('tycoon: upgrades stack, respect caps and boost clicks / income', () => {
  let t = { ...createTycoon(), coins: 1e30 }
  for (let i = 0; i < 60; i++) t = buyTycoonUpgrade(t, 'click')
  const clickDef = TYCOON_UPGRADES.find((u) => u.id === 'click')
  assert.equal(t.upgrades.click, clickDef.max)
  assert.equal(clickValue(t), 1 + clickDef.max)

  let boosted = { ...createTycoon(), coins: 1e9 }
  boosted = buyDropper(boosted, 'robot')
  const base = incomePerSec(boosted)
  boosted = buyTycoonUpgrade(boosted, 'boost')
  assert.equal(incomePerSec(boosted), base * 2)

  const auto = buyTycoonUpgrade({ ...createTycoon(), coins: 1e9 }, 'auto')
  assert.ok(incomePerSec(auto) > 0)
  assert.equal(buyTycoonUpgrade(t, 'nope'), t)
})

test('tycoon: offline tick accrues income and keeps totals in sync', () => {
  let t = buyDropper({ ...createTycoon(), coins: 500 }, 'conveyor')
  const rate = incomePerSec(t)
  const after = tickTycoon(t, 10)
  assert.ok(Math.abs(after.coins - (t.coins + rate * 10)) < 1e-6)
  assert.ok(after.totalEarned >= rate * 10)
})

test('tycoon: prestige requires a threshold, resets progress and multiplies income', () => {
  const poor = createTycoon()
  assert.equal(prestigeGain(poor), 0)
  assert.equal(doPrestige(poor), poor)

  let rich = { ...createTycoon(), coins: 0, totalEarned: 1_000_000, owned: { conveyor: 5 }, upgrades: { boost: 1 } }
  const gain = prestigeGain(rich)
  assert.ok(gain > 0)
  const reborn = doPrestige(rich)
  assert.equal(reborn.coins, 0)
  assert.equal(reborn.totalEarned, 0)
  assert.deepEqual(reborn.owned, {})
  assert.equal(reborn.prestige, gain)
  assert.ok(reborn.prestigeMul > 1)
  const withDropper = buyDropper({ ...reborn, coins: 1000 }, 'clicker')
  assert.ok(incomePerSec(withDropper) >= reborn.prestigeMul)
})

test('tycoon: number formatter stays short and readable', () => {
  assert.equal(fmt(999), '999')
  assert.equal(fmt(1500), '1.50K')
  assert.equal(fmt(2_500_000), '2.50M')
  assert.equal(fmt(1e12), '1.00T')
})

/* ------------------------------- shared saves ------------------------------ */

test('offline: away time is clamped, malformed saves are safe', () => {
  const now = 1_700_000_000_000
  assert.equal(offlineSeconds(null, now), 0)
  assert.equal(offlineSeconds({}, now), 0)
  assert.equal(offlineSeconds({ savedAt: now + 5000 }, now), 0)
  assert.equal(offlineSeconds({ savedAt: now - 60_000 }, now), 60)
  assert.equal(offlineSeconds({ savedAt: now - 99 * 3600_000 }, now), MAX_OFFLINE_SECONDS)
  assert.equal(offlineSeconds({ savedAt: Number.NaN }, now), 0)
})

test('offline: stamped saves keep the timestamp without mutating input', () => {
  const base = { coins: 5 }
  const saved = stamped(base, 1234)
  assert.equal(saved.coins, 5)
  assert.equal(saved.savedAt, 1234)
  assert.equal(base.savedAt, undefined)
  const desc = describeAway(7200, true)
  assert.ok(desc.includes('2h'))
  assert.ok(describeAway(90, false).includes('1m'))
})
