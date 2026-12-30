import assert from 'node:assert/strict'
import test from 'node:test'
import { updatePlayer, createPlayer } from '../src/game/entities/player.js'
import { findWalkablePath } from '../src/game/pathfinding.js'
import { containsPoint, pointAt, pointsOfInterest, npcPoints, bossArenas, startPosition, worldSize } from '../src/game/world/world.js'
import { OdishaGame } from '../src/game/game.js'
import { DiscoveryAudio } from '../src/game/discovery-audio.js'
import { EDUCATIONAL_SLIDES } from '../src/game/world/education.js'

globalThis.Image = class {
  complete = false
  naturalWidth = 0
  set src(value) { this.source = value }
}

function createGame() {
  const context = new Proxy({ measureText: () => ({ width: 1 }) }, {
    get: (target, key) => key in target ? target[key] : () => {},
    set: () => true,
  })
  return new OdishaGame({ getContext: () => context }, () => {})
}

function answerCurrentQuiz(game, answers) {
  for (const answer of answers) game.answerQuiz(answer)
}

function defeatCurrentBoss(game, tier) {
  const boss = game.enemies.find((enemy) => enemy.isBoss && enemy.bossTier === tier)
  assert.ok(boss, `boss tier ${tier} should exist`)
  assert.equal(game.bossUnlocked, true)
  assert.deepEqual([boss.homeX, boss.homeY], [bossArenas[tier - 1].x, bossArenas[tier - 1].y])
  assert.ok(Math.hypot(game.player.x - boss.homeX, game.player.y - boss.homeY) < 100)
  assert.equal(game.canMove(boss.homeX + 240, boss.homeY), false)
  boss.health = 1
  boss.x = game.player.x + 30
  boss.y = game.player.y
  game.player.direction = 'right'
  game.player.attackCooldown = 0
  game.attack()
  assert.equal(game.bossProgress, tier)
}

test('A* routes around blocked terrain without crossing obstacles', () => {
  const isWalkable = (x, y) => !(x >= 128 && x <= 160 && y < 260)
  const route = findWalkablePath({ x: 16, y: 16 }, { x: 272, y: 16 }, isWalkable, { width: 320, height: 320 })

  assert.ok(route)
  assert.ok(route.some((point) => point.y >= 260))
  assert.ok(route.every((point) => isWalkable(point.x, point.y)))
})

test('A* reports unreachable goals instead of returning a partial route', () => {
  const isWalkable = (x, y) => !(x >= 144 && x <= 176)
  const route = findWalkablePath({ x: 32, y: 32 }, { x: 288, y: 32 }, isWalkable, { width: 320, height: 320 })

  assert.equal(route, null)
})

test('jump physics follows takeoff, airtime, and landing', () => {
  const player = createPlayer({ x: 40, y: 40 })
  updatePlayer(player, { jump: true }, 0.05, () => true)
  assert.equal(player.airborne, true)
  assert.ok(player.jumpHeight > 0)

  let landed = false
  for (let frame = 0; frame < 100; frame += 1) {
    updatePlayer(player, {}, 0.05, () => true)
    if (!player.airborne) {
      landed = true
      break
    }
  }
  assert.equal(landed, true)
  assert.equal(player.jumpHeight, 0)
  assert.equal(player.jumpVelocity, 0)
})

test('Odisha boundary keeps player and configured destinations on state land', () => {
  assert.equal(containsPoint(startPosition.x, startPosition.y), true)
  assert.equal(containsPoint(pointAt(81.8, 21.5).x, pointAt(81.8, 21.5).y), false)
  for (const destination of [...pointsOfInterest, ...npcPoints]) {
    assert.equal(containsPoint(destination.x, destination.y), true, `${destination.name} must be inside Odisha`)
  }
  assert.ok(worldSize.width > 1800 && worldSize.height > 1450)
})

test('educational slide data covers the requested monuments and sacred months', () => {
  const ids = new Set(EDUCATIONAL_SLIDES.map((slide) => slide.id))
  for (const id of ['konark', 'jagannath-temple', 'lingaraj-temple', 'udayagiri-caves', 'dhauli-stupa', 'chilika', 'sacred-months']) {
    assert.equal(ids.has(id), true, `${id} slide should exist`)
  }
  const sacredMonths = EDUCATIONAL_SLIDES.find((slide) => slide.id === 'sacred-months')
  assert.match(sacredMonths?.bullets.join(' ') ?? '', /Kartika/)
  assert.match(sacredMonths?.bullets.join(' ') ?? '', /Shravana/)
  assert.match(sacredMonths?.bullets.join(' ') ?? '', /Chaitra/)
})

test('background music exposes exactly two clearly labelled Odia-inspired compositions', () => {
  const audio = new DiscoveryAudio()
  assert.equal(audio.tracks.length, 2)
  assert.ok(audio.tracks.every((track) => track.tradition.startsWith('Original ')))
  audio.dispose()
})

