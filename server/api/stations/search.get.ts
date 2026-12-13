export default defineEventHandler(async (event) => {
  const query = getQuery(event)
  const searchQuery = query.q
  
  // Validation des inputs
  if (!searchQuery || typeof searchQuery !== 'string') {
    return {
      stations: [],
      error: 'Paramètre de recherche manquant'
    }
  }
  
  if (searchQuery.length < 2 || searchQuery.length > 50) {
    return {
      stations: [],
      error: 'Recherche doit contenir entre 2 et 50 caractères'
    }
  }

  try {
    const stations = await getTGVMaxStations(searchQuery)
    
    return {
      stations: stations.slice(0, 12)
    }
  } catch (error) {
    console.error('Error fetching TGVMax stations:', error)
    
    return {
      stations: [],
      error: 'Failed to fetch stations'
    }
  }
})

// Liste complète des gares TGVmax (origines et destinations), gardée en mémoire 1 h.
// L'ancienne requête par « facettes » était plafonnée à 100 gares par liste : une partie des gares manquait.
const STATIONS_URL = 'https://ressources.data.sncf.com/api/explore/v2.1/catalog/datasets/tgvmax/records'
const STATIONS_CACHE_MS = 60 * 60 * 1000
let stationsCache: { loadedAt: number; names: string[] } | null = null

async function fetchStationNames(field: 'origine' | 'destination'): Promise<string[]> {
  const params = new URLSearchParams({
    select: field,
    group_by: field,
    where: 'od_happy_card="OUI"',
    limit: '1000'
  })
  const response = await fetch(`${STATIONS_URL}?${params}`, {
    headers: { Accept: 'application/json' },
    signal: AbortSignal.timeout(8000)
  })
  if (!response.ok) throw new Error(`TGVmax stations error (${response.status})`)

  const data = await response.json()
  return (data.results || []).map((record: any) => record[field]).filter(Boolean)
}

async function getAllStationNames(): Promise<string[]> {
  if (stationsCache && Date.now() - stationsCache.loadedAt < STATIONS_CACHE_MS) {
    return stationsCache.names
  }

  const [origins, destinations] = await Promise.all([
    fetchStationNames('origine'),
    fetchStationNames('destination')
  ])
  const names = Array.from(new Set([...origins, ...destinations])).sort()

  if (names.length > 0) {
    stationsCache = { loadedAt: Date.now(), names }
  }
  return names
}

async function getTGVMaxStations(searchQuery: string) {
  try {
    const allStations = await getAllStationNames()

    const queryLower = searchQuery.toLowerCase()
    const stationsList = allStations
    const stations = stationsList
      .filter((stationName: string) => 
        stationName.toLowerCase().includes(queryLower)
      )
      .map((stationName: string) => ({
        id: stationName.toLowerCase().replace(/\s+/g, '-').replace(/[()]/g, ''),
        name: stationName,
        fullName: `${stationName} - TGVmax`,
        city: stationName.includes('(intramuros)') ? stationName.replace(' (intramuros)', '') : stationName.split(' ')[0],
        code: stationName === 'PARIS (intramuros)' ? 'PARIS_ALL' : stationName,
        coordinates: getStationCoordinates(stationName)
      }))

    return stations
  } catch (error) {
    console.error('Error fetching TGVMax stations:', error)
    return []
  }
}

function getStationCoordinates(stationName: string) {
  const coords: { [key: string]: { lat: number; lng: number } } = {
    'PARIS (intramuros)': { lat: 48.856614, lng: 2.3522219 },
    'LYON (intramuros)': { lat: 45.760596, lng: 4.859409 },
    'BORDEAUX ST JEAN': { lat: 44.825932, lng: -0.569716 },
    'MARSEILLE ST CHARLES': { lat: 43.302666, lng: 5.380407 },
    'RENNES': { lat: 48.103754, lng: -1.672874 },
    'POITIERS': { lat: 46.580224, lng: 0.340375 },
    'TOULOUSE MATABIAU': { lat: 43.610682, lng: 1.453268 },
    'NANTES': { lat: 47.217271, lng: -1.542198 },
    'STRASBOURG': { lat: 48.584614, lng: 7.735259 },
    'AVIGNON TGV': { lat: 43.921684, lng: 4.786255 }
  }
  
  return coords[stationName] || { lat: 46.227638, lng: 2.213749 }
}

