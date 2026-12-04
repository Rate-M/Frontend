<template>
  <div class="discover-page" :class="{ 'discover-page--location': needsLocation }">
    <div class="discover-shell">
      <header class="topbar">
        <h1 class="desktop-title">Descubrir</h1>
        <div class="top-actions">
          <NotificationBell class="top-bell" />
          <button type="button" class="icon-btn" aria-label="Filtros" title="Filtros" :disabled="saving || !!leaving" @click="openFilters">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
              <path d="M4 7h16M4 12h16M4 17h16" /><circle cx="9" cy="7" r="2" fill="var(--rm-bg)" /><circle cx="15" cy="12" r="2" fill="var(--rm-bg)" /><circle cx="10" cy="17" r="2" fill="var(--rm-bg)" />
            </svg>
          </button>
          
          <router-link to="/lugares" class="icon-btn" aria-label="Lugares para citas">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0113 0c0 5.4-6.5 11-6.5 11z" />
              <circle cx="12" cy="10" r="2.4" />
            </svg>
          </router-link>
                    <router-link to="/chats" class="icon-btn" aria-label="Mensajes">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M5 5h14a2 2 0 012 2v8a2 2 0 01-2 2h-7l-4.500 3.500V17H5a2 2 0 01-2-2V7a2 2 0 012-2z" />
            </svg>
          </router-link>
          <router-link to="/perfil" class="icon-btn" aria-label="Mi perfil">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <circle cx="12" cy="8.5" r="3.5" />
              <path d="M5 20c.8-3.6 3.6-5.5 7-5.5s6.2 1.9 7 5.5" />
            </svg>
          </router-link>
        </div>
      </header>

      <section v-if="needsLocation" class="empty location-card" aria-labelledby="location-title">
        <div class="empty-icon location-icon" aria-hidden="true">
          <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
            <path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z" />
            <circle cx="12" cy="10" r="2.5" />
          </svg>
        </div>
        <h1 id="location-title">Descubre gente cerca de ti</h1>
        <p class="location-description">Comparte tu ubicación aproximada para ver perfiles cercanos.</p>
        <p v-if="error" class="location-error" role="alert">{{ error }}</p>
        <button type="button" class="btn-primary" :disabled="changingLocation" @click="shareLocation()">
          {{ changingLocation ? 'Guardando ubicación…' : 'Autorizar y compartir ubicación' }}
        </button>
        <button v-if="localLocation" type="button" class="location-test" :disabled="changingLocation" @click="shareLocation(localLocation)">
          Usar Torreón como ubicación de prueba
        </button>
        <p class="location-note">Puedes retirar el permiso en Ajustes.</p>
      </section>
      <p v-if="error && !needsLocation" role="alert">{{ error }}</p>
      <p v-if="loading" role="status">Buscando perfiles…</p>

      <template v-else-if="current">
        <p class="counter">Perfil {{ currentIndex + 1 }} de {{ profiles.length }}</p>

        <div class="stage" :class="{ 'leave-like': leaving === 'like', 'leave-pass': leaving === 'pass' }">
          <ProfileCard :key="current.id" :profile="current" :stamp="leaving" :reportable="!useMocks" @blocked="removeBlockedProfile" />
        </div>

        <div class="actions">
          <div class="action">
            <button type="button" class="round-btn pass-btn" :disabled="!!leaving || saving || changingLocation" aria-label="Pasar" @click="act('pass')">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
            <span>Pasar</span>
          </div>

          <div class="action">
            <button type="button" class="round-btn like-btn" :disabled="!!leaving || saving || changingLocation" aria-label="Me gusta" @click="act('like')">
              <svg width="32" height="32" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M12 21s-7.5-4.6-9.4-9.3C1.2 8.2 3.1 5 6.3 5c2 0 3.5 1.1 4.2 2.4h3C14.2 6.1 15.7 5 17.7 5c3.2 0 5.1 3.2 3.7 6.7C19.5 16.4 12 21 12 21z" />
              </svg>
            </button>
            <span>Me gusta</span>
          </div>
        </div>

        <p class="hint">Tip: usa las flechas ← y → del teclado</p>
      </template>

      <section v-else-if="!needsLocation" class="empty discovery-empty">
        <div class="empty-icon">
          <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M12 3.5l2.5 5.1 5.6.8-4 3.9.9 5.6-5-2.6-5 2.6.9-5.6-4-3.9 5.6-.8L12 3.5z" />
          </svg>
        </div>
        <h1>{{ error ? 'No se pudieron cargar los perfiles' : 'Por hoy es todo' }}</h1>
        <p v-if="!error">Ya viste todos los perfiles cerca de ti. Vuelve más tarde para conocer a más personas.</p>
        <button type="button" class="btn-primary" @click="restart">{{ useMocks ? 'Volver a empezar' : 'Actualizar perfiles' }}</button>
        <router-link to="/ajustes" class="btn-secondary">Abrir ajustes</router-link>
      </section>
    </div>

    <dialog ref="filtersDialog" class="filters-dialog" aria-labelledby="discover-filters" @cancel="preventFilterCancel">
      <form @submit.prevent="applyFilters">
        <h2 id="discover-filters">Filtros</h2>
        <p v-if="filterError" role="alert">{{ filterError }}</p>
        <p v-if="filterBusy && !preferences" role="status">Cargando preferencias…</p>
        <fieldset v-if="preferences" :disabled="filterBusy">
          <label>Edad mínima <input v-model.number="preferences.ageMin" type="number" min="18" max="99" required /></label>
          <label>Edad máxima <input v-model.number="preferences.ageMax" type="number" min="18" max="99" required /></label>
          <label>Distancia máxima (km) <input v-model.number="preferences.maxDistanceKm" type="number" min="1" max="150" required /></label>
        </fieldset>
        <div class="filter-actions">
          <button type="button" class="btn-secondary" :disabled="filterBusy" @click="filtersDialog?.close()">Cerrar</button>
          <button v-if="preferences" type="submit" class="btn-primary" :disabled="filterBusy">Aplicar filtros</button>
        </div>
      </form>
    </dialog>
    <MatchModal v-if="matched" :profile="matched" @close="matched = null" />
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import ProfileCard from '../components/discover/ProfileCard.vue'
import MatchModal from '../components/discover/MatchModal.vue'
import NotificationBell from '../components/notifications/NotificationBell.vue'
import { loadMyProfile, saveProfilePreferences } from '../services/profiles'
import { useAuthStore } from '../stores/auth'
import { DiscoveryError, loadDiscovery, saveSwipe, shareDiscoveryLocation } from '../services/discovery'
import { useNotificationsStore } from '../stores/notifications'
import { mockProfiles } from '../types/discover'
import type { DiscoverProfile } from '../types/discover'

