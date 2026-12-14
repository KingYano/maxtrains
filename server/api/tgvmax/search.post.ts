import { format } from 'date-fns'
import type { TGVMaxAvailability } from '~/types/tgvmax'

// Les heures du jeu tgvmax sont en heure de Paris, mais le serveur de production (Vercel) tourne en UTC :
// lues telles quelles, elles s'affichaient avec 1 h de trop en hiver et 2 h en été.
// On calcule donc le décalage de Paris à cette date pour obtenir le bon instant.
function parisTimeToDate(date: string, time: string): Date {
  const asUtc = new Date(`${date}T${time}:00Z`)
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-US', {
      timeZone: 'Europe/Paris',
      hourCycle: 'h23',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    })
      .formatToParts(asUtc)
      .map((part) => [part.type, part.value])
  )
  const parisWallClockAsUtc = Date.UTC(+parts.year, +parts.month - 1, +parts.day, +parts.hour, +parts.minute)
  const parisOffsetMs = parisWallClockAsUtc - asUtc.getTime()
  return new Date(asUtc.getTime() - parisOffsetMs)
}

export default defineEventHandler(async (event) => {
  const body = await readBody(event)
  
  const { departureStation, arrivalStation, date } = body
  
  // Validation des inputs
  if (!departureStation || typeof departureStation !== 'string' || departureStation.length > 100) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Gare de départ invalide'
    })
  }
  
  if (!date || typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Date invalide'
    })
  }
  
  if (arrivalStation && (typeof arrivalStation !== 'string' || arrivalStation.length > 100)) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Gare d\'arrivée invalide'
    })
  }


  try {
    const departureStations = departureStation === 'PARIS_ALL' ? 
      ['PARIS (intramuros)'] : 
      [departureStation]

    let allResults: TGVMaxAvailability[] = []

    for (const station of departureStations) {
      const stationResults = await searchTGVMaxForStation(station, arrivalStation, date)
      allResults = allResults.concat(stationResults)
    }

    allResults.sort((a, b) => new Date(a.departureTime).getTime() - new Date(b.departureTime).getTime())
    const results = allResults
    
    
    return {
      data: results
    }
  } catch (error) {
    console.error('Error fetching TGVmax data:', error)
    
    throw createError({
      statusCode: 500,
      statusMessage: 'Service temporairement indisponible, réessayez dans quelques minutes'
    })
  }

async function searchTGVMaxForStation(departureStation: string, arrivalStation?: string, date?: string): Promise<TGVMaxAvailability[]> {
  try {
    let tgvMaxUrl = `https://ressources.data.sncf.com/api/records/1.0/search/?dataset=tgvmax&rows=1000&refine.od_happy_card=OUI`
    
    if (departureStation) {
      tgvMaxUrl += `&refine.origine=${encodeURIComponent(departureStation)}`
    }
    
    if (arrivalStation && arrivalStation !== 'PARIS_ALL') {
      tgvMaxUrl += `&refine.destination=${encodeURIComponent(arrivalStation)}`
    }
    
    if (date) {
      tgvMaxUrl += `&refine.date=${date}`
    }

    
    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), 5000) // 5s timeout
    
    const response = await fetch(tgvMaxUrl, {
      headers: {
        'Accept': 'application/json'
      },
      signal: controller.signal
    })
    
    clearTimeout(timeoutId)

    if (!response.ok) {
      console.error('TGVMax API error:', response.status, response.statusText)
      return []
    }

    const data = await response.json()
    
    if (!data.records || data.records.length === 0) {
      return []
    }

    return data.records
      .map((record: any) => {
        const fields = record.fields
        
        if (!fields.heure_depart || !fields.heure_arrivee) return null
        
        const departureDateTime = parisTimeToDate(fields.date, fields.heure_depart)
        const arrivalDateTime = parisTimeToDate(fields.date, fields.heure_arrivee)
        
        if (arrivalDateTime.getTime() <= departureDateTime.getTime()) {
          arrivalDateTime.setDate(arrivalDateTime.getDate() + 1)
        }
        
        const diffMs = arrivalDateTime.getTime() - departureDateTime.getTime()
        const hours = Math.floor(diffMs / (1000 * 60 * 60))
        const minutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60))
        const duration = `${hours}h${minutes.toString().padStart(2, '0')}`
        
        const status: 'available' | 'limited' | 'full' = 'available'

        return {
          trainId: fields.train_no || 'TGV',
          departureStation: {
            id: fields.origine?.toLowerCase().replace(/\s+/g, '-') || 'unknown',
            name: fields.origine || departureStation,
            code: fields.origine || departureStation,
            coordinates: { lat: 48.844945, lng: 2.373481 }
          },
          arrivalStation: {
            id: fields.destination?.toLowerCase().replace(/\s+/g, '-') || 'unknown',
            name: fields.destination || 'Destination inconnue',
            code: fields.destination || 'DEST',
            coordinates: { lat: 45.764043, lng: 4.835659 }
          },
          departureTime: departureDateTime.toISOString(),
          arrivalTime: arrivalDateTime.toISOString(),
          duration,
          status,
          availableSeats: 'Disponible',
          price: 0
        } as TGVMaxAvailability
      })
      .filter(Boolean)
  } catch (error) {
    console.error('Erreur lors de la recherche TGVMax pour', departureStation, ':', error)
    return []
  }
}
})