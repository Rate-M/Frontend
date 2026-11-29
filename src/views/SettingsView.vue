<template>
  <main class="settings-page">
    <aside class="settings-menu">
      <h1>Ajustes</h1>
      <input v-model="query" type="search" aria-label="Buscar en ajustes" placeholder="Buscar en ajustes" />
      <nav aria-label="Secciones de ajustes">
        <div v-for="group in visibleGroups" :key="group.label" class="menu-group">
          <p>{{ group.label }}</p>
          <button v-for="item in group.items" :key="item.id" type="button"
            :aria-current="section === item.id ? 'true' : undefined" @click="section = item.id">
            <img :src="item.icon" alt="" />
            {{ item.label }}
          </button>
        </div>
      </nav>
      <p v-if="!visibleGroups.length" class="muted" role="status">No encontramos ajustes con ese nombre.</p>
    </aside>

    <div class="settings-content">
      <section v-if="section === 'search'" aria-labelledby="search-title">
        <header>
          <h2 id="search-title">Preferencias de búsqueda</h2>
          <p>Elige las edades y la distancia de los perfiles que quieres descubrir.</p>
        </header>
        <form v-if="preferences" @submit.prevent="save">
          <div class="setting-row">
            <label for="age-min">Edad mínima</label>
            <input id="age-min" v-model.number="preferences.ageMin" type="number" min="18" max="99" required />
          </div>
          <div class="setting-row">
            <label for="age-max">Edad máxima</label>
            <input id="age-max" v-model.number="preferences.ageMax" type="number" min="18" max="99" required />
          </div>
          <div class="setting-row">
            <label for="distance-max">Distancia máxima (km)</label>
            <input id="distance-max" v-model.number="preferences.maxDistanceKm" type="number" min="1" max="150" required />
          </div>
          <div class="form-actions">
            <button type="submit" class="pill primary" :disabled="busy !== null">{{ busy === 'save' ? 'Guardando…' : 'Guardar preferencias' }}</button>
          </div>
        </form>
      </section>

      <section v-else-if="section === 'privacy'" aria-labelledby="privacy-title">
        <header><h2 id="privacy-title">Privacidad y ubicación</h2></header>
        <div v-if="preferences" class="setting-row">
          <div>
            <h3>Ubicación en Rate&amp;Rated</h3>
            <p class="muted">{{ locationEnabled ? 'Compartes tu ubicación aproximada.' : 'Ubicación sin compartir.' }}</p>
          </div>
          <button v-if="locationEnabled" type="button" class="pill secondary" :disabled="busy !== null" @click="revoke">
            {{ busy === 'revoke' ? 'Retirando permiso…' : 'Retirar permiso' }}
          </button>
          <RouterLink v-else class="pill secondary" to="/descubrir">Ir a Descubrir</RouterLink>
        </div>
      </section>

      <section v-else aria-labelledby="account-title">
        <header><h2 id="account-title">Cuenta</h2></header>
        <div class="setting-row"><h3>Mi perfil</h3><RouterLink class="pill secondary" to="/perfil">Ver perfil</RouterLink></div>
        <div class="setting-row"><h3>Sesión</h3><button type="button" class="pill secondary" :disabled="busy !== null" @click="signOut">Cerrar sesión</button></div>
      </section>

      <template v-if="section !== 'account'">
        <p v-if="loading" class="feedback muted" role="status">Cargando ajustes…</p>
        <p v-if="error" class="feedback error" role="alert">{{ error }}</p>
        <button v-if="!loading && !preferences" type="button" class="pill secondary feedback" @click="load">Reintentar</button>
        <p v-if="notice" class="feedback" role="status">{{ notice }}</p>
      </template>
    </div>
  </main>
</template>

<script setup lang="ts">
import { computed, onMounted, onBeforeUnmount, ref } from 'vue'
import discoverIcon from '../assets/figma/498c5.svg'
import pinIcon from '../assets/figma/baf32.svg'
import profileIcon from '../assets/figma/d53b5.svg'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth'
import { loadMyProfile, saveProfilePreferences } from '../services/profiles'
import { loadLocationConsent, revokeDiscoveryLocation } from '../services/discovery'

const auth = useAuthStore()
const router = useRouter()
const route = useRoute()
const controller = new AbortController()
const preferences = ref<{ ageMin: number; ageMax: number; maxDistanceKm: number } | null>(null)
const locationEnabled = ref(false)
const loading = ref(true)
const busy = ref<'save' | 'revoke' | null>(null)
const error = ref('')
const notice = ref('')

const groups = [
  { label: 'Tu perfil', items: [{ id: 'search', label: 'Preferencias de búsqueda', icon: discoverIcon }] },
  { label: 'Tu cuenta', items: [
    { id: 'privacy', label: 'Privacidad y ubicación', icon: pinIcon },
    { id: 'account', label: 'Cuenta', icon: profileIcon },
  ] },
] as const
type Section = typeof groups[number]['items'][number]['id']
const section = ref<Section>(route.query.seccion === 'privacidad' ? 'privacy' : 'search')
const query = ref('')
const normalize = (value: string) => value.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()
const visibleGroups = computed(() => groups
  .map((group) => ({ ...group, items: group.items.filter((item) =>
    normalize(item.label).includes(normalize(query.value.trim()))) }))
  .filter((group) => group.items.length))