const notifications = useNotificationsStore()
const auth = useAuthStore()
const useMocks = import.meta.env.VITE_USE_MOCKS === 'true'
const localHosts = ['127.0.0.1', 'localhost', '[::1]']
const localLocation = import.meta.env.DEV &&
  localHosts.includes(window.location.hostname) &&
  localHosts.includes(new URL(import.meta.env.VITE_API_URL ?? 'http://localhost:3000/api', window.location.origin).hostname)
  ? { latitude: 25.54, longitude: -103.44 }
  : null
const controller = new AbortController()
const loading = ref(!useMocks)
const saving = ref(false)
const error = ref('')
const needsLocation = ref(false)
const changingLocation = ref(false)
let animation: ReturnType<typeof setTimeout> | undefined

const profiles = ref<DiscoverProfile[]>(useMocks ? [...mockProfiles] : [])
const currentIndex = ref(0)
const leaving = ref<'like' | 'pass' | null>(null)
const matched = ref<DiscoverProfile | null>(null)

const filtersDialog = ref<HTMLDialogElement | null>(null)
const preferences = ref<{ ageMin: number; ageMax: number; maxDistanceKm: number } | null>(null)
const filterBusy = ref(false)
const filterError = ref('')

async function openFilters() {
  if (filterBusy.value || filtersDialog.value?.open) return
  filterError.value = ''
  filtersDialog.value?.showModal()
  if (useMocks) {
    preferences.value ??= { ageMin: 18, ageMax: 99, maxDistanceKm: 150 }
    return
  }
  preferences.value = null
  if (!auth.token) {
    filterError.value = 'Inicia sesión para usar los filtros.'
    return
  }
  filterBusy.value = true
  try {
    const { ageMin, ageMax, maxDistanceKm } = await loadMyProfile(auth.token)
    preferences.value = { ageMin, ageMax, maxDistanceKm }
  } catch (cause) {
    filterError.value = cause instanceof Error ? cause.message : 'No pudimos cargar tus preferencias.'
  } finally {
    filterBusy.value = false
  }
}

