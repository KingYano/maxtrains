<template>
  <section class="map-container">
    <h2 class="map-title">Carte des destinations</h2>
    <div id="map" class="map"></div>
    <ul class="map-legend" aria-label="Légende de la carte">
      <li><span class="legend-dot" :style="{ background: CITY_COLOR }"></span>Ville</li>
      <li v-for="(label, type) in typeLabels" :key="type">
        <span class="legend-dot" :style="{ background: typeColors[type] }"></span>{{ label }}
      </li>
    </ul>
  </section>
</template>

<script setup lang="ts">
  import L from 'leaflet'
  import type { TGVMaxAvailability } from '~/types/tgvmax'
  import type { MapViewProps, MapViewEmits } from '~/types/mapview'
  import { staticCoordinates } from '~/utils/station-coordinates'
  import { getStationMetadata, typeLabels, typeColors } from '~/utils/station-categories'
  import type { DestinationType } from '~/utils/station-categories'
  import { formatStationName } from '~/utils/format-station'

  const props = defineProps<MapViewProps>()

  const emit = defineEmits<MapViewEmits>()

  const { isDark } = useDarkMode()

  let map: L.Map | null = null
  const markers: L.Layer[] = []
  const routeLines: L.Polyline[] = []
  const selectedTrain = ref<TGVMaxAvailability | null>(null)
  const isLoadingCoordinates = ref(false)

  // Couleurs de la carte : vert de la marque pour les villes et les trajets, une couleur par type pour le reste
  const CITY_COLOR = '#059669'
  const ROUTE_COLOR = '#059669'
  const DEPARTURE_COLOR = '#0e1a14'

  // Fond de carte OpenStreetMap, style humanitaire : palette douce, sans clé d'API.
  // En mode sombre, les tuiles sont assombries en CSS (voir assets/css/main.css).
  const TILE_URL = 'https://{s}.tile.openstreetmap.fr/hot/{z}/{x}/{y}.png'

  const getMarkerColor = (destinationName: string): string => {
    const metadata = getStationMetadata(destinationName)
    if (!metadata?.type) return CITY_COLOR
    return typeColors[metadata.type as DestinationType] || CITY_COLOR
  }

  // Le trajet sélectionné prend le vert d'accent du thème courant (plus clair en mode sombre)
  const activeColor = () =>
    getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#047857'

  // Les points des gares vivent dans un calque au-dessus des tracés (overlayPane, z-index 400) :
  // sinon les tracés, ajoutés ou redessinés après, passent par-dessus et captent les clics
  const STATIONS_PANE = 'stations'

  const routeStyle = (isSelected: boolean) => ({
    interactive: false,
    color: isSelected ? activeColor() : ROUTE_COLOR,
    weight: isSelected ? 4 : 1.5,
    opacity: isSelected ? 1 : 0.3
  })


  const getAllCoordinates = async (stationNames: string[]) => {
    try {
      isLoadingCoordinates.value = true
      const response = await $fetch('/api/stations/coordinates', {
        method: 'POST',
        body: { stations: stationNames }
      })

      return response.coordinates
    } catch (error) {
      return {}
    } finally {
      isLoadingCoordinates.value = false
    }
  }


  const initMap = () => {
    if (import.meta.client && !map) {
      setTimeout(() => {
        const mapElement = document.getElementById('map')
        if (mapElement) {
          map = L.map('map', {
            zoomAnimation: false,
            fadeAnimation: false,
            markerZoomAnimation: false
          }).setView([46.603354, 1.888334], 6)

          const stationsPane = map.createPane(STATIONS_PANE)
          stationsPane.style.zIndex = '450'


          L.tileLayer(TILE_URL, {
            subdomains: 'abc',
            maxZoom: 19,
            attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>, style <a href="https://www.hotosm.org/">HOT</a>, hébergé par <a href="https://openstreetmap.fr/">OSM France</a>'
          }).addTo(map)
        }
      }, 100)
    }
  }

  const addMarkers = async () => {
    if (!map) {
      return
    }

    markers.forEach(marker => map?.removeLayer(marker))
    markers.length = 0
    routeLines.forEach(line => map?.removeLayer(line))
    routeLines.length = 0

    const bounds = L.latLngBounds([])
    const departureStation = props.searchResults[0]?.departureStation?.name
    const destinations = Object.keys(props.groupedResults)
    
    const allStations = [departureStation, ...destinations].filter(Boolean)
    const coordinatesMap = await getAllCoordinates(allStations)

    Object.assign(staticCoordinates, coordinatesMap)

    const departureCoords = coordinatesMap[departureStation]

    if (departureCoords) {
      const departureMarker = L.circleMarker([departureCoords.lat, departureCoords.lng], {
        pane: STATIONS_PANE,
        radius: 9,
        fillColor: DEPARTURE_COLOR,
        color: 'white',
        weight: 3,
        opacity: 1,
        fillOpacity: 1
      }).addTo(map)
      
      departureMarker.bindPopup(
        `<div class="map-popup"><span class="popup-type">Gare de départ</span><strong>${formatStationName(departureStation)}</strong></div>`,
        { closeButton: false, className: 'custom-popup' }
      )
      
      markers.push(departureMarker)
      bounds.extend([departureCoords.lat, departureCoords.lng])
    }

    for (const [destination] of Object.entries(props.groupedResults)) {
      const coords = coordinatesMap[destination]

      if (coords) {
        const markerColor = getMarkerColor(destination)
        const metadata = getStationMetadata(destination)

        const marker = L.circleMarker([coords.lat, coords.lng], {
          pane: STATIONS_PANE,
          radius: 7,
          fillColor: markerColor,
          color: 'white',
          weight: 2,
          opacity: 1,
          fillOpacity: 1
        }).addTo(map)

        const trainsCount = props.groupedResults[destination].length
        const typeLabel = metadata?.type ? typeLabels[metadata.type as DestinationType] : ''
        const popupContent = `<div class="map-popup">
          ${typeLabel ? `<span class="popup-type">${typeLabel}</span>` : ''}
          <strong>${formatStationName(destination)}</strong>
          <em>${trainsCount} train${trainsCount > 1 ? 's' : ''} disponible${trainsCount > 1 ? 's' : ''}</em>
        </div>`
        marker.bindPopup(
          popupContent,
          { closeButton: false, className: 'custom-popup' }
        )

        marker.on('click', () => {
          emit('destinationSelected', destination)
        })

        if (departureCoords && coords) {
          const isSelectedRoute = selectedTrain.value &&
            selectedTrain.value.arrivalStation.name === destination

          const line = L.polyline([
            [departureCoords.lat, departureCoords.lng],
            [coords.lat, coords.lng]
          ], routeStyle(!!isSelectedRoute)).addTo(map)

          routeLines.push(line)
        }

        markers.push(marker)
        bounds.extend([coords.lat, coords.lng])
      }
    }


    // La carte vit dans une colonne collante : on recalcule sa taille avant de cadrer
    map.invalidateSize()
    if (bounds.isValid()) {
      map.fitBounds(bounds, { padding: [20, 20] })
    }
    
  }

  onMounted(() => {
    nextTick(() => {
      initMap()
      setTimeout(async () => {
        if (map) {
          await addMarkers()
        }
      }, 200)
    })
  })

  watch(() => props.groupedResults, () => {
    if (map) {
      setTimeout(async () => {
        await addMarkers()
      }, 50)
    }
  }, { deep: true })

  const highlightTrain = (train: TGVMaxAvailability) => {
    selectedTrain.value = train
    if (map) {
      redrawRoutesWithSelection()

      const destination = train.arrivalStation.name
      emit('destinationSelected', destination)
    }
  }

  const redrawRoutesWithSelection = () => {
    if (!map) return

    routeLines.forEach(line => map?.removeLayer(line))
    routeLines.length = 0

    const departureStation = props.searchResults[0]?.departureStation?.name
    const departureCoords = staticCoordinates[departureStation]

    if (!departureCoords) return

    for (const [destination] of Object.entries(props.groupedResults)) {
      const coords = staticCoordinates[destination]
      if (coords && departureCoords) {
        const isSelectedRoute = selectedTrain.value &&
          selectedTrain.value.arrivalStation.name === destination

        const line = L.polyline([
          [departureCoords.lat, departureCoords.lng],
          [coords.lat, coords.lng]
        ], routeStyle(!!isSelectedRoute)).addTo(map!)

        routeLines.push(line)
      }
    }
  }


  // Au changement de thème : trajets redessinés avec le bon vert
  watch(isDark, () => nextTick(redrawRoutesWithSelection))

  defineExpose({
    highlightTrain,
    isLoadingCoordinates: readonly(isLoadingCoordinates),
    staticCoordinates
  })

  onUnmounted(() => {
    if (map) {
      map.remove()
      map = null
    }
  })
</script>

<style lang="scss" scoped>
  @use './MapView.scss';
</style>