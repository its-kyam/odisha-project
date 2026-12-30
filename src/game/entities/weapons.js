const FORWARD = {
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
  up: { x: 0, y: -1 },
}

export const WEAPONS = [
  { id: 'staff', name: 'Bamboo Staff', range: 62, damage: 1, cooldown: 0.38, arc: 0.32, knockback: 95, radial: false },
  { id: 'chakra', name: 'Sun Chakra', range: 122, damage: 1, cooldown: 0.62, arc: 0.76, knockback: 58, radial: false },
  { id: 'conch', name: 'Conch Pulse', range: 86, damage: 2, cooldown: 0.88, arc: 0, knockback: 125, radial: true },
]

/**
 * @param {{x:number,y:number,direction:'up'|'down'|'left'|'right',attackTimer:number,attackCooldown:number,weaponId:string}} player
 * @param {{x:number,y:number,health:number,hitFlash:number,knockbackX:number,knockbackY:number,isBoss?:boolean}[]} enemies
 * @param {string} weaponId
 */
export function swingWeapon(player, enemies, weaponId) {
  const weapon = WEAPONS.find((item) => item.id === weaponId) ?? WEAPONS[0]
  if (player.attackCooldown > 0) return null
  player.weaponId = weapon.id
  player.attackCooldown = weapon.cooldown
  player.attackTimer = 0.26

  const direction = FORWARD[player.direction]
  const target = enemies
    .filter((enemy) => enemy.health > 0)
    .map((enemy) => {
      const dx = enemy.x - player.x
      const dy = enemy.y - player.y
      return { enemy, dx, dy, distance: Math.hypot(dx, dy) }
    })
    .filter(({ dx, dy, distance }) => distance < weapon.range && (
      weapon.radial
        || (dx * direction.x + dy * direction.y) / Math.max(distance, 1) > weapon.arc
    ))
    .sort((a, b) => a.distance - b.distance)[0]

  if (!target) return null
  target.enemy.health -= weapon.damage
  target.enemy.hitFlash = 0.24
  if (weapon.radial) {
    const distance = Math.max(target.distance, 1)
    target.enemy.knockbackX = (target.dx / distance) * weapon.knockback
    target.enemy.knockbackY = (target.dy / distance) * weapon.knockback
  } else {
    target.enemy.knockbackX = direction.x * (target.enemy.isBoss ? weapon.knockback * 0.3 : weapon.knockback)
    target.enemy.knockbackY = direction.y * (target.enemy.isBoss ? weapon.knockback * 0.3 : weapon.knockback)
  }
  return target.enemy
}