async function applyFilters() {
  if (!preferences.value || filterBusy.value) return
  const { ageMin, ageMax, maxDistanceKm } = preferences.value
  if (ageMin > ageMax) {
    filterError.value = 'La edad mínima debe ser menor o igual a la edad máxima.'
    return
  }
  filterError.value = ''
  filterBusy.value = true
  try {
    if (useMocks) {
      profiles.value = mockProfiles.filter((profile) =>
        profile.age >= ageMin && profile.age <= ageMax && profile.distanceKm <= maxDistanceKm)
      currentIndex.value = 0
    } else {
      if (!auth.token) throw new Error('Inicia sesión para usar los filtros.')
      await saveProfilePreferences(auth.token, { ageMin, ageMax, maxDistanceKm })
      await refresh()
    }
    filtersDialog.value?.close()
  } catch (cause) {
    filterError.value = cause instanceof Error ? cause.message : 'No pudimos guardar tus preferencias.'
  } finally {
    filterBusy.value = false
  }
}

function preventFilterCancel(event: Event) {
  if (filterBusy.value) event.preventDefault()
}

function removeBlockedProfile() {
  profiles.value.splice(currentIndex.value, 1)
}

const current = computed(() => profiles.value[currentIndex.value] ?? null)

const showError = (cause: unknown) => {
  if (controller.signal.aborted) return
  error.value = cause instanceof DiscoveryError
    ? cause.message
    : 'No pudimos conectar con el servidor. Intenta de nuevo.'
}

const refresh = async () => {
  if (!auth.token) {
    error.value = 'Inicia sesión para descubrir perfiles.'
    loading.value = false
    return
  }
  loading.value = true
  error.value = ''
  try {
    profiles.value = await loadDiscovery(auth.token, controller.signal)
    needsLocation.value = false
    currentIndex.value = 0
  } catch (cause) {
    needsLocation.value = cause instanceof DiscoveryError && cause.code === 'LOCATION_REQUIRED'
    if (!needsLocation.value) showError(cause)
  } finally {
    loading.value = false
  }
}

const getBrowserLocation = async () => {
  if (window.isSecureContext === false) {
    throw new DiscoveryError('Abre Rate&Rated con una dirección HTTPS para compartir tu ubicación.', 0)
  }
  if (!navigator.geolocation) {
    throw new DiscoveryError('Este navegador no permite compartir tu ubicación.', 0)
  }

  let position: GeolocationPosition
  try {
    position = await new Promise<GeolocationPosition>((resolve, reject) => {
      navigator.geolocation.getCurrentPosition(resolve, reject, { timeout: 10000, maximumAge: 60000 })
    })
  } catch (cause) {
    const messages: Record<number, string> = {
      1: 'La ubicación está bloqueada. Permítela en los ajustes de este sitio y vuelve a intentarlo.',
      2: 'Tu dispositivo no pudo determinar la ubicación. Activa los servicios de localización y vuelve a intentarlo.',
      3: 'La ubicación tardó demasiado. Vuelve a intentarlo o prueba desde tu celular.',
    }
    throw new DiscoveryError(messages[(cause as GeolocationPositionError)?.code] ?? 'No pudimos obtener tu ubicación.', 0)
  }
  return position.coords
}

const shareLocation = async (testLocation?: { latitude: number; longitude: number } | null) => {
  const token = auth.token
  if (!token || changingLocation.value) return
  error.value = ''
  changingLocation.value = true
  try {
    const coordinates = testLocation ?? await getBrowserLocation()
    if (controller.signal.aborted || token !== auth.token) return
    await shareDiscoveryLocation(token, coordinates, controller.signal)
    await refresh()
  } catch (cause) {
    showError(cause)
  } finally {
    changingLocation.value = false
  }
}

const act = async (type: 'like' | 'pass') => {
  const profile = current.value
  if (!profile || loading.value || changingLocation.value || saving.value || leaving.value || matched.value) return
  if (!useMocks && !auth.token) return

  saving.value = true
  error.value = ''
  let didMatch = type === 'like' && profile.likesYou
  try {
    if (!useMocks && auth.token) {
      const result = await saveSwipe(auth.token, profile.id, type, controller.signal)
      didMatch = !!result.match
    }
  } catch (cause) {
    if (cause instanceof DiscoveryError && cause.status === 409) await refresh()
    else showError(cause)
    return
  } finally {
    saving.value = false
  }
  if (controller.signal.aborted) return

  leaving.value = type
  animation = setTimeout(() => {
    if (didMatch) {
      matched.value = profile
      notifications.addMatch(profile)
    }
    currentIndex.value++
    leaving.value = null
  }, 320)
}

