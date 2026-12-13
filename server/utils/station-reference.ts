// Filet de sécurité pour la carte : quand une gare TGVmax n'a pas de coordonnées
// dans utils/station-coordinates.ts, on la cherche dans le référentiel SNCF
// « gares-de-voyageurs » (open data), gardé en mémoire pendant 24 h.

type Coordinates = { lat: number; lng: number }

const REFERENCE_URL = 'https://ressources.data.sncf.com/api/explore/v2.1/catalog/datasets/gares-de-voyageurs/records'
const PAGE_SIZE = 100
const MAX_PAGES = 40
const CACHE_DURATION_MS = 24 * 60 * 60 * 1000

let cache: { loadedAt: number; stations: Map<string, Coordinates> } | null = null
let pendingLoad: Promise<Map<string, Coordinates>> | null = null

// "Mont-Dauphin - Guillestre" et "MONTDAUPHIN GUILLESTRE" donnent la même clé
export function normalizeStationName(name: string): string {
  return name
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toUpperCase()
    .replace(/[-'’.]/g, ' ')
    .replace(/\bSAINTE?\b/g, 'ST')
    .replace(/\s+/g, '')
}

async function loadReference(): Promise<Map<string, Coordinates>> {
  const stations = new Map<string, Coordinates>()

  for (let page = 0; page < MAX_PAGES; page++) {
    const url = `${REFERENCE_URL}?select=nom,position_geographique&limit=${PAGE_SIZE}&offset=${page * PAGE_SIZE}`
    const response = await fetch(url, {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(8000)
    })
    if (!response.ok) throw new Error(`Référentiel des gares indisponible (${response.status})`)

    const data = await response.json()
    const results = data.results || []

    for (const record of results) {
      const position = record.position_geographique
      if (record.nom && position) {
        stations.set(normalizeStationName(record.nom), { lat: position.lat, lng: position.lon })
      }
    }

    if (results.length < PAGE_SIZE) break
  }

  return stations
}

async function getReference(): Promise<Map<string, Coordinates>> {
  if (cache && Date.now() - cache.loadedAt < CACHE_DURATION_MS) return cache.stations

  // Une seule requête à la fois, même si plusieurs recherches arrivent ensemble
  if (!pendingLoad) {
    pendingLoad = loadReference()
      .then((stations) => {
        cache = { loadedAt: Date.now(), stations }
        return stations
      })
      .finally(() => {
        pendingLoad = null
      })
  }

  return pendingLoad
}

// Cherche les coordonnées de gares par leur nom TGVmax. Correspondance exacte après
// normalisation uniquement : mieux vaut une gare absente de la carte qu'un point mal placé.
export async function findReferenceCoordinates(stationNames: string[]): Promise<Record<string, Coordinates>> {
  const found: Record<string, Coordinates> = {}
  if (stationNames.length === 0) return found

  try {
    const reference = await getReference()

    for (const name of stationNames) {
      const candidates = [name, name.replace(/\s+(GARE|VILLE)$/i, '')]
      for (const candidate of candidates) {
        const coordinates = reference.get(normalizeStationName(candidate))
        if (coordinates) {
          found[name] = coordinates
          break
        }
      }
    }
  } catch (error) {
    console.error('Error loading station reference:', error)
  }

  return found
}
