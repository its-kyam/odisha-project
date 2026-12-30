import { containsPoint, pointAt } from '../world/world.js'

const clearings = [
  pointAt(86.0, 21.45),
  pointAt(84.65, 21.25),
  pointAt(83.65, 20.75),
  pointAt(84.05, 19.55),
  pointAt(82.95, 18.55),
]

export function createForestWisps() {
  return clearings
    .filter((spot) => containsPoint(spot.x, spot.y))
    .map((spot, index) => ({
      id: `wisp-${index}`,
      x: spot.x,
      y: spot.y,
      homeX: spot.x,
      homeY: spot.y,
      phase: index * 1.72,
      time: 0,
      health: 2,
      maxHealth: 2,
      isBoss: false,
      hitFlash: 0,
      attackCooldown: 0,
      knockbackX: 0,
      knockbackY: 0,
    }))
}

/** @param {{x:number,y:number}} position */
export function createForestWarden(position) {
  return {
    id: 'forest-warden',
    x: position.x,
    y: position.y,
    homeX: position.x,
    homeY: position.y,
    phase: 0,
    time: 0,
    health: 14,
    maxHealth: 14,
    isBoss: true,
    hitFlash: 0,
    attackCooldown: 0,
    knockbackX: 0,
    knockbackY: 0,
  }
}

/**
 * @param {ReturnType<typeof createForestWisps>} enemies
 * @param {{x:number,y:number}} player
 * @param {number} delta
 * @param {(x:number,y:number)=>boolean} canMove
 * @param {()=>void} onTouch
 */
export function updateForestWisps(enemies, player, delta, canMove, onTouch) {
  for (const enemy of enemies) {
    if (enemy.health <= 0) continue
    enemy.time += delta
    enemy.hitFlash = Math.max(0, enemy.hitFlash - delta)
    enemy.attackCooldown = Math.max(0, enemy.attackCooldown - delta)

    if (Math.hypot(enemy.knockbackX, enemy.knockbackY) > 0.5) {
      const nextX = enemy.x + enemy.knockbackX * delta
      const nextY = enemy.y + enemy.knockbackY * delta
      if (canMove(nextX, enemy.y)) enemy.x = nextX
      if (canMove(enemy.x, nextY)) enemy.y = nextY
      enemy.knockbackX *= 0.72
      enemy.knockbackY *= 0.72
    } else {
      const dx = player.x - enemy.x
      const dy = player.y - enemy.y
      const distance = Math.hypot(dx, dy)
      const goalX = distance < 158
        ? player.x - (dx / Math.max(distance, 1)) * 20
        : enemy.homeX + Math.sin(enemy.time * 0.7 + enemy.phase) * 18
      const goalY = distance < 158
        ? player.y - (dy / Math.max(distance, 1)) * 20
        : enemy.homeY + Math.cos(enemy.time * 0.8 + enemy.phase) * 12
      const goalDx = goalX - enemy.x
      const goalDy = goalY - enemy.y
      const goalDistance = Math.hypot(goalDx, goalDy)
      if (goalDistance > 1) {
        const speed = enemy.isBoss
          ? distance < 230 ? 33 : 9
          : distance < 158 ? 42 : 13
        const moveX = (goalDx / goalDistance) * Math.min(goalDistance, speed * delta)
        const moveY = (goalDy / goalDistance) * Math.min(goalDistance, speed * delta)
        if (canMove(enemy.x + moveX, enemy.y)) enemy.x += moveX
        if (canMove(enemy.x, enemy.y + moveY)) enemy.y += moveY
      }
    }

    if (Math.hypot(enemy.x - player.x, enemy.y - player.y) < (enemy.isBoss ? 39 : 27) && enemy.attackCooldown === 0) {
      enemy.attackCooldown = enemy.isBoss ? 1.15 : 0.9
      onTouch()
    }
  }
}
