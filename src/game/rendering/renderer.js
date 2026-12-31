import { spriteFrame } from '../entities/player.js'
import { architecturalMonuments, npcPoints, pointsOfInterest } from '../world/world.js'

/**
 * @typedef {{depth:number, type:'tree', entity:{x:number,y:number,kind:number}} |
 *   {depth:number, type:'detail', entity:{x:number,y:number,kind:number}} |
 *   {depth:number, type:'arena', entity:{x:number,y:number}} |
 *   {depth:number, type:'landmark', entity:{x:number, y:number, id:string}} |
 *   {depth:number, type:'enemy', entity:{x:number, y:number, phase:number, time:number, health:number, maxHealth:number, hitFlash:number, isBoss?:boolean}} |
 *   {depth:number, type:'npc', entity:{x:number, y:number, name:string, style:string, outfit:string, trim:string, phase?:number}} |
 *   {depth:number, type:'player', entity:{x:number, y:number}}} Drawable
 */

/** @param {string} path @returns {HTMLImageElement} */
function imageAt(path) {
  const image = new Image()
  image.src = `${import.meta.env?.BASE_URL ?? '/'}${path}`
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
    for (const detail of game.groundDetails) {
      drawables.push({ depth: detail.y + 2, type: 'detail', entity: detail })
    }
    const bossPosition = game.lastState
    if (game.bossUnlocked && !game.bossDefeated && bossPosition) {
      drawables.push({ depth: bossPosition.bossY - 4, type: 'arena', entity: { x: bossPosition.bossX, y: bossPosition.bossY } })
    }
    for (const place of pointsOfInterest) {
      if (place.id !== 'chilika' && this.landmarkSprite.complete && this.landmarkSprite.naturalWidth) {
        drawables.push({ depth: place.y + 7, type: 'landmark', entity: place })
      }
    }
    for (const monument of architecturalMonuments) {
      if (this.landmarkSprite.complete && this.landmarkSprite.naturalWidth) {
        drawables.push({ depth: monument.y + 7, type: 'landmark', entity: monument })
      }
    }
    for (const npc of npcPoints) {
      drawables.push({ depth: npc.y, type: 'npc', entity: npc })
    }
    if (game.guideNpc) {
      drawables.push({ depth: game.guideNpc.y, type: 'npc', entity: game.guideNpc })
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
      } else if (item.type === 'detail') {
        this.drawGroundDetail(item.entity)
      } else if (item.type === 'arena') {
        this.drawArena(item.entity)
      } else if (item.type === 'landmark') {
        const shrine = item.entity.id === 'konark' ? 128 : item.entity.id === 'bhubaneswar' ? 0 : 64
        ctx.drawImage(this.landmarkSprite, shrine, 0, 64, 80, x - 32, y - 62, 64, 80)
      } else if (item.type === 'npc') {
        this.drawNpc(game, item.entity)
      } else if (item.type === 'enemy') {
        if (item.entity.isBoss) this.drawBoss(item.entity)
        else this.drawWisp(item.entity)
      } else {
        this.drawCharacter(game, x, y)
      }
    }
    if (game.player.attackTimer > 0) this.drawWeapon(game)

    if (game.settings.labels) {
      for (const place of pointsOfInterest) {
        if (Math.hypot(game.player.x - place.x, game.player.y - place.y) < 330) {
          this.drawNameplate(ctx, place.x, place.y + 38, place.name)
        }
      }
      for (const monument of architecturalMonuments) {
        if (Math.hypot(game.player.x - monument.x, game.player.y - monument.y) < 300) {
          this.drawNameplate(ctx, monument.x, monument.y + 38, monument.name)
        }
      }
      for (const npc of npcPoints) {
        if (Math.hypot(game.player.x - npc.x, game.player.y - npc.y) < 300) {
          this.drawNameplate(ctx, npc.x, npc.y - 30, npc.name.split(',')[0])
        }
      }
      if (game.guideNpc && Math.hypot(game.player.x - game.guideNpc.x, game.player.y - game.guideNpc.y) < 300) {
        this.drawNameplate(ctx, game.guideNpc.x, game.guideNpc.y - 30, game.guideNpc.name)
      }
    }

    const target = game.lastState?.activeTarget
    if (!game.lastState?.dialogue && target?.type === 'person') {
      const person = npcPoints.find((npc) => npc.name === target.name) ?? (game.guideNpc?.name === target.name ? game.guideNpc : null)
      if (person) this.drawPrompt(ctx, person)
    } else if (!game.lastState?.dialogue && target?.type === 'place') {
      const place = pointsOfInterest.find((spot) => spot.name === target.name)
        ?? architecturalMonuments.find((monument) => monument.name === target.name)
      if (place) this.drawPrompt(ctx, place)
    }
    ctx.restore()
  }

  /** @param {import('../game.js').OdishaGame} game @param {number} x @param {number} y */
  drawCharacter(game, x, y) {
    if (!this.playerSprite.complete || !this.playerSprite.naturalWidth) return
    const frame = spriteFrame(game.player)
    const bob = game.settings.calmMotion
      ? 0
      : game.player.moving ? Math.sin(game.elapsed * 18) * 1.5 : Math.sin(game.elapsed * 2.4) * 0.7
    this.ctx.drawImage(this.playerSprite, frame.x, frame.y, 32, 40, Math.round(x - 16), Math.round(y - 34 + bob), 32, 40)
  }

  /** @param {import('../game.js').OdishaGame} game @param {{x:number,y:number,style:string,outfit:string,trim:string,phase?:number}} npc */
  drawNpc(game, npc) {
    if (!this.npcSprite.complete || !this.npcSprite.naturalWidth) return
    const ctx = this.ctx
    const x = Math.round(npc.x)
    const bob = game.settings.calmMotion ? 0 : Math.sin(game.elapsed * 2 + (npc.phase ?? 0)) * 0.8
    const y = Math.round(npc.y + bob)
    const frame = Math.floor(game.elapsed * 2 + (npc.phase ?? 0)) % 2 * 32
    ctx.drawImage(this.npcSprite, frame, 0, 32, 40, x - 16, y - 34, 32, 40)

    ctx.fillStyle = npc.outfit
    ctx.fillRect(x - 7, y - 13, 14, 10)
    ctx.fillRect(x - 9, y - 11, 2, 6)
    ctx.fillRect(x + 7, y - 11, 2, 6)
    ctx.fillStyle = npc.trim
    ctx.fillRect(x - 5, y - 11, 2, 2)
    ctx.fillRect(x + 3, y - 7, 2, 2)

    if (npc.style === 'guide') {
      ctx.fillStyle = npc.trim
      ctx.fillRect(x - 9, y - 31, 18, 3)
      ctx.fillRect(x - 5, y - 34, 10, 3)
      ctx.fillStyle = '#a9c78a'
      ctx.fillRect(x + 8, y - 7, 5, 7)
    } else if (npc.style === 'drummer') {
      ctx.fillStyle = npc.trim
      ctx.fillRect(x + 10, y - 11, 7, 9)
      ctx.fillStyle = '#6e3d32'
      ctx.fillRect(x + 11, y - 9, 5, 1)
      ctx.fillRect(x + 11, y - 5, 5, 1)
    } else if (npc.style === 'dancer') {
      ctx.save()
      ctx.translate(x, y - 8)
      ctx.rotate(-0.65)
      ctx.fillStyle = npc.trim
      ctx.fillRect(-2, -7, 4, 16)
      ctx.restore()
      ctx.fillStyle = npc.trim
      ctx.fillRect(x - 4, y - 32, 8, 2)
    } else if (npc.style === 'weaver') {
      ctx.fillStyle = npc.trim
      ctx.fillRect(x + 10, y - 9, 6, 7)
      ctx.fillStyle = '#eee0bd'
      ctx.fillRect(x + 11, y - 8, 1, 5)
      ctx.fillRect(x + 14, y - 8, 1, 5)
    } else if (npc.style === 'cook') {
      ctx.fillStyle = '#f3e5c4'
      ctx.fillRect(x - 7, y - 34, 14, 5)
      ctx.fillStyle = npc.trim
      ctx.fillRect(x + 11, y - 15, 2, 11)
      ctx.fillRect(x + 9, y - 16, 6, 2)
    } else if (npc.style === 'calendar') {
      ctx.fillStyle = npc.trim
      ctx.fillRect(x + 10, y - 11, 7, 9)
      ctx.fillStyle = '#694b37'
      ctx.fillRect(x + 12, y - 10, 1, 7)
      ctx.fillRect(x + 15, y - 10, 1, 7)
      ctx.fillStyle = '#d5c796'
      ctx.fillRect(x - 5, y - 31, 10, 2)
    }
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

  /** @param {{x:number,y:number,phase:number,time:number,health:number,maxHealth:number,hitFlash:number}} boss */
  drawBoss(boss) {
    if (!this.wispSprite.complete || !this.wispSprite.naturalWidth) return
    const ctx = this.ctx
    const frame = Math.floor(boss.time * 2) % 2
    ctx.save()
    ctx.globalAlpha = 0.28
    ctx.fillStyle = '#d96e54'
    ctx.beginPath()
    ctx.ellipse(boss.x, boss.y - 17, 44, 38, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()
    ctx.drawImage(this.wispSprite, frame * 64, 0, 64, 48, Math.round(boss.x - 39), Math.round(boss.y - 65), 78, 60)
    ctx.strokeStyle = '#f0c76c'
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.moveTo(boss.x - 20, boss.y - 56)
    ctx.lineTo(boss.x - 31, boss.y - 70)
    ctx.lineTo(boss.x - 35, boss.y - 61)
    ctx.moveTo(boss.x + 20, boss.y - 56)
    ctx.lineTo(boss.x + 31, boss.y - 70)
    ctx.lineTo(boss.x + 35, boss.y - 61)
    ctx.stroke()
    ctx.fillStyle = '#382f32'
    ctx.fillRect(Math.round(boss.x - 22), Math.round(boss.y - 75), 44, 5)
    ctx.fillStyle = boss.hitFlash > 0 ? '#fff0ce' : '#d7795d'
    ctx.fillRect(Math.round(boss.x - 21), Math.round(boss.y - 74), Math.max(0, 42 * boss.health / boss.maxHealth), 3)
    this.drawNameplate(ctx, boss.x, boss.y - 83, 'FOREST WARDEN')
  }

  /** @param {{x:number,y:number,kind:number}} detail */
  drawGroundDetail(detail) {
    const ctx = this.ctx
    if (detail.kind === 0) {
      ctx.fillStyle = '#8eaa69'
      ctx.fillRect(detail.x - 4, detail.y - 2, 2, 6)
      ctx.fillRect(detail.x + 2, detail.y - 3, 2, 7)
      ctx.fillStyle = '#e2c873'
      ctx.fillRect(detail.x - 5, detail.y - 4, 3, 3)
      ctx.fillStyle = '#d87860'
      ctx.fillRect(detail.x + 1, detail.y - 5, 3, 3)
    } else if (detail.kind === 1) {
      ctx.fillStyle = '#817b63'
      ctx.fillRect(detail.x - 5, detail.y - 3, 10, 5)
      ctx.fillStyle = '#b2a27a'
      ctx.fillRect(detail.x - 3, detail.y - 4, 4, 2)
    } else {
      ctx.fillStyle = '#789168'
      ctx.fillRect(detail.x - 1, detail.y - 7, 2, 9)
      ctx.fillRect(detail.x - 5, detail.y - 5, 2, 7)
      ctx.fillRect(detail.x + 4, detail.y - 4, 2, 6)
    }
  }

  /** @param {{x:number,y:number}} arena */
  drawArena(arena) {
    const ctx = this.ctx
    ctx.save()
    ctx.strokeStyle = 'rgba(220, 188, 108, .7)'
    ctx.lineWidth = 4
    ctx.beginPath()
    ctx.ellipse(arena.x, arena.y - 3, 58, 28, 0, 0, Math.PI * 2)
    ctx.stroke()
    ctx.fillStyle = '#9c8d68'
    for (const [dx, dy] of [[-50, -8], [-27, -25], [18, -25], [50, -7], [34, 17], [-38, 17]]) {
      ctx.fillRect(arena.x + dx, arena.y + dy, 9, 8)
    }
    ctx.restore()
  }

  /** @param {import('../game.js').OdishaGame} game */
  drawWeapon(game) {
    const angles = { up: 0, right: Math.PI / 2, down: Math.PI, left: -Math.PI / 2 }
    const { x, y, direction, attackTimer } = game.player
    const swing = (0.2 - attackTimer) * 6 - 0.6
    this.ctx.save()
    this.ctx.translate(Math.round(x), Math.round(y - 17))
    this.ctx.rotate(angles[direction] + swing)
    if (game.player.weaponId === 'staff') {
      if (this.staffSprite.complete && this.staffSprite.naturalWidth) this.ctx.drawImage(this.staffSprite, -6, -24, 12, 48)
    } else if (game.player.weaponId === 'chakra') {
      this.ctx.strokeStyle = '#edc96d'
      this.ctx.lineWidth = 4
      this.ctx.beginPath()
      this.ctx.ellipse(0, -38, 17, 24, 0, 0, Math.PI * 2)
      this.ctx.stroke()
      this.ctx.fillStyle = '#fff0bd'
      this.ctx.fillRect(-2, -63, 4, 5)
      this.ctx.fillRect(-2, -14, 4, 5)
    } else {
      this.ctx.strokeStyle = 'rgba(145, 207, 194, .85)'
      this.ctx.lineWidth = 3
      for (const radius of [28, 42, 56]) {
        this.ctx.beginPath()
        this.ctx.arc(0, 0, radius, -Math.PI * 0.8, Math.PI * 0.8)
        this.ctx.stroke()
      }
    }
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
