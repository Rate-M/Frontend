<template>
  <div class="photo-picker">
    <label class="picker" :class="{ disabled }">
      <span class="picker-title">{{ label }}</span>
      <input ref="inputElement" class="picker-input" type="file" accept="image/jpeg,image/png" multiple
        :disabled="disabled" :aria-describedby="hintId" @change="select" />
      <span class="picker-control" aria-hidden="true">
        <span class="picker-button">
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8"
            stroke-linecap="round" stroke-linejoin="round">
            <rect x="3" y="5" width="18" height="14" rx="2" />
            <circle cx="9" cy="10" r="1.6" />
            <path d="m21 16-5-5-9 8" />
          </svg>
          {{ files.length ? 'Cambiar fotos' : 'Elegir fotos' }}
        </span>
        <span class="picker-status">{{ status }}</span>
      </span>
    </label>
    <small :id="hintId">Hasta {{ limit }} {{ limit === 1 ? 'foto' : 'fotos' }} JPG o PNG, de máximo 5 MB cada una.</small>
    <p v-if="error" role="alert">{{ error }}</p>
    <div v-if="previews.length" class="previews">
      <img v-for="(preview, index) in previews" :key="preview" :src="preview" :alt="'Vista previa de la foto ' + (index + 1)" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, useId, watch } from 'vue'

const props = defineProps<{ limit: number; label: string; disabled?: boolean }>()
const files = defineModel<File[]>({ required: true })
const previews = ref<string[]>([])
const error = ref('')
const inputElement = ref<HTMLInputElement | null>(null)
const hintId = `photo-picker-hint-${useId()}`
const status = computed(() => {
  const count = files.value.length
  if (!count) return 'Ninguna foto seleccionada'
  return count === 1 ? files.value[0]?.name ?? '1 foto seleccionada' : `${count} fotos seleccionadas`
})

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
.photo-picker, .picker { display: grid; gap: 6px; min-width: 0; }
.picker { position: relative; cursor: pointer; }
.picker.disabled { cursor: not-allowed; }
.picker-input { position: absolute; width: 1px; height: 1px; margin: -1px; padding: 0; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; border: 0; }
.picker-control { display: flex; align-items: center; gap: 10px; min-width: 0; padding: 6px; border: 1px dashed var(--rm-border); border-radius: 12px; background: var(--rm-surface-muted); transition: border-color .15s, background-color .15s; }
.picker-button { display: inline-flex; flex: none; align-items: center; gap: 6px; min-height: 36px; padding: 6px 12px; border: 1px solid var(--rm-border); border-radius: 10px; background: white; color: var(--rm-accent); font-weight: var(--rm-weight-strong); }
.picker-status { min-width: 0; overflow: hidden; color: var(--rm-text-muted); text-overflow: ellipsis; white-space: nowrap; }
.picker:not(.disabled):hover .picker-control { border-color: var(--rm-accent); background: var(--rm-btn-secondary); }
.picker-input:focus-visible + .picker-control { outline: 2px solid var(--rm-accent); outline-offset: 2px; }
.picker.disabled .picker-control { opacity: .5; }
small { color: var(--rm-text-secondary); }
[role="alert"] { color: var(--rm-accent-dark); }
.previews { display: flex; flex-wrap: wrap; gap: 8px; }
.previews img { width: 74px; height: 58px; border-radius: 8px; object-fit: cover; }
</style>
