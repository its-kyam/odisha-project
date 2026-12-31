import assert from 'node:assert/strict'
import test from 'node:test'
import { OdishaGame } from '../src/game/game.js'
import { ARCHITECTURAL_SLIDES, ARCHITECTURE_SLIDE_START } from '../src/game/world/education.js'
import { architecturalMonuments, locations, pointsOfInterest } from '../src/game/world/world.js'

globalThis.Image = class {
  complete = false
  naturalWidth = 0
  set src(value) { this.source = value }
}

function createGame() {
  const context = new Proxy({ measureText: () => ({ width: 1 }) }, {
    get: (target, key) => key in target ? target[key] : () => {},
    set: (target, key, value) => (target[key] = value, true),
  })
  return new OdishaGame({ getContext: () => context }, () => {})
}

test('architecture slides are connected consecutively before the final legacy slide', () => {
  const connectedSlides = [
    ...locations.filter((place) => place.architectureSlide).map((place) => place.architectureSlide),
    ...architecturalMonuments.map((monument) => monument.architectureSlide),
  ].sort((a, b) => a - b)

  assert.equal(ARCHITECTURAL_SLIDES.length, 9)
  assert.deepEqual(
    connectedSlides,
    ARCHITECTURAL_SLIDES.map((_, index) => ARCHITECTURE_SLIDE_START + index),
  )
  assert.ok(ARCHITECTURAL_SLIDES.every((slide) => slide.bullets.length >= 6))
})

test('interacting with each connected monument opens its dedicated slide', () => {
  const game = createGame()
  const connectedPlaces = [
    ...pointsOfInterest.filter((place) => place.architectureSlide),
    ...architecturalMonuments,
  ]

  for (const place of connectedPlaces) {
    game.player.x = place.x
    game.player.y = place.y
    game.interact()
    assert.equal(game.lastState?.dialogue?.slide, place.architectureSlide, place.name)
    game.dismissDialogue()
  }
})
