import { createPlayer, updatePlayer } from './entities/player.js'
import { createForestWarden, createForestWisps, updateForestWisps } from './entities/enemies.js'
import { swingWeapon, WEAPONS } from './entities/weapons.js'
import { findWalkablePath } from './pathfinding.js'
import { CanvasRenderer } from './rendering/renderer.js'
import { architecturalMonuments, bossArena, containsPoint, coordinatesAt, locations, npcPoints, obstacles, pointsOfInterest, startPosition, worldSize } from './world/world.js'
import { ARCHITECTURAL_SLIDES } from './world/education.js'

const INTERACT_DISTANCE = 72
const PLAYER_RADIUS = 9
const TOUR_GUIDE = {
  id: 'tour-guide',
  name: 'Odisha Story Guide',
  style: 'guide',
  outfit: '#356b68',
  trim: '#e2c873',
  phase: 4.7,
}
const QUIZ_QUESTIONS = [
  { prompt: 'Which coastal city is famous for the Rath Yatra chariot festival?', choices: ['Puri', 'Sambalpur', 'Koraput'], answer: 0 },
  { prompt: 'What is the name of Odisha’s classical dance?', choices: ['Garba', 'Odissi', 'Bihu'], answer: 1 },
  { prompt: 'How are Sambalpuri ikat patterns made?', choices: ['By carving the finished cloth', 'By tying and dyeing threads before weaving', 'By printing with wooden blocks'], answer: 1 },
  { prompt: 'What is pakhala?', choices: ['A fermented rice dish', 'A woven silk shawl', 'A temple drum'], answer: 0 },
]

/**
 * @typedef {{speaker:string, text:string, place:string, slide?:number, architectureSlide?:number}} Dialogue
 * @typedef {{index:number,total:number,prompt:string,choices:string[]}} QuizState
 * @typedef {{id:string,name:string,x:number,y:number,presentationSlide:number}} TourDestination
 * @typedef {{x:number,y:number,latitude:number,longitude:number,nearbyName:string,nearbyRegion:string,nearbyKind:string,discovered:string[],total:number,progress:number,health:number,charms:number,enemiesRemaining:number,combatMessage:string,activeTarget:{type:'person'|'place'|'boss',name:string}|null,dialogue:Dialogue|null,quiz:QuizState|null,weaponName:string,bossUnlocked:boolean,bossDefeated:boolean,bossHealth:number,bossMaxHealth:number,bossX:number,bossY:number,zoom:number,guideSpawned:boolean,guidedTour:boolean}} GameState
 */

function seededRandom() {
  let seed = 48271
  return () => {
    seed = (seed * 48271) % 2147483647
    return (seed - 1) / 2147483646
  }
}

/** @param {ReturnType<typeof createForestWisps>} clearings */
function getTreePositions(clearings) {
  const random = seededRandom()
  const trees = []
  for (let attempt = 0; attempt < 6200 && trees.length < 230; attempt++) {
    const x = 170 + random() * 1390
    const y = 140 + random() * 1110
    if (!containsPoint(x, y)) continue
    if (pointsOfInterest.some((place) => Math.hypot(place.x - x, place.y - y) < 110)) continue
    if (npcPoints.some((npc) => Math.hypot(npc.x - x, npc.y - y) < 45)) continue
    if (clearings.some((enemy) => Math.hypot(enemy.x - x, enemy.y - y) < 76)) continue
    if (Math.hypot(startPosition.x - x, startPosition.y - y) < 105) continue
    const longitude = 81.3883644 + (x - 180) / 220
    const latitude = 22.5675124 - (y - 140) / 235
    const inForest = (longitude < 84.25 && latitude > 20.1 && latitude < 22.1)
      || (longitude < 84.9 && latitude < 20.8 && latitude > 18.2)
      || (longitude > 85.65 && latitude > 21.0)
      || (longitude > 84.5 && longitude < 85.7 && latitude > 20.9)
    if (!inForest) continue
    if (Math.hypot(bossArena.x - x, bossArena.y - y) < 100) continue
    trees.push({ x: Math.round(x), y: Math.round(y), kind: trees.length % 2 })
  }
  return trees
}

