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
        <div class="setting-row">
          <h3>Personas que te interesan</h3><RouterLink class="pill secondary" to="/perfil/editar">Editar preferencias del perfil</RouterLink>
        </div>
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

      <section v-else-if="section === 'blocks'" aria-labelledby="blocks-title">
        <header><h2 id="blocks-title">Perfiles bloqueados</h2><p>Administra las personas que bloqueaste en Rate&amp;Rated.</p></header>
        <p v-if="blocksLoading" class="feedback muted" role="status">Cargando bloqueos…</p>
        <p v-else-if="!blocks.length && !blocksError" class="feedback muted">Aún no has bloqueado ningún perfil.</p>
        <p v-if="blocksError" class="feedback error" role="alert">{{ blocksError }}</p>
        <p v-if="blocksNotice" class="feedback" role="status">{{ blocksNotice }}</p>
        <div v-for="profile in blocks" :key="profile.id" class="setting-row">
          <h3>{{ profile.name }}</h3>
          <button type="button" class="pill secondary" :disabled="unblocking !== null" @click="unblock(profile)">Desbloquear</button>
        </div>
      </section>

      <section v-else-if="section === 'notifications'" aria-labelledby="notifications-title">
        <header><h2 id="notifications-title">Notificaciones</h2></header>
        <div class="setting-row"><h3>Actividad de tu cuenta</h3><RouterLink class="pill secondary" to="/notificaciones">Ver notificaciones</RouterLink></div>
      </section>
      <section v-else-if="section === 'legal'" aria-labelledby="legal-title">
        <header><h2 id="legal-title">Privacidad y términos</h2></header>
        <div class="setting-row"><h3>Aviso de privacidad</h3><button class="pill secondary" @click="legal = 'privacy'">Consultar</button></div>
        <div class="setting-row"><h3>Términos de uso</h3><button class="pill secondary" @click="legal = 'terms'">Consultar</button></div>
      </section>
      <section v-else aria-labelledby="account-title">
        <header><h2 id="account-title">Cuenta</h2></header>
        <div class="setting-row"><h3>Correo electrónico</h3><span>{{ auth.user?.email }}</span></div>
        <div class="setting-row"><h3>Contraseña</h3><RouterLink class="pill secondary" :to="{ name: 'ForgotPassword' }">Restablecer</RouterLink></div>
        <AuthenticatorSettings />
        <div class="setting-row"><h3>Mi perfil</h3><RouterLink class="pill secondary" to="/perfil">Ver perfil</RouterLink></div>
        <div class="setting-row"><h3>Eliminar cuenta</h3><button type="button" class="pill secondary" @click="openDeletion">Solicitar eliminación</button></div>
        <div class="setting-row"><h3>Sesión</h3><button type="button" class="pill secondary" :disabled="busy !== null" @click="signOut">Cerrar sesión</button></div>
      </section>

      <dialog ref="deletionDialog" aria-labelledby="delete-title" @cancel="deleting && $event.preventDefault()" @close="deletionPassword = ''">
        <form class="delete-form" @submit.prevent="deleteAccount">
          <h2 id="delete-title">Eliminar mi cuenta</h2>
          <p>Tu cuenta se deshabilitará al enviar la solicitud de eliminación.</p>
          <label>Confirma tu contraseña
            <input v-model="deletionPassword" type="password" autocomplete="current-password" required />
          </label>
          <p v-if="deletionError" class="error" role="alert">{{ deletionError }}</p>
          <div class="form-actions">
            <button type="button" class="pill secondary" :disabled="deleting" @click="deletionDialog?.close()">Cancelar</button>
            <button type="submit" class="pill primary" :disabled="deleting || !deletionPassword">Confirmar eliminación</button>
          </div>
        </form>
      </dialog>

      <LegalModal :type="legal" @close="legal = null" />

      <template v-if="section === 'search' || section === 'privacy'">
        <p v-if="loading" class="feedback muted" role="status">Cargando ajustes…</p>
        <p v-if="error" class="feedback error" role="alert">{{ error }}</p>
        <button v-if="!loading && !preferences" type="button" class="pill secondary feedback" @click="load">Reintentar</button>
        <p v-if="notice" class="feedback" role="status">{{ notice }}</p>
      </template>
    </div>
  </main>
