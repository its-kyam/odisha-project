const DIRECTIONS = { down: 0, left: 3, right: 2, up: 1 }

/**
 * @typedef {{x: number, y: number, direction: 'down'|'left'|'right'|'up', frame: number, moving: boolean, walkClock: number, speed: number, runSpeed: number, attackTimer:number, attackCooldown:number, weaponId:string}} Player
 * @typedef {{up?: boolean, down?: boolean, left?: boolean, right?: boolean, run?: boolean}} MovementInput
 */

/** @param {{x: number, y: number}} position @returns {Player} */
export function createPlayer(position) {
  return {
    x: position.x,
    y: position.y,
    direction: 'down',
    frame: 0,
    moving: false,
    walkClock: 0,
    speed: 128,
    runSpeed: 218,
    attackTimer: 0,
    attackCooldown: 0,
    weaponId: 'staff',
  }
}

/** @param {Player} player @param {MovementInput} input @param {number} delta @param {(x: number, y: number, player: Player) => boolean} canMove @returns {Player} */
export function updatePlayer(player, input, delta, canMove) {
  player.attackTimer = Math.max(0, player.attackTimer - delta)
  player.attackCooldown = Math.max(0, player.attackCooldown - delta)
  let x = Number(Boolean(input.right)) - Number(Boolean(input.left))
  let y = Number(Boolean(input.down)) - Number(Boolean(input.up))
  const magnitude = Math.hypot(x, y)
  if (magnitude > 0) {
    x /= magnitude
    y /= magnitude
  }
  player.moving = magnitude > 0
  if (player.moving) {
    if (Math.abs(x) > Math.abs(y)) player.direction = x > 0 ? 'right' : 'left'
    else player.direction = y > 0 ? 'down' : 'up'
    player.walkClock += delta
    player.frame = Math.floor(player.walkClock / 0.12) % 4
    const speed = input.run ? player.runSpeed : player.speed
    const dx = x * speed * delta
    const dy = y * speed * delta
    if (canMove(player.x + dx, player.y, player)) player.x += dx
    if (canMove(player.x, player.y + dy, player)) player.y += dy
  } else {
    player.walkClock += delta
    player.frame = Math.floor(player.walkClock / 0.62) % 2
  }
  return player
}

/** @param {Player} player @returns {{x: number, y: number}} */
export function spriteFrame(player) {
  return { x: player.frame * 32, y: DIRECTIONS[player.direction] * 40 }
}
