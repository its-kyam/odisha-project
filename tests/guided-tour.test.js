import assert from 'node:assert/strict'
import test from 'node:test'
import { OdishaGame } from '../src/game/game.js'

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

test('Story Guide presents each slide from 1 through 11 once and stops', () => {
  const game = createGame()
  game.startGuidedTour()
  const shownSlides = []

  while (game.guidedTour.active) {
    const destination = game.guidedTour.destinations[game.guidedTour.index]
    const arrival = game.guidedTour.path.at(-1)
    game.player.x = arrival.x
    game.player.y = arrival.y
    game.guidedTour.pathIndex = game.guidedTour.path.length
    game.advanceGuidedTour(0.05)
    shownSlides.push(game.lastState.dialogue.slide)
    game.continueGuidedTour()
  }

  assert.deepEqual(shownSlides, Array.from({ length: 11 }, (_, index) => index + 1))
  assert.equal(game.lastState.dialogue, null)
})

test('cancelling the guided tour stops its automatic movement', () => {
  const game = createGame()
  game.startGuidedTour()
  game.player.moving = true

  game.cancelGuidedTour()

  assert.equal(game.guidedTour.active, false)
  assert.equal(game.player.moving, false)
})