</template>

<script setup lang="ts">
import { computed, onMounted, onBeforeUnmount, ref, watch } from 'vue'
import AuthenticatorSettings from '../components/AuthenticatorSettings.vue'
import LegalModal from '../components/LegalModal.vue'
import discoverIcon from '../assets/figma/498c5.svg'
import pinIcon from '../assets/figma/baf32.svg'
import profileIcon from '../assets/figma/d53b5.svg'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth'
import { requestBlocks, type BlockedProfile } from '../services/blocks'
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
  { label: 'Descubrimiento', items: [{ id: 'search', label: 'Preferencias de búsqueda', icon: discoverIcon }] },
  { label: 'Privacidad y seguridad', items: [
    { id: 'privacy', label: 'Ubicación', icon: pinIcon },
    { id: 'blocks', label: 'Perfiles bloqueados', icon: profileIcon },
    { id: 'legal', label: 'Privacidad y términos', icon: pinIcon },
  ] },
  { label: 'Tu cuenta', items: [
    { id: 'account', label: 'Cuenta', icon: profileIcon },
    { id: 'notifications', label: 'Notificaciones', icon: profileIcon },
  ] },
] as const
type Section = typeof groups[number]['items'][number]['id']
const section = ref<Section>(route.query.seccion === 'privacidad' ? 'privacy' : 'search')
const deletionDialog = ref<HTMLDialogElement | null>(null)
const deletionPassword = ref('')
const deletionError = ref('')
const deleting = ref(false)

function openDeletion() {
  deletionError.value = ''
  deletionDialog.value?.showModal()
}

async function deleteAccount() {
  if (!auth.token || !deletionPassword.value || deleting.value) return
  deleting.value = true
  deletionError.value = ''
  try {
    const api = import.meta.env.VITE_API_URL ?? 'http://localhost:3000/api'
    const response = await fetch(api.replace(/\/$/, '') + '/users/me/deletion-requests', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + auth.token, 'Content-Type': 'application/json' },
      body: JSON.stringify({ password: deletionPassword.value, confirmDeletion: true }),
    })
    if (!response.ok) {
      const data = await response.json().catch(() => null)
      throw new Error(data?.message ?? 'No pudimos solicitar la eliminación.')
    }
    deletionDialog.value?.close()
    signOut()
  } catch (cause) {
    deletionError.value = cause instanceof Error ? cause.message : 'No pudimos solicitar la eliminación.'
  } finally {
    deleting.value = false
  }
}

const legal = ref<'privacy' | 'terms' | null>(null)
const blocks = ref<BlockedProfile[]>([])
const blocksError = ref('')
const blocksNotice = ref('')
const blocksLoading = ref(false)
const unblocking = ref<string | null>(null)
watch(section, async (value) => {
  const token = auth.token
  if (value !== 'blocks' || !token) return
  blocksLoading.value = true
  blocksError.value = ''
  blocksNotice.value = ''
  try {
    const response = await requestBlocks(token)
    blocks.value = await response.json()
  } catch (cause) {
    blocksError.value = cause instanceof Error ? cause.message : 'No pudimos cargar tus bloqueos.'
  } finally {
    blocksLoading.value = false
  }
})

async function unblock(profile: BlockedProfile) {
  const token = auth.token
  if (!token || unblocking.value) return
  unblocking.value = profile.id
  blocksError.value = ''
  blocksNotice.value = ''
  try {
    await requestBlocks(token, 'DELETE', profile.id)
    blocks.value = blocks.value.filter(item => item.id !== profile.id)
    blocksNotice.value = 'Perfil desbloqueado.'
  } catch (cause) {
    blocksError.value = cause instanceof Error ? cause.message : 'No pudimos desbloquear el perfil.'
  } finally {
    unblocking.value = null
  }
}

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
dialog { margin:auto; width:min(440px, calc(100% - 28px)); border:1px solid var(--rm-border); border-radius:18px; padding:20px; color:var(--rm-text); }
dialog::backdrop { background:#14121470; }
.delete-form, .delete-form label { display:grid; gap:10px; }
.delete-form input { width:100%; }
.delete-form .form-actions { gap:8px; flex-wrap:wrap; }
</style>
