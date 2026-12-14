<template>
  <div class="page">
    <section class="hero">
      <div class="hero-text">
        <h1 class="page-title">
          Trouvez vos places <em>TGVmax</em> disponibles
        </h1>
        <p class="page-subtitle">
          Les trains à 0 € depuis votre gare, sur une liste et une carte. Disponibilités publiées par la SNCF chaque matin.
        </p>
      </div>

      <section class="ticket" aria-labelledby="search-title">
        <form novalidate @submit.prevent="handleSearch">
          <div class="ticket-main">
            <div class="ticket-head">
              <h2 id="search-title" class="search-title">
                Rechercher les trains TGVmax
              </h2>
              <ClientOnly>
                <SearchHistory @select-history="fillFromHistory" />
              </ClientOnly>
            </div>

            <div class="form-row">
              <div class="form-field form-field-wide">
                <label for="departure-station" class="form-label">Gare de départ *</label>
                <StationAutocomplete
                  v-model="searchParams.departureStation"
                  input-id="departure-station"
                  placeholder="Ex. : Paris, Lyon, Le Creusot"
                  :class="formErrors.departureStation ? 'error' : ''"
                  :aria-describedby="formErrors.departureStation ? 'departure-error' : undefined"
                  :required="true"
                  @station-selected="onDepartureSelected"
                  @blur="validateDepartureStation"
                />
                <ClientOnly>
                  <div v-if="formErrors.departureStation" id="departure-error" class="error-message" role="alert">
                    <i class="ri-error-warning-line" aria-hidden="true"></i>
                    {{ formErrors.departureStation }}
                  </div>
                </ClientOnly>
              </div>

              <div class="form-field">
                <label for="travel-date" class="form-label">Date *</label>
                <input
                  id="travel-date"
                  v-model="searchParams.date"
                  :class="['input-field', { 'error': formErrors.date }]"
                  type="date"
                  :min="today"
                  :aria-describedby="formErrors.date ? 'date-error' : undefined"
                  aria-required="true"
                  @blur="validateDate"
                />
                <ClientOnly>
                  <div v-if="formErrors.date" id="date-error" class="error-message" role="alert">
                    <i class="ri-error-warning-line" aria-hidden="true"></i>
                    {{ formErrors.date }}
                  </div>
                </ClientOnly>
              </div>

              <div class="form-field">
                <label for="arrival-station" class="form-label">Destination (optionnel)</label>
                <StationAutocomplete
                  v-model="searchParams.arrivalStation"
                  input-id="arrival-station"
                  placeholder="Toutes destinations"
                  aria-describedby="arrival-help"
                  @station-selected="onArrivalSelected"
                />
                <div id="arrival-help" class="sr-only">
                  Champ optionnel pour filtrer par destination
                </div>
              </div>
            </div>
          </div>

          <div class="ticket-stub">
            <button
              type="submit"
              class="btn-search"
              :disabled="!isFormValid || searching"
              :aria-describedby="!isFormValid ? 'form-validation-help' : undefined"
            >
              <i v-if="searching" class="ri-loader-5-line animate-spin" aria-hidden="true"></i>
              <i v-else class="ri-search-line" aria-hidden="true"></i>
              {{ searching ? 'Recherche en cours...' : 'Rechercher les trains' }}
            </button>
            <div v-if="!isFormValid" id="form-validation-help" class="sr-only">
              Veuillez remplir tous les champs obligatoires pour effectuer la recherche
            </div>
            <p class="search-info">
              <i class="ri-information-line" aria-hidden="true"></i>
              Il est possible que votre gare ne soit pas dans la liste. Vous pouvez quand même essayer de saisir le nom de votre gare pour effectuer une recherche.
            </p>
          </div>
        </form>
      </section>
    </section>

    <ClientOnly>
      <div class="results-wrap">
        <!-- Titre des résultats, régions et filtres thématiques, sur toute la largeur -->
        <FilterChips
          v-if="searchResults.length > 0 && !searching"
          :show-region-filter="true"
          :counts="typeCounts"
          @update:types="handleTypeFiltersChange"
          @update:regions="handleRegionFiltersChange"
        >
          <template #heading>
            <h2 id="results-heading" class="results-header">Trains TGVmax</h2>
            <p v-if="lastSuccessfulSearch" class="results-summary">
              {{ destinationsCount }} destinations, {{ totalTrainsCount }} trains disponibles depuis {{ formatStationName(lastSuccessfulSearch.departureStation) }}
            </p>
          </template>
        </FilterChips>

        <SkeletonLoader v-if="searching" type="search-results" class="card" />

        <section v-else-if="searchResults.length === 0 && hasSearched" class="card empty-state" role="status" aria-live="polite">
          <div class="empty-content">
            <i class="ri-train-line empty-icon" aria-hidden="true"></i>
            <h3>Aucun train trouvé</h3>
            <p>Essayez une autre date ou destination pour trouver des trains TGVmax disponibles.</p>
          </div>
        </section>

        <!-- Message si filtres actifs mais aucun résultat -->
        <section v-else-if="searchResults.length > 0 && displayedResults.length === 0 && hasActiveFilters" class="card empty-state" role="status" aria-live="polite">
          <div class="empty-content">
            <i class="ri-filter-line empty-icon" aria-hidden="true"></i>
            <h3>Aucun résultat avec ces filtres</h3>
            <p>Essayez de modifier ou supprimer certains filtres pour voir plus de résultats.</p>
          </div>
        </section>

        <!-- Liste des coupons à gauche, carte collante à droite -->
        <div v-if="displayedResults.length > 0 && !searching" class="results-container">
          <section class="results-list" role="region" aria-labelledby="results-heading">
            <article
              v-for="destination in sortedDestinations"
              :id="`destination-${destination.replace(/\s+/g, '-').toLowerCase()}`"
              :key="destination"
              :ref="setDestinationRef(destination)"
              :class="['dest', { open: isDestinationOpen(destination), 'highlight-destination': highlightedDestination === destination }]"
            >
              <!-- L'en-tête est un simple bloc cliquable : un <button> en grille ne s'étire pas de la même façon
                   dans tous les navigateurs. Le bouton du titre sert au clavier et aux lecteurs d'écran,
                   son clic remonte jusqu'à l'en-tête. -->
              <div class="dest-head" @click="handleDestinationHeaderClick(destination)">
                <h3 class="dest-name">
                  <button
                    type="button"
                    class="dest-toggle"
                    :aria-expanded="isDestinationOpen(destination)"
                  >
                    {{ formatStationName(destination) }}
                  </button>
                </h3>
                <i class="ri-arrow-down-s-line dest-chevron" aria-hidden="true"></i>
                <span class="dest-badges">
                  <span
                    v-if="getDestinationMetadata(destination)?.type"
                    :class="['badge', 'type-badge', getDestinationMetadata(destination)?.type]"
                  >
                    <i :class="getTypeIcon(getDestinationMetadata(destination)?.type)" aria-hidden="true"></i>
                    {{ getTypeLabel(getDestinationMetadata(destination)?.type) }}
                  </span>
                  <span v-if="getDestinationMetadata(destination)" class="badge region-badge">
                    {{ getRegionLabel(getDestinationMetadata(destination)?.region) }}
                  </span>
                </span>
                <span class="dest-meta">
                  <span class="dest-first">dès <b>{{ formatTime(groupedResults[destination][0].departureTime) }}</b></span>
                  <span class="dest-count">{{ groupedResults[destination].length }} {{ groupedResults[destination].length > 1 ? 'trains' : 'train' }}</span>
                </span>
              </div>

              <div v-if="isDestinationOpen(destination)" class="dest-body">
                <p v-if="!hasCoordinatesForDestination(destination)" class="missing-station-notice">
                  <i class="ri-map-pin-line" aria-hidden="true"></i>
                  Cette destination n'est pas renseignée dans les données de la SNCF et n'est pas visible sur la carte
                </p>

                <ul role="list" class="trains-list">
                  <li v-for="train in groupedResults[destination]" :key="train.trainId" :class="['train', train.status]">
                    <span class="train-schedule">
                      <b>{{ formatTime(train.departureTime) }}</b>
                      <i class="ri-arrow-right-line" aria-hidden="true"></i>
                      <b>{{ formatTime(train.arrivalTime, true, train.departureTime) }}</b>
                    </span>
                    <span class="train-duration">
                      <i class="ri-timer-line" aria-hidden="true"></i>
                      {{ train.duration }}
                    </span>
                    <span class="train-number">
                      <i class="ri-train-line" aria-hidden="true"></i>
                      {{ train.trainId }}
                    </span>
                    <span class="train-status">
                      <button
                        v-if="train.status === 'available'"
                        type="button"
                        class="booking-link"
                        @click.stop="showBookingModal(train)"
                      >
                        <i class="ri-external-link-line" aria-hidden="true"></i>
                        Réserver
                      </button>
                      <span v-else :class="['status-badge', train.status]">
                        {{ getStatusText(train.status) }}
                      </span>
                    </span>
                  </li>
                </ul>
              </div>
            </article>
          </section>

          <div ref="resultsMapRef" class="results-map">
            <!-- Lazy : Leaflet n'est importé que dans le navigateur (il plante s'il est chargé côté serveur) -->
            <LazyMapView
              ref="mapViewRef"
              :search-results="displayedResults"
              :grouped-results="groupedResults"
              @destination-selected="scrollToDestination"
            />
          </div>
        </div>
      </div>
    </ClientOnly>

    <Modal
      :visible="bookingModalVisible"
      title="Redirection vers SNCF Connect"
      message="Vous allez être redirigé vers SNCF Connect pour finaliser votre réservation."
      confirm-text="Continuer"
      cancel-text="Annuler"
      @confirm="proceedToBooking"
      @close="closeBookingModal"
    />
  </div>