/** @param {ReturnType<typeof createForestWisps>} clearings @param {{x:number,y:number,kind:number}[]} trees */
function getGroundDetails(clearings, trees) {
  const random = seededRandom()
  const details = []
  for (let attempt = 0; attempt < 2400 && details.length < 46; attempt++) {
    const x = 180 + random() * 1380
    const y = 145 + random() * 1090
    if (!containsPoint(x, y)) continue
    if (trees.some((tree) => Math.hypot(tree.x - x, tree.y - y) < 28)) continue
    if (pointsOfInterest.some((place) => Math.hypot(place.x - x, place.y - y) < 40)) continue
    if (npcPoints.some((npc) => Math.hypot(npc.x - x, npc.y - y) < 42)) continue
    if (clearings.some((enemy) => Math.hypot(enemy.x - x, enemy.y - y) < 38)) continue
    if (Math.hypot(bossArena.x - x, bossArena.y - y) < 76) continue
    details.push({ x: Math.round(x), y: Math.round(y), kind: details.length % 3 })
  }
  return details
}

export class OdishaGame {
  /** @param {HTMLCanvasElement} canvas @param {(state:GameState) => void} onState */
  constructor(canvas, onState) {
    this.renderer = new CanvasRenderer(canvas)
    this.onState = onState
    this.player = createPlayer(startPosition)
    /** @type {typeof TOUR_GUIDE & {x:number,y:number}|null} */
    this.guideNpc = null
    /** @type {{active:boolean,waiting:boolean,destinations:TourDestination[],index:number,path:{x:number,y:number}[],pathIndex:number}} */
    this.guidedTour = { active: false, waiting: false, destinations: [], index: 0, path: [], pathIndex: 0 }
    this.camera = { x: 0, y: 0, zoom: 0.92 }
    this.cameraInitialized = false
    this.enemies = createForestWisps()
    this.trees = getTreePositions(this.enemies)
    this.groundDetails = getGroundDetails(this.enemies, this.trees)
    /** @type {Set<string>} */
    this.discovered = new Set()
    this.quizOpen = false
    this.quizQuestionIndex = 0
    this.bossUnlocked = false
    this.bossDefeated = false
    this.elapsed = 0
    this.stateClock = 0
    this.dragging = false
    this.settings = { labels: true, calmMotion: false }
    /** @type {GameState|null} */
    this.lastState = null
    this.panHold = false
    this.width = 1
    this.height = 1
    this.health = 3
    this.charms = 0
    this.combatMessage = ''
    this.combatMessageTimer = 0
    this.damageCooldown = 0
    this.publishState()
  }

  /** @param {number} width @param {number} height @param {number} [pixelRatio] */
  resize(width, height, pixelRatio = 1) {
    this.width = Math.max(1, width)
    this.height = Math.max(1, height)
    this.renderer.resize(this.width, this.height, pixelRatio)
    if (!this.cameraInitialized) {
      this.camera.x = Math.max(0, this.player.x - this.width / (2 * this.camera.zoom))
      this.camera.y = Math.max(0, this.player.y - this.height / (2 * this.camera.zoom))
      this.cameraInitialized = true
    }
    this.render()
  }

  /** @param {number} x @param {number} y */
  canMove(x, y) {
    const points = [
      [x, y],
      [x - PLAYER_RADIUS, y],
      [x + PLAYER_RADIUS, y],
      [x, y - PLAYER_RADIUS],
      [x, y + PLAYER_RADIUS],
      [x - 6, y - 6],
      [x + 6, y - 6],
      [x - 6, y + 6],
      [x + 6, y + 6],
    ]
    if (points.some(([px, py]) => !containsPoint(px, py))) return false
    return !this.trees.some((tree) => Math.hypot(tree.x - x, tree.y - y) < 18)
      && !obstacles.some((obstacle) => obstacle.radius > 0 && Math.hypot(obstacle.x - x, obstacle.y - y) < obstacle.radius + PLAYER_RADIUS)
  }

