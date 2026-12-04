<template>
  <main class="photos-editor">
    <h1>Editar fotos</h1>
    <p class="intro">Selecciona hasta seis fotos a la vez y elige cuál quieres mostrar primero.</p>

    <p v-if="error" class="error" role="alert">{{ error }}</p>
    <p v-if="loading" role="status">Cargando tus fotos…</p>
    <form v-else-if="original" @submit.prevent="save">
      <fieldset :disabled="saving">
        <legend class="sr-only">Fotos de perfil</legend>
        <PhotoUploader v-model="photos" managing :error="photos.length ? '' : 'Conserva al menos una foto.'" />
      </fieldset>
      <div class="actions">
        <RouterLink to="/perfil">Cancelar</RouterLink>
        <button type="submit" :disabled="saving || !photos.length || !dirty">
          {{ saving ? 'Guardando…' : 'Guardar fotos' }}
        </button>
      </div>
    </form>
    <button v-else class="retry" type="button" @click="load">Reintentar</button>
  </main>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import PhotoUploader from '../components/profile/PhotoUploader.vue'
import { loadMyProfile, saveProfilePhotos } from '../services/profiles'
import { useAuthStore } from '../stores/auth'
import type { ProfilePhoto } from '../types/profile'

const auth = useAuthStore()
const router = useRouter()
const original = ref<ProfilePhoto[] | null>(null)
const photos = ref<ProfilePhoto[]>([])
const loading = ref(true)
const saving = ref(false)
const error = ref('')
const dirty = computed(() => JSON.stringify(photos.value) !== JSON.stringify(original.value))

async function load() {
  if (!auth.token) return
  loading.value = true
  error.value = ''
  try {
    const profile = await loadMyProfile(auth.token)
    original.value = profile.photos
    photos.value = [...profile.photos]
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : 'No pudimos cargar tus fotos.'
  } finally {
    loading.value = false
  }
}

async function save() {
  if (!auth.token || !original.value || saving.value || !dirty.value || !photos.value.length) return
  saving.value = true
  error.value = ''
  try {
    await saveProfilePhotos(auth.token, original.value, photos.value)
    await router.replace('/perfil')
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : 'No pudimos guardar tus fotos.'
  } finally {
    saving.value = false
  }
}

onMounted(load)
</script>

<style scoped>
.photos-editor { max-width: 960px; margin-inline: auto; padding: 32px clamp(16px, 4vw, 40px); }

h1 { font: var(--rm-weight-strong) clamp(34px, 5vw, 50px)/1.1 var(--font-heading); }
.intro { margin: 10px 0 24px; font-size: 14px; color: var(--rm-text-secondary); }
.error { color: var(--rm-accent-dark); margin-bottom: 16px; }
fieldset { min-width: 0; border: 0; }
.sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
.actions { display: flex; flex-wrap: wrap; justify-content: flex-end; align-items: center; gap: 14px; margin-top: 24px; }
.actions button, .retry { border: 0; border-radius: 999px; background: var(--rm-text); color: white; padding: 13px 22px; font: var(--rm-weight-strong) 14px var(--font-body); cursor: pointer; }
button:disabled { opacity: .55; cursor: default; }
</style>
