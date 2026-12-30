import { ODISHA_BOUNDARY, WORLD_SIZE } from './odisha-boundary.js'

const MIN_LON = 81.3883644
const MAX_LAT = 22.5675124

/**
 * @typedef {{id:string, name:string, region:string, kind:string, lon:number, lat:number, color:string, description:string}} Location
 * @typedef {Location & {x:number, y:number}} PointOfInterest
 */

export const worldSize = WORLD_SIZE
export const boundary = ODISHA_BOUNDARY

/** @param {number} lon @param {number} lat */
export function pointAt(lon, lat) {
  return {
    x: Math.round(180 + (lon - MIN_LON) * 220),
    y: Math.round(140 + (MAX_LAT - lat) * 235),
  }
}

/** @param {number} x @param {number} y */
export function coordinatesAt(x, y) {
  return {
    longitude: MIN_LON + (x - 180) / 220,
    latitude: MAX_LAT - (y - 140) / 235,
  }
}

/** @param {number} x @param {number} y */
export function containsPoint(x, y) {
  let inside = false
  for (let i = 0, j = boundary.length - 1; i < boundary.length; j = i++) {
    const [xi, yi] = boundary[i]
    const [xj, yj] = boundary[j]
    const crosses = yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi
    if (crosses) inside = !inside
  }
  return inside
}

export const locations = [
  { id: 'bhubaneswar', name: 'Bhubaneswar', region: 'Coastal Plains', kind: 'Capital', lon: 85.8245, lat: 20.2961, color: '#e6b955', description: 'The temple city. Stone towers rise above old lanes, and the scent of mahaprasad drifts from the Lingaraj shrine.' },
  { id: 'puri', name: 'Puri', region: 'Coastal Plains', kind: 'Pilgrimage coast', lon: 85.8312, lat: 19.8135, color: '#e9a95e', description: 'Sea wind, golden sand, and the Rath Yatra route. Puri has welcomed pilgrims to the Jagannath temple for centuries.' },
  { id: 'konark', name: 'Konark', region: 'Coastal Plains', kind: 'Sun temple', lon: 86.0946, lat: 19.8876, color: '#df895e', description: 'The Sun Temple stands as a stone chariot on the coast, its carved wheels keeping time with the morning light.' },
  { id: 'chilika', name: 'Chilika Lake', region: 'Southern Coast', kind: 'Lagoon', lon: 85.25, lat: 19.72, color: '#72b9ad', description: 'A vast brackish lagoon, alive with fishing boats, reed beds, and winter flocks of migratory birds.' },
  { id: 'cuttack', name: 'Cuttack', region: 'Mahanadi Delta', kind: 'River city', lon: 85.883, lat: 20.4625, color: '#d9bc75', description: 'Silver filigree, old bazaars, and the great Mahanadi delta meeting place of river and road.' },
  { id: 'similipal', name: 'Similipal', region: 'Northern Highlands', kind: 'Tiger reserve', lon: 86.36, lat: 21.93, color: '#8cb874', description: 'A cool green highland of sal forest, waterfalls, and red-earth tracks in Mayurbhanj.' },
  { id: 'sambalpur', name: 'Sambalpur', region: 'Western Plateau', kind: 'Weaving town', lon: 83.97, lat: 21.47, color: '#a8b875', description: 'Sambalpuri ikat is woven here: vivid threads resist-dyed into patterns before the first pass of the loom.' },
  { id: 'koraput', name: 'Koraput', region: 'Eastern Ghats', kind: 'Highland town', lon: 82.72, lat: 18.81, color: '#9cb67a', description: 'The Eastern Ghats fold into cool ridges, shaded coffee gardens, and villages high above the plains.' },
  { id: 'daringbadi', name: 'Daringbadi', region: 'Eastern Ghats', kind: 'Hill station', lon: 84.12, lat: 19.91, color: '#a6bd81', description: 'Pine-scented slopes and quiet waterfalls make this highland village feel far from the coast.' },
  { id: 'rourkela', name: 'Rourkela', region: 'Northern Highlands', kind: 'Forest gateway', lon: 84.86, lat: 22.26, color: '#91ad78', description: 'Set among wooded hills where the rivers of the north gather strength before flowing east.' },
]

export const pointsOfInterest = locations.map((place) => ({ ...place, ...pointAt(place.lon, place.lat) }))

export const npcs = [
  { id: 'weaver', name: 'Madhabi, the weaver', lon: 85.88, lat: 20.43, color: 'rose', lines: ['A Sambalpuri pattern starts long before the loom.', 'We tie and dye each thread first. The pattern is waiting inside the yarn.'] },
  { id: 'fisher', name: 'Bira, the boatman', lon: 85.22, lat: 19.74, color: 'ochre', lines: ['The lagoon changes its color with the clouds.', 'We leave before sunrise. The birds get the best fishing spots if we are late.'] },
  { id: 'storyteller', name: 'Dhana, the storyteller', lon: 86.34, lat: 21.92, color: 'indigo', lines: ['The forest paths have their own seasons.', 'Listen for the cicadas. They tell you when the evening rain is near.'] },
  { id: 'potter', name: 'Gopal, the potter', lon: 85.82, lat: 20.31, color: 'teal', lines: ['This clay comes from the riverbank.', 'A little water, a steady hand, and the wheel remembers what to do.'] },
  { id: 'guide', name: 'Lata, the hill guide', lon: 84.12, lat: 19.91, color: 'gold', lines: ['The ridge looks close, but take the shady trail.', 'There is a waterfall above the sal trees. You can hear it before you see it.'] },
]

export const npcPoints = npcs.map((person) => ({ ...person, ...pointAt(person.lon, person.lat) }))

export const obstacles = [
  ...pointsOfInterest.map((place) => ({ x: place.x, y: place.y, radius: place.id === 'chilika' ? 0 : 12, id: place.id })),
  ...npcPoints.map((person) => ({ x: person.x, y: person.y, radius: 15, id: person.id })),
  { ...pointAt(85.92, 20.32), radius: 13, id: 'tree-3' },
  { ...pointAt(84.18, 19.96), radius: 18, id: 'rock-1' },
  { ...pointAt(86.31, 21.88), radius: 16, id: 'tree-4' },
]

export const startPosition = pointAt(85.68, 20.34)
