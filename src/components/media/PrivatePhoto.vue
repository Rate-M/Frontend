<template>
  <span class="private-photo">
    <button v-if="url" type="button" class="thumb" :aria-label="'Ver ' + alt.toLowerCase() + ' en grande'" @click="open">
      <img :src="url" :alt="alt" @load="emit('loaded')" />
    </button>
    <span v-else-if="failed" class="placeholder" role="img" :aria-label="alt + ' no disponible'">Foto no disponible</span>
    <span v-else class="placeholder loading" role="status">Cargando foto…</span>
    <dialog ref="viewer" class="viewer" :aria-label="alt" @click.self="viewer?.close()">
      <img v-if="url" :src="url" :alt="alt" />
      <button type="button" class="close" aria-label="Cerrar foto" @click="viewer?.close()">×</button>
    </dialog>
  </span>
</template>

<script setup lang="ts">
import { onBeforeUnmount, ref, watch } from 'vue'
import { useAuthStore } from '../../stores/auth'

// Descarga con el token una imagen que el backend no publica en /uploads.
const props = defineProps<{ path: string; alt: string }>()
const emit = defineEmits<{ loaded: [] }>()
const apiUrl = (import.meta.env.VITE_API_URL ?? 'http://localhost:3000/api').replace(/\/$/, '')
const auth = useAuthStore()
const url = ref('')
const failed = ref(false)
const viewer = ref<HTMLDialogElement | null>(null)

function release() {
  if (url.value) URL.revokeObjectURL(url.value)
  url.value = ''
}

watch(() => [props.path, auth.token] as const, async ([path, token], _, onCleanup) => {
  const controller = new AbortController()
  onCleanup(() => controller.abort())
  release()
  failed.value = false
  if (!token) return void (failed.value = true)
  try {
    const response = await fetch(apiUrl + path, { headers: { Authorization: 'Bearer ' + token }, signal: controller.signal })
    if (!response.ok) throw new Error('Foto no disponible')
    const blob = await response.blob()
    if (!controller.signal.aborted) url.value = URL.createObjectURL(blob)
  } catch {
    if (!controller.signal.aborted) failed.value = true
  }
}, { immediate: true })

function open() {
  viewer.value?.showModal()
}

onBeforeUnmount(release)
</script>

<style scoped>
.private-photo { display: block; max-width: 100%; }
.thumb { display: block; padding: 0; border: 0; border-radius: 12px; overflow: hidden; background: transparent; cursor: zoom-in; }
.thumb img { display: block; width: auto; max-width: min(260px, 100%); max-height: 320px; object-fit: cover; }
.thumb:focus-visible { outline: 2px solid var(--rm-accent); outline-offset: 2px; }
.placeholder { display: grid; place-items: center; width: 200px; max-width: 100%; height: 150px; border-radius: 12px; background: var(--rm-surface-muted); color: var(--rm-text-muted); font-size: 13px; }
.viewer { margin: auto; max-width: min(92vw, 900px); max-height: 92dvh; padding: 0; border: 0; border-radius: 14px; background: #000; overflow: visible; }
.viewer::backdrop { background: rgba(0, 0, 0, .8); }
.viewer img { display: block; max-width: min(92vw, 900px); max-height: 92dvh; object-fit: contain; border-radius: 14px; }
.close { position: absolute; top: 8px; right: 8px; width: 44px; height: 44px; border: 0; border-radius: 50%; background: rgba(0, 0, 0, .55); color: white; font-size: 24px; cursor: pointer; }
</style>