  /** @param {number} x @param {number} y */
  canEnemyMove(x, y) {
    return containsPoint(x, y)
      && !this.trees.some((tree) => Math.hypot(tree.x - x, tree.y - y) < 19)
      && !obstacles.some((obstacle) => obstacle.radius > 0 && Math.hypot(obstacle.x - x, obstacle.y - y) < obstacle.radius + 7)
  }

  /** @param {number} delta @param {import('./entities/player.js').MovementInput & {paused?:boolean}} input */
  update(delta, input) {
    const dt = Math.min(delta, 0.05)
    this.elapsed += dt
    this.damageCooldown = Math.max(0, this.damageCooldown - dt)
    this.combatMessageTimer = Math.max(0, this.combatMessageTimer - dt)
    if (this.guidedTour.active) {
      if (this.guidedTour.waiting) updatePlayer(this.player, {}, dt, (x, y) => this.canMove(x, y))
      else this.advanceGuidedTour(dt)
    } else if (input && !input.paused) {
      updatePlayer(this.player, input, dt, (x, y) => this.canMove(x, y))
    }
    if (!input?.paused && !this.guidedTour.active) {
      updateForestWisps(this.enemies, this.player, dt, (x, y) => this.canEnemyMove(x, y), () => this.receiveWispTouch())
    }
    const halfWidth = this.width / (2 * this.camera.zoom)
    const halfHeight = this.height / (2 * this.camera.zoom)
    const targetX = this.player.x - halfWidth
    const targetY = this.player.y - halfHeight
    if (this.player.moving) this.panHold = false
    if (!this.panHold && this.player.moving) {
      this.camera.x += (targetX - this.camera.x) * Math.min(1, dt * 7)
      this.camera.y += (targetY - this.camera.y) * Math.min(1, dt * 7)
    }
    this.camera.x = Math.max(0, Math.min(worldSize.width - halfWidth * 2, this.camera.x))
    this.camera.y = Math.max(0, Math.min(worldSize.height - halfHeight * 2, this.camera.y))

    for (const place of pointsOfInterest) {
      if (!this.discovered.has(place.id) && Math.hypot(this.player.x - place.x, this.player.y - place.y) < 92) {
        this.discovered.add(place.id)
      }
    }
    this.stateClock += dt
    if (this.stateClock > 0.16) {
      this.stateClock = 0
      this.publishState()
    }
    this.render()
  }

