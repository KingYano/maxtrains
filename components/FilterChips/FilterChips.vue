<template>
  <div class="filters">
    <div class="filters-top">
      <div class="filters-heading">
        <slot name="heading" />
      </div>

      <MultiSelect
        v-if="showRegionFilter"
        v-model="selectedRegions"
        :options="allRegions"
        placeholder="Toutes les régions"
        @update:modelValue="handleRegionChange"
      />
    </div>

    <div class="filter-bar" role="group" aria-label="Filtrer par type de destination">
      <span class="filter-label">
        <i class="ri-equalizer-line" aria-hidden="true"></i>
        Filtrer :
      </span>

      <div class="chips-container">
        <button
          v-for="(label, type) in typeFilters"
          :key="type"
          type="button"
          :class="['chip', { active: selectedTypes.includes(type), empty: !countFor(type) }]"
          :aria-pressed="selectedTypes.includes(type)"
          @click="toggleType(type)"
        >
          <i :class="typeIcons[type]" aria-hidden="true"></i>
          {{ label }}
          <span class="chip-count" :aria-label="`${countFor(type)} destinations`">{{ countFor(type) }}</span>
        </button>
      </div>

      <button v-if="hasActiveFilters" type="button" class="clear-btn" @click="clearFilters">
        <i class="ri-close-line" aria-hidden="true"></i>
        Effacer
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import type { DestinationType, RegionType } from '~/utils/station-categories'
import { typeLabels, typeIcons, regionLabels } from '~/utils/station-categories'

const props = defineProps<{
  showRegionFilter?: boolean
  // Nombre de destinations par type dans les résultats courants
  counts?: Partial<Record<DestinationType, number>>
}>()

const emit = defineEmits<{
  'update:types': [types: DestinationType[]]
  'update:regions': [regions: RegionType[]]
}>()

const selectedTypes = ref<DestinationType[]>([])
const selectedRegions = ref<RegionType[]>([])

// Filtres par type (seulement les plus pertinents)
const typeFilters = computed(() => ({
  plage: typeLabels.plage,
  montagne: typeLabels.montagne,
  parc_attraction: typeLabels.parc_attraction,
  etranger: typeLabels.etranger,
}))

const countFor = (type: DestinationType) => props.counts?.[type] ?? 0

// Toutes les régions (sans international et corse)
const allRegions = computed(() => {
  const all: Record<string, string> = { ...regionLabels }
  delete all.international
  delete all.corse
  return all
})

const hasActiveFilters = computed(() =>
  selectedTypes.value.length > 0 || selectedRegions.value.length > 0
)

function toggleType(type: DestinationType) {
  const index = selectedTypes.value.indexOf(type)
  if (index > -1) {
    selectedTypes.value.splice(index, 1)
  } else {
    selectedTypes.value.push(type)
  }
  emit('update:types', selectedTypes.value)
}

function handleRegionChange() {
  emit('update:regions', selectedRegions.value)
}

function clearFilters() {
  selectedTypes.value = []
  selectedRegions.value = []
  emit('update:types', [])
  emit('update:regions', [])
}
</script>

<style lang="scss" scoped>
@use './FilterChips.scss';
</style>
