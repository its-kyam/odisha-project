const FORWARD = {
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
  up: { x: 0, y: -1 },
}

/**
 * @param {{x:number,y:number,direction:'up'|'down'|'left'|'right',attackTimer:number,attackCooldown:number}} player
 * @param {{x:number,y:number,health:number,hitFlash:number,knockbackX:number,knockbackY:number}[]} enemies
 */
export function swingBambooStaff(player, enemies) {
  if (player.attackCooldown > 0) return null
  player.attackCooldown = 0.38
  player.attackTimer = 0.2

  const direction = FORWARD[player.direction]
  const target = enemies
    .filter((enemy) => enemy.health > 0)
    .map((enemy) => {
      const dx = enemy.x - player.x
      const dy = enemy.y - player.y
      return { enemy, dx, dy, distance: Math.hypot(dx, dy) }
    })
    .filter(({ dx, dy, distance }) => distance < 60 && (dx * direction.x + dy * direction.y) / Math.max(distance, 1) > 0.32)
    .sort((a, b) => a.distance - b.distance)[0]

  if (!target) return null
  target.enemy.health -= 1
  target.enemy.hitFlash = 0.2
  target.enemy.knockbackX = direction.x * 95
  target.enemy.knockbackY = direction.y * 95
  return target.enemy
}