const restart = () => {
  if (useMocks) currentIndex.value = 0
  else void refresh()
}

const onKey = (e: KeyboardEvent) => {
  if (e.key === 'Escape' && matched.value) {
    matched.value = null
    return
  }
  if (matched.value || filtersDialog.value?.open) return
  if (e.key === 'ArrowRight') act('like')
  if (e.key === 'ArrowLeft') act('pass')
}

onMounted(() => {
  window.addEventListener('keydown', onKey)
  if (!useMocks) void refresh()
})
onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKey)
  controller.abort()
  clearTimeout(animation)
})
</script>

<style scoped>
.filters-dialog {
  width: min(440px, calc(100% - 24px)); max-height: calc(100dvh - 24px); margin: auto;
  padding: 24px; border: 1px solid var(--rm-border); border-radius: 18px; color: var(--rm-text);
}
.filters-dialog::backdrop { background: #14121470; }
.filters-dialog form, .filters-dialog fieldset, .filters-dialog label { display: grid; gap: 10px; }
.filters-dialog fieldset { border: 0; min-width: 0; }
.filters-dialog input { width: 100%; padding: 8px 12px; border: 1px solid var(--rm-border); border-radius: 8px; font: inherit; }
.filter-actions { display: flex; justify-content: flex-end; flex-wrap: wrap; gap: 8px; }

.discover-page {
  min-height: 100dvh;
  display: flex;
  justify-content: center;
  padding: 16px 16px 32px;
}

.discover-shell {
  width: 100%;
  max-width: 460px;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.top-actions {
  display: flex;
  align-items: center;
  gap: clamp(4px, 2vw, 10px);
  flex-shrink: 0;
}
.icon-btn {
  width: 44px;
  height: 44px;
  border-radius: 999px;
  border: 1px solid var(--rm-border);
  background: var(--rm-bg);
  color: var(--rm-text);
  display: flex;
  align-items: center;
  justify-content: center;
  text-decoration: none;
  transition: border-color 0.2s;
}
.icon-btn:hover {
  border-color: var(--rm-text);
  color: var(--rm-text);
}

.counter {
  text-align: center;
  font-size: 12px;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--rm-text-muted);
}

.stage {
  transition: transform 0.32s ease, opacity 0.32s ease;
}
.stage.leave-like {
  transform: translateX(120%) rotate(10deg);
  opacity: 0;
}
.stage.leave-pass {
  transform: translateX(-120%) rotate(-10deg);
  opacity: 0;
}

.actions {
  display: flex;
  justify-content: center;
  gap: 40px;
  margin-top: 4px;
}
.action {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  font-size: 12px;
  font-weight: var(--rm-weight-strong);
  letter-spacing: 0.04em;
  color: var(--rm-text-secondary);
}
.round-btn {
  border-radius: 999px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: transform 0.15s, background 0.2s, opacity 0.2s;
}
.round-btn:hover:not(:disabled) {
  transform: scale(1.06);
}
.round-btn:active:not(:disabled) {
  transform: scale(0.96);
}
.round-btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}
.pass-btn {
  width: 68px;
  height: 68px;
  background: var(--rm-bg);
  border: 1.5px solid var(--rm-border);
  color: var(--rm-text-body);
  box-shadow: 0 6px 18px rgba(20, 18, 20, 0.08);
}
.pass-btn:hover:not(:disabled) {
  border-color: var(--rm-text);
}
.like-btn {
  width: 76px;
  height: 76px;
  background: var(--rm-accent);
  border: 0;
  color: #fff;
  box-shadow: 0 8px 22px rgba(179, 32, 46, 0.35);
}
.like-btn:hover:not(:disabled) {
  background: var(--rm-accent-dark);
}

.hint {
  display: none;
  text-align: center;
  font-size: 12px;
  color: var(--rm-placeholder);
}