  /** @param {Dialogue|null} [dialogue] */
  publishState(dialogue = this.lastState?.dialogue ?? null) {
    const nearest = [...pointsOfInterest]
      .map((place) => ({ place, distance: Math.hypot(place.x - this.player.x, place.y - this.player.y) }))
      .reduce((best, current) => current.distance < best.distance ? current : best)
    const closestNpc = [...npcPoints]
      .map((npc) => ({ npc, distance: Math.hypot(npc.x - this.player.x, npc.y - this.player.y) }))
      .reduce((best, current) => current.distance < best.distance ? current : best)
    const guideDistance = this.guideNpc
      ? Math.hypot(this.guideNpc.x - this.player.x, this.guideNpc.y - this.player.y)
      : Infinity
    const nearby = nearest.distance < 270 ? nearest.place : null
    /** @type {GameState['activeTarget']} */
    let activeTarget = null
    const boss = this.enemies.find((enemy) => enemy.isBoss)
    const bossDistance = boss ? Math.hypot(boss.x - this.player.x, boss.y - this.player.y) : Infinity
    if (boss && boss.health > 0 && bossDistance < INTERACT_DISTANCE) {
      activeTarget = { type: 'boss', name: 'Forest Warden' }
    } else if (this.guideNpc && guideDistance < INTERACT_DISTANCE) {
      activeTarget = { type: 'person', name: this.guideNpc.name }
    } else if (closestNpc.distance < INTERACT_DISTANCE) {
      activeTarget = { type: 'person', name: closestNpc.npc.name }
    } else if (architecturalMonuments.some((monument) => Math.hypot(monument.x - this.player.x, monument.y - this.player.y) < INTERACT_DISTANCE)) {
      const monument = architecturalMonuments
        .map((item) => ({ item, distance: Math.hypot(item.x - this.player.x, item.y - this.player.y) }))
        .reduce((best, current) => current.distance < best.distance ? current : best)
      activeTarget = { type: 'place', name: monument.item.name }
    } else if (nearest.distance < INTERACT_DISTANCE) {
      activeTarget = { type: 'place', name: nearest.place.name }
    }
    const position = coordinatesAt(this.player.x, this.player.y)
    const nextState = {
      x: this.player.x,
      y: this.player.y,
      ...position,
      nearbyName: nearby?.name ?? 'Odisha',
      nearbyRegion: nearby?.region ?? 'Open country',
      nearbyKind: nearby?.kind ?? 'Eastern India',
      discovered: [...this.discovered],
      total: pointsOfInterest.length,
      progress: Math.round((this.discovered.size / pointsOfInterest.length) * 100),
      health: this.health,
      charms: this.charms,
      enemiesRemaining: this.enemies.filter((enemy) => !enemy.isBoss && enemy.health > 0).length,
      combatMessage: this.combatMessageTimer > 0 ? this.combatMessage : '',
      activeTarget,
      dialogue,
      quiz: this.quizOpen ? {
        index: this.quizQuestionIndex,
        total: QUIZ_QUESTIONS.length,
        prompt: QUIZ_QUESTIONS[this.quizQuestionIndex].prompt,
        choices: QUIZ_QUESTIONS[this.quizQuestionIndex].choices,
      } : null,
      weaponName: WEAPONS.find((weapon) => weapon.id === this.player.weaponId)?.name ?? WEAPONS[0].name,
      bossUnlocked: this.bossUnlocked,
      bossDefeated: this.bossDefeated,
      bossHealth: boss?.health ?? 0,
      bossMaxHealth: boss?.maxHealth ?? 0,
      bossX: bossArena.x,
      bossY: bossArena.y,
      zoom: this.camera.zoom,
      guideSpawned: Boolean(this.guideNpc),
      guidedTour: this.guidedTour.active,
    }
    this.lastState = nextState
    this.onState(nextState)
  }

  /** Swing the bamboo staff in the direction the traveler faces. */
  attack() {
    if (this.guidedTour.active || this.lastState?.dialogue || this.quizOpen) return
    const hit = swingWeapon(this.player, this.enemies, this.player.weaponId)
    if (!hit) {
      this.render()
      return
    }
    if (hit.health <= 0) {
      if (hit.isBoss) {
        this.bossDefeated = true
        this.charms += 5
        this.combatMessage = 'The Forest Warden bows. Five trail charms are yours.'
      } else {
        this.charms += 1
        this.combatMessage = 'A forest wisp fades. A little trail charm is yours.'
      }
    } else if (hit.isBoss) {
      this.combatMessage = 'The Forest Warden reels from your strike.'
    } else {
      this.combatMessage = 'A forest wisp scatters into the leaves.'
    }
    this.combatMessageTimer = 2.6
    this.publishState()
  }

