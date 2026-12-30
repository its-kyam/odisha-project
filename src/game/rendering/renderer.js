import { spriteFrame } from '../entities/player.js'
import { npcPoints, pointsOfInterest } from '../world/world.js'

/**
 * @typedef {{depth:number, type:'tree', entity:{x:number, y:number, kind:number}} |
 *   {depth:number, type:'landmark', entity:{x:number, y:number, id:string}} |
 *   {depth:number, type:'enemy', entity:{x:number, y:number, phase:number, time:number, health:number, hitFlash:number}} |
 *   {depth:number, type:'npc'|'player', entity:{x:number, y:number}}} Drawable
 */

/** @param {string} path @returns {HTMLImageElement} */
function imageAt(path) {
  const image = new Image()
  image.src = `${import.meta.env.BASE_URL}${path}`
  return image
}

export class CanvasRenderer {
  /** @param {HTMLCanvasElement} canvas */
  constructor(canvas) {
    const context = canvas.getContext('2d')
    if (!context) throw new Error('This browser could not create a 2D canvas context.')
    this.canvas = canvas
    this.ctx = context
    this.map = imageAt('assets/odisha-map.svg')
    this.playerSprite = imageAt('assets/character.svg')
    this.npcSprite = imageAt('assets/npc.svg')
    this.treeSprite = imageAt('assets/sal-forest-trees.svg')
    this.landmarkSprite = imageAt('assets/odisha-shrines.svg')
    this.wispSprite = imageAt('assets/forest-wisp.svg')
    this.staffSprite = imageAt('assets/bamboo-staff.svg')
  }

  /** @param {number} width @param {number} height @param {number} pixelRatio */
  resize(width, height, pixelRatio) {
    const ratio = Math.min(2, Math.max(1, pixelRatio))
    this.canvas.width = Math.round(width * ratio)
    this.canvas.height = Math.round(height * ratio)
    this.canvas.style.width = `${width}px`
    this.canvas.style.height = `${height}px`
    this.ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
  }

  /** @param {import('../game.js').OdishaGame} game */
  render(game) {
    const ctx = this.ctx
    const { x: camX, y: camY, zoom } = game.camera
    ctx.save()
    ctx.clearRect(0, 0, game.width, game.height)
    ctx.fillStyle = '#173e49'
    ctx.fillRect(0, 0, game.width, game.height)
    ctx.imageSmoothingEnabled = false
    ctx.translate(-Math.round(camX * zoom), -Math.round(camY * zoom))
    ctx.scale(zoom, zoom)
    if (this.map.complete && this.map.naturalWidth) ctx.drawImage(this.map, 0, 0)

    /** @type {Drawable[]} */
    const drawables = []
    if (this.treeSprite.complete && this.treeSprite.naturalWidth) {
      for (const tree of game.trees) drawables.push({ depth: tree.y + 8, type: 'tree', entity: tree })
    }
    for (const place of pointsOfInterest) {
      if (place.id !== 'chilika' && this.landmarkSprite.complete && this.landmarkSprite.naturalWidth) {
        drawables.push({ depth: place.y + 7, type: 'landmark', entity: place })
      }
    }
    for (const npc of npcPoints) {
      drawables.push({ depth: npc.y, type: 'npc', entity: npc })
    }
    for (const enemy of game.enemies) {
      if (enemy.health > 0) drawables.push({ depth: enemy.y, type: 'enemy', entity: enemy })
    }
    drawables.push({ depth: game.player.y, type: 'player', entity: game.player })
    drawables.sort((a, b) => a.depth - b.depth)

    for (const item of drawables) {
      const { x, y } = item.entity
      if (item.type === 'tree') {
        ctx.drawImage(this.treeSprite, item.entity.kind * 64, 0, 64, 64, x - 32, y - 48, 64, 64)
      } else if (item.type === 'landmark') {
        const shrine = item.entity.id === 'konark' ? 128 : item.entity.id === 'bhubaneswar' ? 0 : 64
        ctx.drawImage(this.landmarkSprite, shrine, 0, 64, 80, x - 32, y - 62, 64, 80)
      } else if (item.type === 'npc') {
        this.drawCharacter(game, x, y, false)
      } else if (item.type === 'enemy') {
        this.drawWisp(item.entity)
      } else {
        this.drawCharacter(game, x, y, true)
      }
    }
    if (game.player.attackTimer > 0) this.drawStaff(game)

    if (game.settings.labels) {
      for (const place of pointsOfInterest) {
        if (Math.hypot(game.player.x - place.x, game.player.y - place.y) < 330) {
          this.drawNameplate(ctx, place.x, place.y + 38, place.name)
        }
      }
      for (const npc of npcPoints) {
        if (Math.hypot(game.player.x - npc.x, game.player.y - npc.y) < 300) {
          this.drawNameplate(ctx, npc.x, npc.y - 30, npc.name.split(',')[0])
        }
      }
    }

    const target = game.lastState?.activeTarget
    if (!game.lastState?.dialogue && target?.type === 'person') {
      const person = npcPoints.find((npc) => npc.name === target.name)
      if (person) this.drawPrompt(ctx, person)
    } else if (!game.lastState?.dialogue && target?.type === 'place') {
      const place = pointsOfInterest.find((spot) => spot.name === target.name)
      if (place) this.drawPrompt(ctx, place)
    }
    ctx.restore()
  }

