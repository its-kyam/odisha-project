const TILE_SIZE = 8

/**
 * @typedef {{x:number,y:number}} Point
 * @typedef {{x:number,y:number,key:string,g:number,f:number}} SearchNode
 */

/** @param {SearchNode[]} heap @param {SearchNode} node */
function pushHeap(heap, node) {
  heap.push(node)
  let index = heap.length - 1
  while (index > 0) {
    const parent = Math.floor((index - 1) / 2)
    if (heap[parent].f <= node.f) break
    heap[index] = heap[parent]
    index = parent
  }
  heap[index] = node
}

/** @param {SearchNode[]} heap */
function popHeap(heap) {
  const first = heap[0]
  const last = heap.pop()
  if (heap.length && last) {
    let index = 0
    while (true) {
      const left = index * 2 + 1
      const right = left + 1
      if (left >= heap.length) break
      const child = right < heap.length && heap[right].f < heap[left].f ? right : left
      if (heap[child].f >= last.f) break
      heap[index] = heap[child]
      index = child
    }
    heap[index] = last
  }
  return first
}

/**
 * Find a collision-safe route to a walkable tile within interaction distance of a target.
 * @param {Point} start
 * @param {Point} target
 * @param {(x:number,y:number)=>boolean} isWalkable
 * @param {{width:number,height:number}} bounds
 * @returns {Point[]|null}
 */
export function findWalkablePath(start, target, isWalkable, bounds) {
  const columns = Math.ceil(bounds.width / TILE_SIZE)
  const rows = Math.ceil(bounds.height / TILE_SIZE)
  /** @param {number} x @param {number} y */
  const toKey = (x, y) => `${x},${y}`
  /** @param {number} x @param {number} y @returns {Point} */
  const toPoint = (x, y) => ({
    x: Math.min(bounds.width - 1, x * TILE_SIZE + TILE_SIZE / 2),
    y: Math.min(bounds.height - 1, y * TILE_SIZE + TILE_SIZE / 2),
  })
  const startX = Math.max(0, Math.min(columns - 1, Math.floor(start.x / TILE_SIZE)))
  const startY = Math.max(0, Math.min(rows - 1, Math.floor(start.y / TILE_SIZE)))
  const startKey = toKey(startX, startY)
  const goalRadius = 56
  /** @param {number} x @param {number} y */
  const heuristic = (x, y) => Math.max(0, (Math.hypot(x - target.x, y - target.y) - goalRadius) / TILE_SIZE)
  /** @type {SearchNode[]} */
  const open = []
  /** @type {Map<string,string>} */
  const cameFrom = new Map()
  /** @type {Map<string,number>} */
  const costs = new Map([[startKey, 0]])
  /** @type {Set<string>} */
  const closed = new Set()
  const startPoint = toPoint(startX, startY)
  pushHeap(open, { x: startX, y: startY, key: startKey, g: 0, f: heuristic(startPoint.x, startPoint.y) })

  while (open.length) {
    const current = popHeap(open)
    if (!current || closed.has(current.key)) continue
    const point = toPoint(current.x, current.y)
    if (Math.hypot(point.x - target.x, point.y - target.y) <= goalRadius) {
      const route = [point]
      let key = current.key
      while (cameFrom.has(key)) {
        const previous = cameFrom.get(key)
        if (previous === undefined) break
        key = previous
        const [x, y] = key.split(',').map(Number)
        route.push(toPoint(x, y))
      }
      route.reverse()
      route[0] = start
      return route
    }
    closed.add(current.key)

    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const x = current.x + dx
      const y = current.y + dy
      if (x < 0 || y < 0 || x >= columns || y >= rows) continue
      const next = toPoint(x, y)
      const key = toKey(x, y)
      if (closed.has(key) || !isWalkable(next.x, next.y)) continue
      if (dx !== 0 && dy !== 0) {
        const horizontal = toPoint(current.x + dx, current.y)
        const vertical = toPoint(current.x, current.y + dy)
        if (!isWalkable(horizontal.x, horizontal.y) || !isWalkable(vertical.x, vertical.y)) continue
      }
      const g = current.g + (dx !== 0 && dy !== 0 ? Math.SQRT2 : 1)
      if (g >= (costs.get(key) ?? Infinity)) continue
      costs.set(key, g)
      cameFrom.set(key, current.key)
      pushHeap(open, { x, y, key, g, f: g + heuristic(next.x, next.y) })
    }
  }
  return null
}