async function load() {
  if (!auth.token) {
    await router.replace('/login')
    return
  }

  loading.value = true
  error.value = ''
  try {
    const [profile, consent] = await Promise.all([
      loadMyProfile(auth.token),
      loadLocationConsent(auth.token, controller.signal),
    ])
    const { ageMin, ageMax, maxDistanceKm } = profile
    preferences.value = { ageMin, ageMax, maxDistanceKm }
    locationEnabled.value = profile.hasLocation || consent
  } catch (cause) {
    if (!controller.signal.aborted) error.value = cause instanceof Error ? cause.message : 'No pudimos cargar tus ajustes.'
  } finally {
    loading.value = false
  }
}

async function save() {
  if (!auth.token || !preferences.value || busy.value) return
  error.value = ''
  notice.value = ''
  if (preferences.value.ageMin > preferences.value.ageMax) {
    error.value = 'La edad mínima debe ser menor o igual que la edad máxima.'
    return
  }

  busy.value = 'save'
  try {
    await saveProfilePreferences(auth.token, preferences.value)
    notice.value = 'Preferencias guardadas.'
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : 'No pudimos guardar tus preferencias.'
  } finally {
    busy.value = null
  }
}

async function revoke() {
  if (!auth.token || busy.value) return
  error.value = ''
  notice.value = ''
  busy.value = 'revoke'
  try {
    await revokeDiscoveryLocation(auth.token, controller.signal)
    locationEnabled.value = false
    notice.value = 'Retiraste el permiso de ubicación.'
  } catch (cause) {
    if (!controller.signal.aborted) error.value = cause instanceof Error ? cause.message : 'No pudimos retirar el permiso.'
  } finally {
    busy.value = null
  }
}

function signOut() {
  auth.logout()
  void router.replace('/login')
}

onMounted(load)
onBeforeUnmount(() => controller.abort())
</script>

<style scoped>
.settings-page {
  display: grid;
  grid-template-columns: minmax(214px, 248px) minmax(0, 1fr);
  min-height: 100dvh;
}
.settings-menu {
  padding: 32px 16px;
  background: var(--rm-surface-muted);
  border-right: 1px solid #ece4e2;
}
h1 { font: var(--rm-weight-strong) 34px/1.1 var(--font-heading); margin: 0 8px 22px; }
.settings-menu input { width: 100%; }
.menu-group { margin-top: 24px; display: grid; gap: 4px; }
.menu-group p { margin: 0 10px 4px; font-size: 12px; font-weight: var(--rm-weight-strong); color: var(--rm-text-secondary); }
.menu-group button {
  display: flex;
  gap: 9px;
  align-items: center;
  min-height: 44px;
  padding: 8px 10px;
  border: 0;
  border-radius: 12px;
  background: transparent;
  color: var(--rm-text);
  font: var(--rm-weight-medium) 13px var(--font-body);
  text-align: left;
  cursor: pointer;
}
.menu-group button:hover { background: #f4eae8; }
.menu-group button[aria-current] { background: #f6e4e6; color: var(--rm-accent-dark); font-weight: var(--rm-weight-strong); }
.menu-group img { width: 17px; height: 17px; flex-shrink: 0; filter: brightness(0); }
.menu-group button:focus-visible { outline-offset: -2px; }
.settings-content { width: min(100%, 800px); margin-inline: auto; padding: clamp(24px, 5vw, 68px) clamp(16px, 4vw, 48px); }
header { padding-bottom: 22px; }
h2 { font: var(--rm-weight-strong) clamp(32px, 4vw, 48px)/1.1 var(--font-heading); }
header p { margin-top: 8px; color: var(--rm-text-secondary); }
h3, label { font-size: 15px; font-weight: var(--rm-weight-strong); }
.setting-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px 20px;
  min-height: 72px;
  padding-block: 12px;
  border-top: 1px solid #ece4e2;
}
.setting-row:last-of-type { border-bottom: 1px solid #ece4e2; }
.muted { color: var(--rm-text-secondary); font-size: 13px; margin-top: 5px; }
input { min-width: 0; min-height: 42px; border: 1px solid var(--rm-border); padding: 8px 12px; border-radius: 12px; font: inherit; background: white; }
input[type="number"] { width: 100px; }
.form-actions { display: flex; justify-content: flex-end; padding-top: 16px; border-top: 1px solid #ece4e2; }
.pill { display: inline-flex; align-items: center; min-height: 42px; padding: 8px 16px; border-radius: 999px; font: var(--rm-weight-strong) 13px var(--font-body); cursor: pointer; border: 0; text-decoration: none; }
.pill:disabled { opacity: .6; cursor: wait; }
.primary { color: #fff; background: var(--rm-accent-dark); }
.secondary { color: var(--rm-text); background: #f4eeed; }
.secondary:hover { background: #eee3e0; }
.feedback { margin-top: 18px; }
.error { color: var(--rm-accent-dark); }

@media (max-width: 1080px) {
  .settings-page { grid-template-columns: minmax(0, 1fr); min-height: auto; }
  .settings-menu { padding: 20px 16px; border-right: 0; border-bottom: 1px solid #ece4e2; }
  .settings-menu nav { display: flex; flex-wrap: wrap; gap: 14px; }
  .menu-group { margin-top: 14px; }
  .settings-content { margin: 0; }
}
</style>