  /** @param {import('../game.js').OdishaGame} game @param {number} x @param {number} y @param {boolean} isPlayer */
  drawCharacter(game, x, y, isPlayer) {
    const sprite = isPlayer ? this.playerSprite : this.npcSprite
    if (!sprite.complete || !sprite.naturalWidth) return
    const frame = isPlayer ? spriteFrame(game.player) : { x: Math.floor(game.elapsed * 2) % 2 * 32, y: 0 }
    const bob = game.settings.calmMotion ? 0 : game.player.moving ? Math.sin(game.elapsed * 18) * 1.5 : Math.sin(game.elapsed * 2.4) * 0.7
    this.ctx.drawImage(sprite, frame.x, frame.y, 32, 40, Math.round(x - 16), Math.round(y - 34 + (isPlayer ? bob : 0)), 32, 40)
  }

  /** @param {{x:number,y:number,phase:number,time:number,health:number,hitFlash:number}} enemy */
  drawWisp(enemy) {
    if (!this.wispSprite.complete || !this.wispSprite.naturalWidth) return
    const frame = Math.floor(enemy.time * 4 + enemy.phase) % 2
    this.ctx.drawImage(this.wispSprite, frame * 64, 0, 64, 48, Math.round(enemy.x - 25), Math.round(enemy.y - 40), 50, 40)
    if (enemy.health < 2 || enemy.hitFlash > 0) {
      this.ctx.fillStyle = '#372f32'
      this.ctx.fillRect(Math.round(enemy.x - 10), Math.round(enemy.y - 43), 20, 4)
      this.ctx.fillStyle = '#d78561'
      this.ctx.fillRect(Math.round(enemy.x - 9), Math.round(enemy.y - 42), Math.max(0, enemy.health * 9), 2)
    }
  }

  /** @param {import('../game.js').OdishaGame} game */
  drawStaff(game) {
    if (!this.staffSprite.complete || !this.staffSprite.naturalWidth) return
    const angles = { up: 0, right: Math.PI / 2, down: Math.PI, left: -Math.PI / 2 }
    const { x, y, direction, attackTimer } = game.player
    const swing = (0.2 - attackTimer) * 6 - 0.6
    this.ctx.save()
    this.ctx.translate(Math.round(x), Math.round(y - 17))
    this.ctx.rotate(angles[direction] + swing)
    this.ctx.drawImage(this.staffSprite, -6, -24, 12, 48)
    this.ctx.restore()
  }

  /** @param {CanvasRenderingContext2D} ctx @param {number} x @param {number} y @param {string} text */
  drawNameplate(ctx, x, y, text) {
    ctx.font = '9px monospace'
    ctx.textAlign = 'center'
    const width = ctx.measureText(text).width + 12
    ctx.fillStyle = 'rgba(25, 44, 37, .82)'
    ctx.fillRect(Math.round(x - width / 2), Math.round(y - 11), Math.round(width), 15)
    ctx.fillStyle = '#eee0bd'
    ctx.fillText(text, Math.round(x), Math.round(y))
  }

  /** @param {CanvasRenderingContext2D} ctx @param {{x:number, y:number}} place */
  drawPrompt(ctx, place) {
    const x = place.x
    const y = place.y - 55
    ctx.fillStyle = '#e8d5a6'
    ctx.fillRect(x - 10, y - 10, 20, 20)
    ctx.fillStyle = '#293a32'
    ctx.font = 'bold 12px monospace'
    ctx.textAlign = 'center'
    ctx.fillText('E', x, y + 4)
  }
}