  receiveWispTouch() {
    if (this.guidedTour.active) return
    if (this.damageCooldown > 0) return
    this.health -= 1
    this.damageCooldown = 1.05
    const boss = this.enemies.find((enemy) => enemy.isBoss && enemy.health > 0)
    const nearBoss = boss && Math.hypot(boss.x - this.player.x, boss.y - this.player.y) < 55
    this.combatMessage = this.health > 0
      ? nearBoss ? 'The Forest Warden strikes! Dodge away, then counter.' : 'A forest wisp nips at your heels. Give it some space.'
      : 'You catch your breath back at the trailhead.'
    this.combatMessageTimer = 2.6
    if (this.health <= 0) {
      this.player.x = startPosition.x
      this.player.y = startPosition.y
      this.health = 3
    }
    this.publishState()
  }

  activateGuide() {
    if (this.guideNpc) return
    this.guideNpc = { ...TOUR_GUIDE, x: startPosition.x, y: startPosition.y }
    this.publishState()
    this.render()
  }

  startGuidedTour() {
    if (this.guidedTour.active) return
    /** @param {{id:string,name:string,x:number,y:number}|undefined} entity @param {number} presentationSlide @returns {TourDestination} */
    const tourStop = (entity, presentationSlide) => {
      if (!entity) throw new Error(`Missing guided-tour destination for slide ${presentationSlide}.`)
      return { id: entity.id, name: entity.name, x: entity.x, y: entity.y, presentationSlide }
    }
    const destinations = [
      { id: 'cover', name: 'Traditions of Odisha', x: this.player.x, y: this.player.y, presentationSlide: 1 },
      tourStop(npcPoints.find((npc) => npc.id === 'guide'), 2),
      tourStop(npcPoints.find((npc) => npc.id === 'festival'), 3),
      tourStop(npcPoints.find((npc) => npc.id === 'dancer'), 4),
      tourStop(npcPoints.find((npc) => npc.id === 'weaver'), 5),
      tourStop(npcPoints.find((npc) => npc.id === 'cook'), 6),
      tourStop(npcPoints.find((npc) => npc.id === 'calendar'), 7),
      tourStop(pointsOfInterest.find((place) => place.id === 'bhubaneswar'), 8),
      tourStop(pointsOfInterest.find((place) => place.id === 'puri'), 9),
      tourStop(pointsOfInterest.find((place) => place.id === 'konark'), 10),
      tourStop(architecturalMonuments[0], 11),
    ]
    this.guidedTour = { active: true, waiting: false, destinations, index: 0, path: [], pathIndex: 0 }
    this.planGuidedTourPath()
    this.publishState(null)
  }

  planGuidedTourPath() {
    const destination = this.guidedTour.destinations[this.guidedTour.index]
    if (!destination) {
      this.guidedTour.active = false
      this.guidedTour.waiting = false
      return
    }
    const path = findWalkablePath(this.player, destination, (x, y) => this.canMove(x, y), worldSize)
    if (!path) throw new Error(`Could not find a walkable tour route to ${destination.name}.`)
    this.guidedTour.path = path
    this.guidedTour.pathIndex = 1
  }

  /** @param {number} delta */
  advanceGuidedTour(delta) {
    let remaining = delta
    while (remaining > 0 && this.guidedTour.pathIndex < this.guidedTour.path.length) {
      const waypoint = this.guidedTour.path[this.guidedTour.pathIndex]
      if (!waypoint) break
      const dx = waypoint.x - this.player.x
      const dy = waypoint.y - this.player.y
      const distance = Math.hypot(dx, dy)
      if (distance < 0.5) {
        this.guidedTour.pathIndex += 1
        continue
      }
      const moveTime = Math.min(remaining, distance / this.player.speed)
      updatePlayer(this.player, {
        right: dx > 0,
        left: dx < 0,
        down: dy > 0,
        up: dy < 0,
      }, moveTime, (x, y) => this.canMove(x, y))
      remaining -= moveTime
      if (Math.hypot(waypoint.x - this.player.x, waypoint.y - this.player.y) < 0.5) {
        this.guidedTour.pathIndex += 1
      }
    }
    if (this.guidedTour.pathIndex >= this.guidedTour.path.length) {
      const destination = this.guidedTour.destinations[this.guidedTour.index]
      if (!destination) return
      if (Math.hypot(destination.x - this.player.x, destination.y - this.player.y) > 56) {
        this.planGuidedTourPath()
        return
      }
      this.guidedTour.waiting = true
      if (locations.some((place) => place.id === destination.id)) this.discovered.add(destination.id)
      this.publishState({
        speaker: destination.name,
        text: '',
        place: 'Guided tour',
        slide: destination.presentationSlide,
        architectureSlide: ARCHITECTURAL_SLIDES.some((slide) => slide.number === destination.presentationSlide)
          ? destination.presentationSlide
          : undefined,
      })
    }
  }

