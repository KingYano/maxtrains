import { staticCoordinates } from '~/utils/station-coordinates'

export default defineEventHandler(async (event) => {
  const body = await readBody(event)
  const stationNames = body.stations
  
  // Validation des inputs
  if (!stationNames || !Array.isArray(stationNames)) {
    return { coordinates: {} }
  }
  
  
  // Vérifier que chaque station est une string
  for (const station of stationNames) {
    if (typeof station !== 'string' || station.length > 100) {
      throw createError({
        statusCode: 400,
        statusMessage: 'Nom de gare invalide'
      })
    }
  }
  
  try {
    const coordinates: Record<string, { lat: number; lng: number }> = {}
    
    const unknownStations: string[] = []

    for (const stationName of stationNames) {
      if (staticCoordinates[stationName]) {
        coordinates[stationName] = staticCoordinates[stationName]
      } else {
        unknownStations.push(stationName)
      }
    }

    // Gares absentes du fichier statique : recherche dans le référentiel SNCF
    if (unknownStations.length > 0) {
      const referenceCoordinates = await findReferenceCoordinates(unknownStations)
      Object.assign(coordinates, referenceCoordinates)

      const stillMissing = unknownStations.filter(name => !referenceCoordinates[name])
      if (stillMissing.length > 0) {
        console.warn('Stations without coordinates:', stillMissing.join(', '))
      }
    }
    
    
    return { coordinates }
  } catch (error) {
    console.error('Error fetching station coordinates:', error)
    return { coordinates: {} }
  }
})