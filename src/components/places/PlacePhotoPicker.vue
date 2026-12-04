<template>
  <div class="photo-picker">
    <label>
      {{ label }}
      <input ref="inputElement" type="file" accept="image/jpeg,image/png" multiple :disabled="disabled" @change="select" />
    </label>
    <small>Hasta {{ limit }} {{ limit === 1 ? 'foto' : 'fotos' }} JPG o PNG, de máximo 5 MB cada una.</small>
    <p v-if="error" role="alert">{{ error }}</p>
    <div v-if="previews.length" class="previews">
      <img v-for="(preview, index) in previews" :key="preview" :src="preview" :alt="'Vista previa de la foto ' + (index + 1)" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue'

const props = defineProps<{ limit: number; label: string; disabled?: boolean }>()
const files = defineModel<File[]>({ required: true })
const previews = ref<string[]>([])
const error = ref('')
const inputElement = ref<HTMLInputElement | null>(null)

watch(files, (selected, _, onCleanup) => {
  if (!selected.length && inputElement.value) inputElement.value.value = ''
  const urls = selected.map((file) => URL.createObjectURL(file))
  previews.value = urls
  onCleanup(() => urls.forEach((url) => URL.revokeObjectURL(url)))
}, { immediate: true })

function select(event: Event) {
  const input = event.target as HTMLInputElement
  const selected = Array.from(input.files ?? [])
  error.value = ''
  if (selected.length > props.limit || selected.some((file) =>
    !['image/jpeg', 'image/png'].includes(file.type) || file.size > 5 * 1024 * 1024)) {
    files.value = []
    input.value = ''
    error.value = 'Revisa la cantidad, el formato y el tamaño de las fotos.'
    return
  }
  files.value = selected
}
</script>

<style scoped>
.photo-picker, label { display: grid; gap: 6px; min-width: 0; }
input { width: 100%; min-width: 0; font: inherit; }
small { color: var(--rm-text-secondary); }
[role="alert"] { color: var(--rm-accent-dark); }
.previews { display: flex; flex-wrap: wrap; gap: 8px; }
.previews img { width: 74px; height: 58px; border-radius: 8px; object-fit: cover; }
</style>