  continueGuidedTour() {
    if (!this.guidedTour.active || !this.guidedTour.waiting) return
    this.guidedTour.index += 1
    this.guidedTour.waiting = false
    if (this.guidedTour.index >= this.guidedTour.destinations.length) {
      this.guidedTour.active = false
      this.guidedTour.path = []
      this.publishState(null)
      return
    }
    this.planGuidedTourPath()
    this.publishState(null)
  }

  cancelGuidedTour() {
    if (!this.guidedTour.active) return
    this.guidedTour.active = false
    this.guidedTour.waiting = false
    this.guidedTour.path = []
    this.player.moving = false
    this.publishState(null)
  }

  /** Open the closest nearby person or landmark. */
  interact() {
    if (this.guidedTour.active) return
    if (this.guideNpc && Math.hypot(this.guideNpc.x - this.player.x, this.guideNpc.y - this.player.y) < INTERACT_DISTANCE) {
      this.startGuidedTour()
      return
    }
    const nearestNpc = npcPoints
      .map((person) => ({ person, distance: Math.hypot(person.x - this.player.x, person.y - this.player.y) }))
      .reduce((best, current) => current.distance < best.distance ? current : best)
    if (nearestNpc.distance < INTERACT_DISTANCE) {
      if (nearestNpc.person.quizmaster) {
        if (this.discovered.size < locations.length) {
          const remaining = locations.length - this.discovered.size
          this.publishState({
            speaker: nearestNpc.person.name,
            text: `I have a four-question culture quiz for you. First explore all ${locations.length} marked places; ${remaining} ${remaining === 1 ? 'place remains' : 'places remain'}.`,
            place: 'The trail quiz',
          })
          return
        }
        if (this.bossUnlocked) {
          this.publishState({
            speaker: nearestNpc.person.name,
            text: this.bossDefeated
              ? 'You have honored every story on the trail. The Forest Warden remembers your courage.'
              : 'You passed the quiz. The Forest Warden waits in the western grove; take a weapon and meet the challenge.',
            place: 'The trail quiz',
          })
          return
        }
        this.quizOpen = true
        this.publishState(null)
        return
      }
      const line = nearestNpc.person.lines[Math.floor(this.elapsed / 5) % nearestNpc.person.lines.length]
      this.publishState({
        speaker: nearestNpc.person.name,
        text: line,
        place: 'A local story',
        slide: nearestNpc.person.presentationSlide,
      })
      return
    }
    const nearestPlace = pointsOfInterest
      .map((spot) => ({ spot, distance: Math.hypot(spot.x - this.player.x, spot.y - this.player.y) }))
      .reduce((best, current) => current.distance < best.distance ? current : best)
    const nearestMonument = architecturalMonuments
      .map((monument) => ({ monument, distance: Math.hypot(monument.x - this.player.x, monument.y - this.player.y) }))
      .reduce((best, current) => current.distance < best.distance ? current : best)
    if (nearestMonument.distance < INTERACT_DISTANCE && nearestMonument.distance < nearestPlace.distance) {
      const monument = nearestMonument.monument
      this.publishState({
        speaker: monument.name,
        text: monument.description,
        place: `${monument.kind} · ${monument.region}`,
        slide: monument.architectureSlide,
        architectureSlide: monument.architectureSlide,
      })
      return
    }
    if (nearestPlace.distance < INTERACT_DISTANCE) {
      const place = nearestPlace.spot
      this.discovered.add(place.id)
      if (place.architectureSlide) {
        this.publishState({
          speaker: place.name,
          text: place.description,
          place: `${place.kind} · ${place.region}`,
          slide: place.architectureSlide,
          architectureSlide: place.architectureSlide,
        })
        return
      }
      const info = locations.find((item) => item.id === place.id)
      if (!info) return
      this.publishState({
        speaker: place.name,
        text: info.description,
        place: `${place.kind} · ${place.region}`,
        slide: place.presentationSlide,
      })
      return
    }
  }