</template>

<script setup lang="ts">
import { format } from 'date-fns'
import type { Station, TGVMaxAvailability, SearchParams } from '~/types/global'
import { staticCoordinates } from '~/utils/station-coordinates'
import { getStationMetadata, typeLabels, typeIcons, regionLabels } from '~/utils/station-categories'
import { formatStationName } from '~/utils/format-station'
import type { DestinationType, RegionType } from '~/utils/station-categories'

const searchStore = useSearchStore()

const SITE_URL = 'https://maxtrains.fr'
const PAGE_TITLE = 'MaxTrains : places TGVmax et MAX JEUNE disponibles'
const PAGE_DESCRIPTION = 'Trouvez les trains à 0 € disponibles depuis votre gare pour les abonnés MAX JEUNE et MAX SENIOR (TGVmax) : carte des destinations, filtres plage, montagne et région.'

useSeoMeta({
  title: PAGE_TITLE,
  description: PAGE_DESCRIPTION,
  ogTitle: PAGE_TITLE,
  ogDescription: PAGE_DESCRIPTION,
  ogUrl: `${SITE_URL}/`,
  twitterTitle: PAGE_TITLE,
  twitterDescription: PAGE_DESCRIPTION
})

// Données structurées : uniquement des faits vérifiables (pas de note ni d'avis)
const structuredData = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'WebSite',
      '@id': `${SITE_URL}/#website`,
      name: 'MaxTrains',
      url: `${SITE_URL}/`,
      inLanguage: 'fr-FR'
    },
    {
      '@type': 'WebApplication',
      '@id': `${SITE_URL}/#app`,
      name: 'MaxTrains',
      url: `${SITE_URL}/`,
      description: PAGE_DESCRIPTION,
      applicationCategory: 'TravelApplication',
      operatingSystem: 'Web',
      inLanguage: 'fr-FR',
      isAccessibleForFree: true,
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'EUR' },
      isPartOf: { '@id': `${SITE_URL}/#website` }
    }
  ]
}