.empty {
  margin-top: 24px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 16px;
  text-align: center;
  padding: 40px 24px 28px;
  border-radius: 28px;
  box-shadow: var(--rm-panel-outline);
}
.empty-icon {
  width: 72px;
  height: 72px;
  border-radius: 999px;
  border: 1px solid var(--rm-accent);
  color: var(--rm-text);
  display: flex;
  align-items: center;
  justify-content: center;
}
.empty h1 {
  margin: 0;
  font-family: var(--font-heading);
  font-weight: var(--rm-weight-medium);
  font-size: 36px;
  line-height: 1.05;
}
.empty p {
  font-size: 15px;
  line-height: 1.5;
  color: var(--rm-text-secondary);
}
.discover-page--location {
  padding-bottom: 16px;
}

.discovery-empty {
  width: min(100%, 460px);
  margin: auto;
}

.location-card {
  width: 100%;
  margin: auto 0;
  padding: clamp(24px, 7vw, 40px);
  background: var(--rm-bg);
  border: 1px solid var(--rm-border);
}

.location-card h1 {
  max-width: 13ch;
  font-size: clamp(32px, 8vw, 44px);
  line-height: 1.06;
}

.location-icon {
  background: var(--rm-btn-secondary);
  border: 0;
}

.location-card p {
  margin: 0;
}

.location-description {
  max-width: 29ch;
}

.location-card .btn-primary {
  min-height: 54px;
  height: auto;
  padding: 12px 16px;
  margin-top: 6px;
  letter-spacing: 0.02em;
}

.location-test {
  border: 1px solid var(--rm-border);
  border-radius: 999px;
  padding: 11px 16px;
  background: var(--rm-bg);
  color: var(--rm-text);
  font: inherit;
  cursor: pointer;
}

.location-card .location-note {
  font-size: 13px;
}

.location-card .location-error {
  width: 100%;
  padding: 10px 12px;
  border-radius: 12px;
  background: var(--rm-btn-secondary);
  color: var(--rm-text);
}

.btn-primary,
.btn-secondary {
  width: 100%;
  height: 54px;
  border-radius: 999px;
  font-family: var(--font-body);
  font-size: 15px;
  font-weight: var(--rm-weight-strong);
  letter-spacing: 0.06em;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  text-decoration: none;
  border: 0;
  transition: background 0.2s;
}
.btn-primary {
  background: var(--rm-text);
  color: #fff;
}
.btn-primary:hover {
  background: #000;
}
.btn-secondary {
  background: var(--rm-btn-secondary);
  color: var(--rm-text);
}
.btn-secondary:hover {
  background: var(--rm-surface-active);
  color: var(--rm-text);
}

@media (min-width: 900px) {
  .hint {
    display: block;
  }
}
.desktop-title { font: var(--rm-weight-strong) clamp(18px, 5vw, 24px)/1.15 var(--font-heading); }

@media (min-width: 1080px) {
  .discover-page { padding: 32px 40px; }
  .discover-shell { max-width: none; }
  .desktop-title { display: block; font: var(--rm-weight-strong) 40px/1.15 var(--font-heading); }
  .counter, .hint { display: none; }
  .actions { width: min(400px, 46%); align-self: flex-start; }
  .empty { width: min(100%, 460px); align-self: center; }
}
@media (max-width: 900px) {
  .discover-page { padding: 0 12px; overflow-x: clip; }
  .discover-shell { max-width: 540px; gap: 10px; }
  .topbar { min-height: 62px; border-bottom: 1px solid var(--rm-border); }
  .top-actions { gap: 2px; }
  .top-actions a:not(.top-bell) { display: none; }
  .top-actions .icon-btn, .top-actions .top-bell { border-color: transparent; }
  .counter { font-size: 11px; }
  .actions {
    position: sticky;
    z-index: 5;
    bottom: 0;
    margin: 0;
    gap: 24px;
    padding: 10px 0 max(12px, env(safe-area-inset-bottom));
    border-top: 1px solid var(--rm-border);
    background: var(--rm-bg);
  }
  .action { gap: 4px; letter-spacing: 0; }
  .pass-btn, .like-btn { width: 50px; height: 50px; }
  .round-btn svg { width: 24px; height: 24px; }
  .empty { width: 100%; margin: 12px 0 20px; padding: 22px 16px; }
  .empty h1 { font-size: clamp(24px, 6.5vw, 30px); }
  .empty-icon { width: 52px; height: 52px; }
  .empty-icon svg { width: 26px; height: 26px; }
}

@media (prefers-reduced-motion: reduce) {
  .stage, .round-btn { transition: none; }
}
</style>