<template>
  <div v-if="searchStore.hasHistory" ref="rootRef" class="search-history">
    <button
      type="button"
      class="history-toggle"
      :aria-expanded="isOpen"
      aria-controls="history-panel"
      @click="isOpen = !isOpen"
    >
      <i class="ri-history-line" aria-hidden="true"></i>
      Récentes
      <span class="history-count">{{ searchStore.searchHistory.length }}</span>
    </button>

    <div v-if="isOpen" id="history-panel" class="history-panel">
      <div class="history-header">
        <h3 class="history-title">Recherches récentes</h3>
        <button type="button" class="btn-clear-header" @click="clearHistory">
          Effacer l'historique
        </button>
      </div>

      <div class="history-list">
        <div
          v-for="(search, index) in searchStore.searchHistory"
          :key="index"
          class="history-item"
        >
          <button type="button" class="history-main" @click="selectSearch(search)">
            <strong>{{ search.departureStation }}</strong>
            <i class="ri-arrow-right-line" aria-hidden="true"></i>
            <span class="history-arrival">{{ search.arrivalStation || 'Toutes destinations' }}</span>
            <span class="history-date">{{ formatDate(search.date) }}</span>
          </button>

          <button
            type="button"
            class="history-remove"
            :aria-label="`Supprimer la recherche ${search.departureStation}`"
            @click="removeFromHistory(index)"
          >
            <i class="ri-close-line" aria-hidden="true"></i>
          </button>
        </div>
      </div>
    </div>
  </div>

  <Modal
    :visible="showRemoveModal"
    title="Supprimer de l'historique"
    message="Êtes-vous sûr de vouloir supprimer cette recherche de l'historique ?"
    confirm-text="Supprimer"
    cancel-text="Annuler"
    @close="showRemoveModal = false"
    @confirm="confirmRemove"
  />

  <Modal
    :visible="showClearModal"
    title="Vider l'historique"
    message="Êtes-vous sûr de vouloir supprimer tout l'historique ? Cette action est irréversible."
    confirm-text="Tout supprimer"
    cancel-text="Annuler"
    @close="showClearModal = false"
    @confirm="confirmClear"
  />
</template>

<script setup lang="ts">
  import { format } from 'date-fns'
  import { fr } from 'date-fns/locale'
  import type { SearchParams } from '~/types/tgvmax'
  import type { SearchHistoryEmits } from '~/types/autocomplete'

  const searchStore = useSearchStore()

  const emit = defineEmits<SearchHistoryEmits>()

  const rootRef = ref<HTMLElement | null>(null)
  const isOpen = ref(false)

  const formatDate = (dateString: string) => {
    try {
      return format(new Date(dateString), 'd MMM', { locale: fr })
    } catch {
      return dateString
    }
  }

  const selectSearch = (search: SearchParams) => {
    emit('selectHistory', search)
    isOpen.value = false
  }

  // Ferme le menu au clic en dehors (les modales de confirmation ne comptent pas) et avec Échap
  const handleDocumentClick = (event: MouseEvent) => {
    const target = event.target as Element | null
    if (!isOpen.value || !target) return
    if (rootRef.value?.contains(target) || target.closest?.('.modal-overlay')) return
    isOpen.value = false
  }

  const handleKeydown = (event: KeyboardEvent) => {
    if (event.key === 'Escape') isOpen.value = false
  }

  onMounted(() => {
    document.addEventListener('click', handleDocumentClick)
    document.addEventListener('keydown', handleKeydown)
  })

  onBeforeUnmount(() => {
    document.removeEventListener('click', handleDocumentClick)
    document.removeEventListener('keydown', handleKeydown)
  })

  const showRemoveModal = ref(false)
  const showClearModal = ref(false)
  const itemToRemove = ref<number | null>(null)

  const removeFromHistory = (index: number) => {
    itemToRemove.value = index
    showRemoveModal.value = true
  }

  const confirmRemove = () => {
    if (itemToRemove.value !== null) {
      searchStore.removeFromHistory(itemToRemove.value)
      searchStore.saveToStorage()
    }
    showRemoveModal.value = false
    itemToRemove.value = null
  }

  const clearHistory = () => {
    showClearModal.value = true
  }

  const confirmClear = () => {
    searchStore.clearHistory()
    searchStore.saveToStorage()
    showClearModal.value = false
    isOpen.value = false
  }
</script>

<style lang="scss" scoped>
  @use './SearchHistory.scss';
</style>