useHead({
  link: [{ rel: 'canonical', href: `${SITE_URL}/` }],
  script: [{ type: 'application/ld+json', innerHTML: JSON.stringify(structuredData) }]
})

// La page est pré-générée à la compilation : la date du jour est recalculée dans le navigateur au chargement
const currentDate = () => format(new Date(), 'yyyy-MM-dd')
const today = ref(currentDate())

const searchParams = reactive({
  departureStation: '',
  arrivalStation: '',
  date: today.value
})

const selectedDepartureStation = ref<Station | null>(null)
const selectedArrivalStation = ref<Station | null>(null)
const mapViewRef = ref()
const resultsMapRef = ref()
const destinationRefs = ref<Record<string, HTMLElement>>({})
const highlightedDestination = ref<string | null>(null)
const bookingModalVisible = ref(false)
const pendingBookingTrain = ref<TGVMaxAvailability | null>(null)
const openDestinations = ref<Set<string>>(new Set())

const {
  isSearching: searching,
  currentResults: searchResults,
  filteredResults,
  hasActiveFilters
} = storeToRefs(searchStore)
const hasSearched = ref(false)
const lastSuccessfulSearch = ref<{ departureStation: string; date: string } | null>(null)

// Résultats affichés (filtrés ou non selon les filtres actifs)
const displayedResults = computed(() => {
  return hasActiveFilters.value ? filteredResults.value : searchResults.value
})

onMounted(() => {
  searchStore.loadFromStorage()

  // Remplace la date figée à la compilation par la date du jour du visiteur
  today.value = currentDate()
  if (!searchParams.date || searchParams.date < today.value) {
    searchParams.date = today.value
  }
})

const formErrors = reactive({
  departureStation: '',
  date: ''
})

const isFormValid = computed(() => {
  return searchParams.departureStation && 
         searchParams.date && 
         !formErrors.departureStation && 
         !formErrors.date
})