  /** @param {number} answerIndex */
  answerQuiz(answerIndex) {
    if (!this.quizOpen) return
    const question = QUIZ_QUESTIONS[this.quizQuestionIndex]
    if (answerIndex !== question.answer) {
      this.quizQuestionIndex = 0
      this.combatMessage = 'Not quite. The quiz starts again—think of the stories you explored.'
      this.combatMessageTimer = 3.4
      this.publishState(null)
      return
    }

    this.quizQuestionIndex += 1
    if (this.quizQuestionIndex === QUIZ_QUESTIONS.length) {
      this.quizOpen = false
      this.bossUnlocked = true
      this.enemies.push(createForestWarden(bossArena))
      this.combatMessage = 'Quiz complete! The Forest Warden has appeared in the western grove.'
      this.combatMessageTimer = 5
    } else {
      this.combatMessage = 'Correct. Keep going!'
      this.combatMessageTimer = 1.8
    }
    this.publishState(null)
  }

  closeQuiz() {
    if (!this.quizOpen) return
    this.quizOpen = false
    this.publishState(null)
  }

  cycleWeapon() {
    if (this.guidedTour.active || this.lastState?.dialogue || this.quizOpen) return
    const currentIndex = WEAPONS.findIndex((weapon) => weapon.id === this.player.weaponId)
    const next = WEAPONS[(currentIndex + 1) % WEAPONS.length]
    this.player.weaponId = next.id
    this.combatMessage = `${next.name} ready.`
    this.combatMessageTimer = 1.8
    this.publishState()
  }

  /** @param {string} placeId */
  discoverPlace(placeId) {
    const place = pointsOfInterest.find((spot) => spot.id === placeId)
    if (!place) throw new Error(`Unknown place: ${placeId}`)
    this.discovered.add(place.id)
    this.publishState()
  }

  dismissDialogue() {
    this.publishState(null)
  }

  /** @param {number} zoom @param {number} [anchorX] @param {number} [anchorY] */
  setZoom(zoom, anchorX = this.width / 2, anchorY = this.height / 2) {
    const old = this.camera.zoom
    const next = Math.max(0.5, Math.min(1.55, zoom))
    const worldX = this.camera.x + anchorX / old
    const worldY = this.camera.y + anchorY / old
    this.camera.zoom = next
    this.camera.x = worldX - anchorX / next
    this.camera.y = worldY - anchorY / next
    this.camera.x = Math.max(0, Math.min(worldSize.width - this.width / next, this.camera.x))
    this.camera.y = Math.max(0, Math.min(worldSize.height - this.height / next, this.camera.y))
    this.publishState()
    this.render()
  }

  /** @param {number} screenDx @param {number} screenDy */
  panBy(screenDx, screenDy) {
    this.panHold = true
    this.camera.x -= screenDx / this.camera.zoom
    this.camera.y -= screenDy / this.camera.zoom
    this.camera.x = Math.max(0, Math.min(worldSize.width - this.width / this.camera.zoom, this.camera.x))
    this.camera.y = Math.max(0, Math.min(worldSize.height - this.height / this.camera.zoom, this.camera.y))
    this.render()
  }

  /** Render the map and entities to the game canvas. */
  render() {
    if (this.width > 0 && this.height > 0) this.renderer.render(this)
  }
}
