import { ODISHA_BOUNDARY, WORLD_SIZE } from './odisha-boundary.js'
import { ARCHITECTURE_SLIDE_START } from './education.js'

const MIN_LON = 81.3883644
const MAX_LAT = 22.5675124

/**
 * @typedef {{id:string, name:string, region:string, kind:string, lon:number, lat:number, color:string, description:string, presentationSlide:number}} Location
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
  { id: 'bhubaneswar', name: 'Bhubaneswar', region: 'Coastal Plains', kind: 'Capital', lon: 85.8245, lat: 20.2961, color: '#e6b955', description: 'The temple city. Stone towers rise above old lanes, and the scent of mahaprasad drifts from the Lingaraj shrine.', presentationSlide: 2, architectureSlide: ARCHITECTURE_SLIDE_START },
  { id: 'puri', name: 'Puri', region: 'Coastal Plains', kind: 'Pilgrimage coast', lon: 85.8312, lat: 19.8135, color: '#e9a95e', description: 'Sea wind, golden sand, and the Rath Yatra route. Puri has welcomed pilgrims to the Jagannath temple for centuries.', presentationSlide: 3, architectureSlide: ARCHITECTURE_SLIDE_START + 1 },
  { id: 'konark', name: 'Konark', region: 'Coastal Plains', kind: 'Sun temple', lon: 86.0946, lat: 19.8876, color: '#df895e', description: 'The Sun Temple stands as a stone chariot on the coast, its carved wheels keeping time with the morning light.', presentationSlide: 2, architectureSlide: ARCHITECTURE_SLIDE_START + 2 },
  { id: 'chilika', name: 'Chilika Lake', region: 'Southern Coast', kind: 'Lagoon', lon: 85.25, lat: 19.72, color: '#72b9ad', description: 'A vast brackish lagoon, alive with fishing boats, reed beds, and winter flocks of migratory birds.', presentationSlide: 6 },
  { id: 'cuttack', name: 'Cuttack', region: 'Mahanadi Delta', kind: 'River city', lon: 85.883, lat: 20.4625, color: '#d9bc75', description: 'Silver filigree, old bazaars, and the great Mahanadi delta meeting place of river and road.', presentationSlide: 5 },
  { id: 'similipal', name: 'Similipal', region: 'Northern Highlands', kind: 'Tiger reserve', lon: 86.36, lat: 21.93, color: '#8cb874', description: 'A cool green highland of sal forest, waterfalls, and red-earth tracks in Mayurbhanj.', presentationSlide: 7 },
  { id: 'sambalpur', name: 'Sambalpur', region: 'Western Plateau', kind: 'Weaving town', lon: 83.97, lat: 21.47, color: '#a8b875', description: 'Sambalpuri ikat is woven here: vivid threads resist-dyed into patterns before the first pass of the loom.', presentationSlide: 5 },
  { id: 'koraput', name: 'Koraput', region: 'Eastern Ghats', kind: 'Highland town', lon: 82.72, lat: 18.81, color: '#9cb67a', description: 'The Eastern Ghats fold into cool ridges, shaded coffee gardens, and villages high above the plains.', presentationSlide: 4 },
  { id: 'daringbadi', name: 'Daringbadi', region: 'Eastern Ghats', kind: 'Hill station', lon: 84.12, lat: 19.91, color: '#a6bd81', description: 'Pine-scented slopes and quiet waterfalls make this highland village feel far from the coast.', presentationSlide: 4 },
  { id: 'rourkela', name: 'Rourkela', region: 'Northern Highlands', kind: 'Forest gateway', lon: 84.86, lat: 22.26, color: '#91ad78', description: 'Set among wooded hills where the rivers of the north gather strength before flowing east.', presentationSlide: 2 },
]

export const pointsOfInterest = locations.map((place) => ({ ...place, ...pointAt(place.lon, place.lat) }))

export const architecturalMonuments = [
  { id: 'udayagiri-khandagiri', name: 'Udayagiri & Khandagiri Caves', region: 'Bhubaneswar', kind: 'Rock-cut caves', lon: 85.8065, lat: 20.2582, description: 'Ancient Jain caves turn the sandstone twin hills into a landscape of shrines, inscriptions, and monastic chambers.', architectureSlide: ARCHITECTURE_SLIDE_START + 3 },
  { id: 'khandagiri', name: 'Khandagiri Caves', region: 'Bhubaneswar', kind: 'Rock-cut caves', lon: 85.7958, lat: 20.2585, description: 'Carved caves and shrines follow the sandstone slopes of Khandagiri, a historic Jain pilgrimage hill.', architectureSlide: ARCHITECTURE_SLIDE_START + 4 },
  { id: 'dhauli', name: 'Dhauli Shanti Stupa', region: 'Bhubaneswar', kind: 'Peace monument', lon: 85.8395, lat: 20.1922, description: 'The white Shanti Stupa overlooks the Daya River, near rock edicts associated with Ashoka.', architectureSlide: ARCHITECTURE_SLIDE_START + 5 },
  { id: 'mukteshwar', name: 'Mukteshwar Temple', region: 'Bhubaneswar', kind: 'Kalinga temple', lon: 85.8342, lat: 20.2381, description: 'A sandstone shrine famed for its carved gateway and finely detailed Kalinga-style architecture.', architectureSlide: ARCHITECTURE_SLIDE_START + 6 },
  { id: 'barabati', name: 'Barabati Fort', region: 'Cuttack', kind: 'Historic fort', lon: 85.8832, lat: 20.4827, description: 'The old fort’s surviving gateway recalls Cuttack’s role as a guarded river settlement.', architectureSlide: ARCHITECTURE_SLIDE_START + 7 },
  { id: 'rajarani', name: 'Rajarani Temple', region: 'Bhubaneswar', kind: 'Kalinga temple', lon: 85.8394, lat: 20.2408, description: 'Rajarani is a celebrated sandstone monument, known for its sculpted tower and elaborate stonework.', architectureSlide: ARCHITECTURE_SLIDE_START + 8 },
].map((monument) => ({ ...monument, ...pointAt(monument.lon, monument.lat) }))

export const bossArena = pointAt(83.35, 20.25)

export const npcs = [
  { id: 'guide', name: 'Ananya, Odisha Storykeeper', lon: 84.5, lat: 21.35, style: 'guide', outfit: '#356b68', trim: '#e2c873', presentationSlide: 2, lines: ['Odisha stretches from the Bay of Bengal to forested hills, with many languages and traditions.', 'The Mahanadi delta, eastern ghats, and long coastline shape very different lives across the state.'] },
  { id: 'festival', name: 'Dola, Rath Yatra Drummer', lon: 85.45, lat: 19.95, style: 'drummer', outfit: '#a84d3b', trim: '#f0c76c', presentationSlide: 3, lines: ['Rath Yatra fills Puri with music as the great chariots travel through the city.', 'Raja Parba celebrates the earth and the arrival of the monsoon.'] },
  { id: 'dancer', name: 'Ila, Odissi Dancer', lon: 84.35, lat: 20.35, style: 'dancer', outfit: '#913c5d', trim: '#f0cf82', presentationSlide: 4, lines: ['Odissi tells stories through precise gestures, expressive eyes, and sculpture-like poses.', 'Gotipua dancers perform acrobatic routines that helped shape the Odissi tradition.'] },
  { id: 'weaver', name: 'Sabitri, Sambalpuri Weaver', lon: 83.78, lat: 21.42, style: 'weaver', outfit: '#466b4c', trim: '#e4b85f', presentationSlide: 5, lines: ['Ikat patterns are formed by tying and dyeing the threads before they are woven.', 'Sambalpuri cloth is known for bold colors and patterns that meet across the loom.'] },
  { id: 'cook', name: 'Gauri, Temple Kitchen Cook', lon: 85.25, lat: 20.05, style: 'cook', outfit: '#b77a31', trim: '#f4dfae', presentationSlide: 6, lines: ['Pakhala is rice soaked and lightly fermented, often served cool on a hot day.', 'Mahaprasad is prepared in the Jagannath Temple kitchen and shared with visitors.'] },
  { id: 'calendar', name: 'Malati, Keeper of Sacred Months', lon: 84.25, lat: 20.55, style: 'calendar', outfit: '#56518b', trim: '#d9c57d', quizmaster: true, presentationSlide: 7, lines: ['Rituals and sacred months connect seasonal change with community life.', 'When you have visited every marked place, come back for a short Odisha culture quiz.'] },
]

export const npcPoints = npcs.map((person, index) => ({ ...person, phase: index * 1.37, ...pointAt(person.lon, person.lat) }))

export const obstacles = [
  ...pointsOfInterest.map((place) => ({ x: place.x, y: place.y, radius: place.id === 'chilika' ? 0 : 12, id: place.id })),
  ...architecturalMonuments.map((monument) => ({ x: monument.x, y: monument.y, radius: 10, id: monument.id })),
  ...npcPoints.map((person) => ({ x: person.x, y: person.y, radius: 15, id: person.id })),
  { ...pointAt(83.62, 20.71), radius: 13, id: 'tree-3' },
  { ...pointAt(84.02, 20.02), radius: 18, id: 'rock-1' },
  { ...pointAt(85.12, 21.12), radius: 16, id: 'tree-4' },
]

export const startPosition = pointAt(85.68, 20.34)