const validateDepartureStation = () => {
  if (!searchParams.departureStation || !searchParams.departureStation.trim()) {
    formErrors.departureStation = 'Gare de départ requise'
  } else {
    formErrors.departureStation = ''
  }
}

const validateDate = () => {
  if (!searchParams.date) {
    formErrors.date = 'Date requise'
  } else if (new Date(searchParams.date) < new Date(today.value)) {
    formErrors.date = 'La date ne peut pas être dans le passé'
  } else {
    formErrors.date = ''
  }
}

const groupedResults = computed(() => {
  if (displayedResults.value.length === 0) return {} as Record<string, TGVMaxAvailability[]>

  const grouped = displayedResults.value.reduce((acc: Record<string, TGVMaxAvailability[]>, train: TGVMaxAvailability) => {
    const destination = train.arrivalStation.name
    if (!acc[destination]) {
      acc[destination] = []
    }
    acc[destination].push(train)
    return acc
  }, {} as Record<string, TGVMaxAvailability[]>)
  
  Object.keys(grouped).forEach(destination => {
    grouped[destination].sort((a: TGVMaxAvailability, b: TGVMaxAvailability) => new Date(a.departureTime).getTime() - new Date(b.departureTime).getTime())
  })
  
  return grouped
})

const sortedDestinations = computed(() => Object.keys(groupedResults.value).sort())
const destinationsCount = computed(() => sortedDestinations.value.length)

// Nombre de destinations par type dans les résultats de la recherche (affiché sur les filtres)
const typeCounts = computed(() => {
  const counts: Partial<Record<DestinationType, number>> = {}
  const destinations = new Set(searchResults.value.map(train => train.arrivalStation.name))
  destinations.forEach(destination => {
    const type = getStationMetadata(destination)?.type
    if (type) counts[type] = (counts[type] || 0) + 1
  })
  return counts
})
const totalTrainsCount = computed(() => searchResults.value.length)


const onDepartureSelected = (station: Station) => {
  selectedDepartureStation.value = station
  searchParams.departureStation = station.name
  validateDepartureStation()
}

const onArrivalSelected = (station: Station) => {
  selectedArrivalStation.value = station
  searchParams.arrivalStation = station.name
}

const { showSuccess, showError } = useToast()

const handleSearch = async () => {
  if (!isFormValid.value) return

  searchStore.setSearching(true)
  searchStore.setResults([])
  hasSearched.value = true
  clearHighlight()

  const currentSearch = {
    departureStation: searchParams.departureStation,
    arrivalStation: searchParams.arrivalStation,
    date: searchParams.date
  }
  searchStore.addToHistory(currentSearch)
  searchStore.setLastSearch(currentSearch)
  searchStore.saveToStorage()

  try {
    const { data } = await $fetch<{ data: TGVMaxAvailability[] }>('/api/tgvmax/search', {
      method: 'POST',
      body: {
        departureStation: selectedDepartureStation.value?.code || searchParams.departureStation,
        arrivalStation: selectedArrivalStation.value?.code || searchParams.arrivalStation,
        date: searchParams.date
      }
    })

    searchStore.setResults(data)
    
    lastSuccessfulSearch.value = {
      departureStation: searchParams.departureStation,
      date: searchParams.date
    }
    
    if (data.length > 0) {
      showSuccess('Recherche terminée', `${data.length} trains trouvés depuis ${searchParams.departureStation}`)
    } else {
      showError('Aucun résultat', 'Aucun train TGVmax trouvé pour cette recherche. Essayez une autre date ou destination.')
    }
  } catch (error) {
    showError('Erreur de recherche', 'Impossible de récupérer les données. Veuillez réessayer dans quelques instants.')
  } finally {
    searchStore.setSearching(false)
  }
}

const formatTime = (time: string, isArrival = false, departureTime?: string) => {
  const timeFormatted = format(new Date(time), 'HH:mm')
  
  if (isArrival && departureTime) {
    const departure = new Date(departureTime)
    const arrival = new Date(time)
    
    if (arrival.getDate() !== departure.getDate()) {
      return `${timeFormatted} +1`
    }
  }
  
  return timeFormatted
}

const getStatusText = (status: TGVMaxAvailability['status']) => {
  const statusMap: Record<TGVMaxAvailability['status'], string> = {
    available: 'Disponible',
    limited: 'Places limitées',
    full: 'Complet'
  }
  return statusMap[status] || status
}



const fillFromHistory = (historyItem: SearchParams) => {
  searchParams.departureStation = historyItem.departureStation
  searchParams.arrivalStation = historyItem.arrivalStation || ''
  searchParams.date = historyItem.date
}

