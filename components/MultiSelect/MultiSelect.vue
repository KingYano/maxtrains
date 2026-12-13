<template>
  <div class="multi-select" v-click-outside="closeDropdown">
    <button
      type="button"
      class="select-trigger"
      :aria-expanded="isOpen"
      @click="toggleDropdown"
      @keydown.escape="closeDropdown"
    >
      <i class="ri-map-2-line" aria-hidden="true"></i>
      <span class="select-label">{{ triggerLabel }}</span>
      <i :class="['dropdown-icon', 'ri-arrow-down-s-line', { open: isOpen }]" aria-hidden="true"></i>
    </button>

    <transition name="dropdown">
      <div v-if="isOpen" class="dropdown-menu">
        <label
          v-for="(label, value) in options"
          :key="value"
          class="dropdown-item"
        >
          <input
            type="checkbox"
            class="checkbox"
            :checked="modelValue.includes(value)"
            @change="toggleItem(value)"
          />
          <span class="label">{{ label }}</span>
        </label>
      </div>
    </transition>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'

interface Props {
  modelValue: string[]
  options: Record<string, string>
  placeholder?: string
}

const props = withDefaults(defineProps<Props>(), {
  placeholder: 'Sélectionnez...'
})

const emit = defineEmits<{
  'update:modelValue': [value: string[]]
}>()

const isOpen = ref(false)

// Libellé du bouton : rien de sélectionné, une seule valeur, ou le nombre de valeurs
const triggerLabel = computed(() => {
  const count = props.modelValue.length
  if (count === 0) return props.placeholder
  if (count === 1) return props.options[props.modelValue[0]]
  return `${count} sélectionnées`
})

const toggleDropdown = () => {
  isOpen.value = !isOpen.value
}

const closeDropdown = () => {
  isOpen.value = false
}

const toggleItem = (value: string) => {
  const newValue = [...props.modelValue]
  const index = newValue.indexOf(value)

  if (index > -1) {
    newValue.splice(index, 1)
  } else {
    newValue.push(value)
  }

  emit('update:modelValue', newValue)
}

// Directive v-click-outside
const vClickOutside = {
  mounted(el: any, binding: any) {
    el.clickOutsideEvent = (event: Event) => {
      if (!(el === event.target || el.contains(event.target as Node))) {
        binding.value()
      }
    }
    document.addEventListener('click', el.clickOutsideEvent)
  },
  unmounted(el: any) {
    document.removeEventListener('click', el.clickOutsideEvent)
  }
}
</script>

<style lang="scss" scoped>
@use './MultiSelect.scss';
</style>