test('hidden educational tour reaches every NPC and monument without teleporting', () => {
  const game = createGame()
  game.startEducationalTour()
  const totalStops = npcPoints.length + pointsOfInterest.length

  for (let stop = 0; stop < totalStops; stop += 1) {
    let frames = 0
    while (!game.tourWaiting && game.tourActive && frames < 30000) {
      const before = { x: game.player.x, y: game.player.y }
      game.updateEducationalTour(0.05)
      assert.ok(Math.hypot(game.player.x - before.x, game.player.y - before.y) <= game.player.speed * 0.05 + 0.001)
      frames += 1
    }
    assert.equal(game.tourWaiting, true, `tour stop ${stop + 1} should open a slide`)
    assert.ok(game.lastState?.dialogue?.slide || game.lastState?.dialogue?.slideId)
    game.advanceEducationalTour()
  }
  assert.equal(game.tourActive, false)
  assert.equal(game.discovered.size, pointsOfInterest.length)
})

test('Malati gates later guardian quizzes behind completed quests and all five spirits', () => {
  const game = createGame()
  const malati = npcPoints.find((person) => person.id === 'calendar')
  assert.ok(malati)
  game.discovered = new Set(pointsOfInterest.map((place) => place.id))
  game.player.x = malati.x
  game.player.y = malati.y
  game.interact()
  assert.equal(game.questRewards.has('trial-1'), true)
  answerCurrentQuiz(game, [0, 1, 1, 0])
  defeatCurrentBoss(game, 1)

  game.player.x = malati.x
  game.player.y = malati.y
  game.interact()
  assert.equal(game.quizOpen, false)
  assert.match(game.lastState?.dialogue?.text ?? '', /Ananya/)
  game.dismissDialogue()
  game.completedQuests.add('story')
  game.completedQuests.add('weave')
  game.defeatedWisps = 5
  game.interact()
  assert.equal(game.quizOpen, true)
  answerCurrentQuiz(game, [0, 0, 0, 0])
  defeatCurrentBoss(game, 2)

  game.player.x = malati.x
  game.player.y = malati.y
  game.interact()
  assert.equal(game.quizOpen, true)
  answerCurrentQuiz(game, [1, 0, 0, 0])
  defeatCurrentBoss(game, 3)
  assert.equal(game.bossDefeated, true)
})

test('Ananya and Sabitri quests grant weapons, while the shop validates currency', () => {
  const game = createGame()
  const ananya = npcPoints.find((person) => person.id === 'guide')
  const sabitri = npcPoints.find((person) => person.id === 'weaver')
  assert.ok(ananya && sabitri)

  game.player.x = ananya.x
  game.player.y = ananya.y
  game.interact()
  assert.equal(game.questRewards.has('story'), true)
  game.discovered = new Set(pointsOfInterest.slice(0, 3).map((place) => place.id))
  game.update(0.2, { paused: true })
  assert.equal(game.completedQuests.has('story'), true)
  assert.equal(game.unlockedWeapons.has('chakra'), true)

  game.player.x = sabitri.x
  game.player.y = sabitri.y
  game.interact()
  assert.equal(game.questRewards.has('weave'), true)
  game.discovered = new Set(pointsOfInterest.slice(0, 7).map((place) => place.id))
  game.defeatedWisps = 3
  game.update(0.2, { paused: true })
  assert.equal(game.completedQuests.has('weave'), true)
  assert.equal(game.unlockedWeapons.has('conch'), true)
  assert.equal(game.charms, 8)

  game.buyWeapon('spear')
  assert.equal(game.unlockedWeapons.has('spear'), false)
  assert.match(game.combatMessage, /need 9/)
  game.charms = 9
  game.buyWeapon('spear')
  assert.equal(game.unlockedWeapons.has('spear'), true)
  assert.equal(game.charms, 0)
})

test('progress saves and restores quest, weapon, charm, and guardian state', () => {
  const previousStorage = globalThis.localStorage
  const store = new Map()
  globalThis.localStorage = {
    getItem: (key) => store.get(key) ?? null,
    setItem: (key, value) => store.set(key, value),
  }
  try {
    const game = createGame()
    game.discovered = new Set(pointsOfInterest.slice(0, 4).map((place) => place.id))
    game.charms = 7
    game.unlockedWeapons.add('chakra')
    game.questRewards.add('story')
    game.completedQuests.add('story')
    const defeatedEnemy = game.enemies.find((enemy) => !enemy.isBoss)
    assert.ok(defeatedEnemy)
    defeatedEnemy.health = 0
    game.defeatedEnemies.add(defeatedEnemy.id)
    game.defeatedWisps = 1
    game.bossProgress = 1
    game.player.x += 20
    game.saveProgress()

    const restored = createGame()
    assert.equal(restored.discovered.size, 4)
    assert.equal(restored.charms, 7)
    assert.equal(restored.unlockedWeapons.has('chakra'), true)
    assert.equal(restored.completedQuests.has('story'), true)
    assert.equal(restored.enemies.find((enemy) => enemy.id === defeatedEnemy.id)?.health, 0)
    assert.equal(restored.defeatedWisps, 1)
    assert.equal(restored.bossProgress, 1)
    assert.equal(restored.player.x, game.player.x)
  } finally {
    if (previousStorage === undefined) delete globalThis.localStorage
    else globalThis.localStorage = previousStorage
  }
})