// Handlers pour les filtres thématiques
const handleTypeFiltersChange = (types: any[]) => {
  searchStore.setTypeFilters(types)
  clearHighlight()
}

const handleRegionFiltersChange = (regions: any[]) => {
  searchStore.setRegionFilters(regions)
  clearHighlight()
}

// Fonctions pour afficher les métadonnées des destinations
const getDestinationMetadata = (destination: string) => {
  return getStationMetadata(destination)
}

const getTypeLabel = (type: DestinationType | undefined) => {
  if (!type) return ''
  return typeLabels[type] || ''
}

const getTypeIcon = (type: DestinationType | undefined) => {
  if (!type) return ''
  return typeIcons[type] || ''
}

const getRegionLabel = (region: RegionType | undefined) => {
  if (!region) return ''
  return regionLabels[region as RegionType] || ''
}

const setDestinationRef = (destination: string) => (el: any) => {
  if (el) {
    destinationRefs.value[destination] = el
  }
}

const clearHighlight = () => {
  highlightedDestination.value = null
}

const scrollToDestination = async (destination: string) => {
  const element = destinationRefs.value[destination]

  if (element) {
    clearHighlight()

    // Ouvrir la destination si elle est fermée
    if (!isDestinationOpen(destination)) {
      toggleDestination(destination)
    }

    // Attendre le prochain tick pour que le DOM soit mis à jour
    await nextTick()

    // Petit délai supplémentaire pour la transition d'ouverture
    setTimeout(() => {
      element.scrollIntoView({
        behavior: 'smooth',
        block: 'nearest'
      })

      highlightedDestination.value = destination
    }, 50)
  }
}

const toggleDestination = (destination: string) => {
  if (openDestinations.value.has(destination)) {
    openDestinations.value.delete(destination)
  } else {
    openDestinations.value.add(destination)
  }
}

const isDestinationOpen = (destination: string) => {
  return openDestinations.value.has(destination)
}

const handleDestinationHeaderClick = (destination: string) => {
  // Vérifier si la destination est actuellement fermée (on va l'ouvrir)
  const isCurrentlyClosed = !isDestinationOpen(destination)

  // Toggle l'accordéon
  toggleDestination(destination)

  // Localiser sur la carte UNIQUEMENT lors de l'ouverture
  if (isCurrentlyClosed && hasCoordinatesForDestination(destination)) {
    locateDestinationOnMap(destination)
  }
}

const generateBookingUrl = (train: TGVMaxAvailability) => {
  const departureDate = new Date(searchParams.date)
  const year = departureDate.getFullYear()
  const month = String(departureDate.getMonth() + 1).padStart(2, '0')
  const day = String(departureDate.getDate()).padStart(2, '0')
  const formattedDate = `${year}-${month}-${day}`
  
  const baseUrl = 'https://www.sncf-connect.com/app/home/proposal'
  const params = new URLSearchParams({
    origin: train.departureStation.name,
    destination: train.arrivalStation.name,
    outwardDate: formattedDate,
    passengers: '1',
    directTravel: 'false',
    animals: 'false',
    bike: 'false'
  })
  
  return `${baseUrl}?${params.toString()}`
}


const locateDestinationOnMap = (destination: string) => {
  // Trouver le premier train de cette destination
  const trains = displayedResults.value.filter(
    result => result.arrivalStation.name === destination
  )

  if (trains.length > 0 && mapViewRef.value && mapViewRef.value.highlightTrain) {
    // Utiliser le premier train pour localiser la destination
    mapViewRef.value.highlightTrain(trains[0])

    // Scroller vers la carte uniquement quand elle n'est pas affichée à côté de la liste (mobile et tablette)
    const isStacked = window.matchMedia('(max-width: 1020px)').matches
    if (isStacked && resultsMapRef.value) {
      resultsMapRef.value.scrollIntoView({
        behavior: 'smooth',
        block: 'start'
      })
    }
  }
}

const hasCoordinatesForDestination = (destination: string) => {
  return staticCoordinates[destination] !== undefined
}

const showBookingModal = (train: TGVMaxAvailability) => {
  pendingBookingTrain.value = train
  bookingModalVisible.value = true
}

const closeBookingModal = () => {
  bookingModalVisible.value = false
  pendingBookingTrain.value = null
}

const proceedToBooking = () => {
  if (pendingBookingTrain.value) {
    const url = generateBookingUrl(pendingBookingTrain.value)
    window.open(url, '_blank', 'noopener,noreferrer')
  }
  closeBookingModal()
}

</script>

<style lang="scss" scoped>
  @use './index.scss';
</style>