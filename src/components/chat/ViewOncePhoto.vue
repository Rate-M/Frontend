<template>
  <span class="view-once" :class="state">
    <button v-if="state === 'ready'" type="button" class="chip action" :disabled="loading" @click="open">
      <span class="badge" aria-hidden="true">1</span>
      {{ loading ? 'Abriendo…' : 'Ver foto · una vez' }}
    </button>
    <span v-else class="chip" role="status">
      <span class="badge" aria-hidden="true">1</span>
      {{ label }}
    </span>
    <span v-if="error" class="error" role="alert">{{ error }}</span>
    <dialog ref="viewer" class="viewer" aria-label="Foto de una vez" @close="discard" @click.self="viewer?.close()"
      @contextmenu.prevent>
      <img v-if="url" :src="url" alt="Foto de una vez" draggable="false" />
      <p class="notice">Al cerrar, ya no podrás volver a abrir esta foto.</p>
      <button type="button" class="close" aria-label="Cerrar foto" @click="viewer?.close()">×</button>
    </dialog>
  </span>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref } from 'vue'
import { useAuthStore } from '../../stores/auth'

// Burbuja de una foto de una vez: nunca se precarga; se descarga al abrirla y se descarta al cerrar.
const props = defineProps<{ path: string; mine: boolean; opened: boolean; expired: boolean }>()
const emit = defineEmits<{ opened: [] }>()
const apiUrl = (import.meta.env.VITE_API_URL ?? 'http://localhost:3000/api').replace(/\/$/, '')
const auth = useAuthStore()
const viewer = ref<HTMLDialogElement | null>(null)
const url = ref('')
const loading = ref(false)
const error = ref('')
const consumed = ref(false)

const state = computed(() => {
  if (props.mine) return 'mine'
  if (props.opened || consumed.value) return 'opened'
  if (props.expired) return 'expired'
  return 'ready'
})
const label = computed(() => {
  if (props.mine) return 'Foto de una vez · ' + (props.opened ? 'Abierta' : props.expired ? 'Caducó sin abrirse' : 'Enviada')
  return state.value === 'expired' ? 'Foto de una vez · Caducó' : 'Foto abierta'
})

async function open() {
  const token = auth.token
  if (!token || loading.value) return
  loading.value = true
  error.value = ''
  try {
    const response = await fetch(apiUrl + props.path, { headers: { Authorization: 'Bearer ' + token } })
    if (response.status === 410) {
      consumed.value = true
      emit('opened')
      return
    }
    if (!response.ok) {
      const data = await response.json().catch(() => null)
      throw new Error(data?.message ?? 'No pudimos abrir la foto.')
    }
    url.value = URL.createObjectURL(await response.blob())
    consumed.value = true
    emit('opened')
    await nextTick()
    viewer.value?.showModal()
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : 'No pudimos abrir la foto.'
  } finally {
    loading.value = false
  }
}

function discard() {
  if (url.value) URL.revokeObjectURL(url.value)
  url.value = ''
}

onBeforeUnmount(discard)
</script>

<style scoped>
.view-once { display: grid; gap: 4px; justify-items: start; }
.chip { display: inline-flex; align-items: center; gap: 8px; min-height: 40px; padding: 6px 12px; border: 1px solid var(--rm-border); border-radius: 999px; background: var(--rm-bg); color: var(--rm-text-secondary); font: inherit; font-size: 14px; }
.action { color: var(--rm-accent); font-weight: var(--rm-weight-strong); cursor: pointer; }
.action:hover:not(:disabled) { border-color: var(--rm-accent); background: var(--rm-btn-secondary); }
.action:focus-visible { outline: 2px solid var(--rm-accent); outline-offset: 2px; }
.badge { display: grid; place-items: center; width: 20px; height: 20px; border: 1.6px dashed currentColor; border-radius: 50%; font-size: 11px; font-weight: 600; }
.opened .chip, .expired .chip { opacity: .75; }
.error { color: var(--rm-accent-dark); font-size: 13px; }
.viewer { margin: auto; max-width: min(92vw, 900px); max-height: 92dvh; padding: 0; border: 0; border-radius: 14px; background: #000; overflow: visible; }
.viewer::backdrop { background: rgba(0, 0, 0, .9); }
.viewer img { display: block; max-width: min(92vw, 900px); max-height: 84dvh; object-fit: contain; border-radius: 14px 14px 0 0; user-select: none; -webkit-user-select: none; -webkit-touch-callout: none; pointer-events: none; }
.notice { margin: 0; padding: 8px 12px; color: #fff; font-size: 13px; text-align: center; }
.close { position: absolute; top: 8px; right: 8px; width: 44px; height: 44px; border: 0; border-radius: 50%; background: rgba(0, 0, 0, .55); color: white; font-size: 24px; cursor: pointer; }
</style>
