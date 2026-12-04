<template>
  <section class="operations">
    <h1>{{ titles[section] }}</h1>
    <div v-if="section === 'places'">
      <button type="button" class="publish" @click="placeDialog?.showModal()">Agregar lugar</button>
    </div>
    <p v-if="section === 'places' && placeMessage" role="status">{{ placeMessage }}</p>
    <form v-if="section === 'users' && canInvite" class="invite-form controls" @submit.prevent="sendSupportInvite">
      <label>Correo de la persona que quieres invitar
        <input v-model.trim="inviteEmail" type="email" required maxlength="254" />
      </label>
      <button :disabled="sendingInvite">{{ sendingInvite ? 'Enviando…' : 'Invitar a Soporte' }}</button>
      <p v-if="inviteFeedback" :role="inviteFailed ? 'alert' : 'status'">{{ inviteFeedback }}</p>
    </form>
    <form class="controls" @submit.prevent="filter">
      <label v-if="section !== 'activity'">Buscar
        <input v-model.trim="search" maxlength="100" />
      </label>
      <label>{{ section === 'activity' ? 'Categoría' : 'Estado' }}
        <span class="filter-select">
          <select v-model="draftStatus">
            <option value="">Todos</option>
            <option v-for="(label, value) in filters[section]" :key="value" :value="value">{{ label }}</option>
          </select>
          <img src="../assets/support/chevron-down.svg" alt="" />
        </span>
      </label>
      <button>Aplicar filtros</button>
      <button v-if="section === 'activity'" type="button" :disabled="working" @click="exportCsv">Exportar CSV</button>
    </form>
    <p v-if="error" role="alert">{{ error }}</p>
    <p v-if="loading" role="status">Cargando…</p>
    <p v-else-if="!rows.length && !error" class="empty-state">No hay registros para estos filtros.</p>
    <ul v-if="!loading && rows.length">
      <li v-for="(row, index) in rows" :key="index">
        <div>
          <strong>{{ row.name || row.email || row.action || row.user }}</strong>
          <p v-if="row.status">{{ labels[row.status] ?? row.status }}</p>
          <p v-if="row.address">{{ row.address }} · {{ row.category }} {{ row.hours }}</p>
          <p v-if="section === 'users'">{{ labels[row.verificationStatus ?? 'pending'] }} · {{ row.reportCount ?? 0 }} reportes · {{ row.role }}</p>
          <p v-if="section === 'verifications'">{{ row.provider === 'support' ? 'Revisión por Soporte' : row.provider + ' · ' + (row.providerStatus || 'Sin resultado del proveedor') }}</p>
          <p v-if="row.supportReview">Revisión registrada · {{ row.supportReview.note }}</p>
          <p v-if="section === 'activity'">{{ row.category }} · {{ row.actor }} · {{ row.note }}</p>
          <time v-if="row.at || row.createdAt">{{ formatDate(row.at || row.createdAt) }}</time>
        </div>
        <div v-if="section !== 'activity'" class="controls">
          <button v-if="section === 'places' && row.status === 'approved' && remainingPlacePhotos(row)"
            type="button" @click="edit(row, 'photos')">Agregar fotos</button>
          <button v-if="canEdit(row)" type="button" @click="edit(row)">Abrir acciones</button>
          <button v-else-if="section === 'verifications' || section === 'places'" type="button" @click="edit(row)">Ver detalle</button>
        </div>
      </li>
    </ul>
    <div v-if="page > 1 || nextPage" class="controls">
      <button :disabled="page === 1 || loading" @click="page--">Anterior</button>
      <span>Página {{ page }}</span>
      <button :disabled="!nextPage || loading" @click="page++">Siguiente</button>
    </div>

    <dialog v-if="section === 'places'" ref="placeDialog" class="place-dialog" aria-labelledby="place-title" @cancel="blockBusyPlace">
      <form class="decision" @submit.prevent="publishPlace">
        <h2 id="place-title">Agregar lugar al catálogo</h2>
        <fieldset :disabled="placeBusy" class="place-fields">
          <label>Nombre <input v-model.trim="placeDraft.name" maxlength="100" required /></label>
          <label>Dirección <input v-model.trim="placeDraft.address" placeholder="Calle y número, ciudad" minlength="5" maxlength="200" required /></label>
          <label>Categoría
            <select v-model="placeDraft.category">
              <option value="cafe">Café</option>
              <option value="restaurante">Restaurante</option>
              <option value="parque">Parque</option>
            </select>
          </label>
          <button v-if="!placeMatches.length" type="button" :disabled="placeDraft.address.length < 5" @click="lookupPlace">
            {{ placeBusy ? 'Buscando…' : 'Buscar dirección' }}
          </button>
          <fieldset v-if="placeMatches.length > 1 && !editingPlacePin" class="place-fields">
            <legend>Selecciona la dirección</legend>
            <label v-for="match in placeMatches" :key="match.longitude + ':' + match.latitude" class="place-match">
              <input type="radio" name="support-place-match" :checked="selectedPlaceMatch === match" @change="selectPlace(match)" />
              <span>{{ match.label }}</span>
            </label>
          </fieldset>
        </fieldset>
        <template v-if="placePin">
          <p>{{ placePin.label }}</p>
          <div v-if="editingPlacePin" class="place-map">
            <PlacePinEditor :coordinates="[placePin.longitude, placePin.latitude]" @cancel="editingPlacePin = false"
              @confirm="adjustPlacePin" />
          </div>
          <template v-else>
            <iframe class="place-map-preview" :src="placeMapEmbed([placePin.longitude, placePin.latitude])"
              title="Mapa de la ubicación que se va a publicar" loading="lazy" referrerpolicy="strict-origin-when-cross-origin" />
            <button type="button" :disabled="placeBusy" @click="editingPlacePin = true">Ajustar marcador</button>
          </template>
        </template>
        <PlacePhotoPicker v-model="newPlacePhotos" label="Fotos del lugar (opcional)" :limit="3" :disabled="placeBusy" />
        <p v-if="placeError" role="alert">{{ placeError }}</p>
        <div class="controls">
          <button type="submit" :disabled="!placePin || placeBusy || editingPlacePin">Publicar lugar</button>
          <button type="button" :disabled="placeBusy" @click="placeDialog?.close()">Cancelar</button>
        </div>
      </form>
    </dialog>

    <dialog ref="decisionDialog" :class="{ 'place-dialog': section === 'places' }" aria-labelledby="decision-title" @cancel="cancelDecision" @close="closeDecision">
    <form v-if="selected" class="decision" @submit.prevent="save">
      <h2 id="decision-title">{{ selected.name || selected.email || (readOnlyVerification ? 'Detalle de la verificación' : 'Revisión de verificación') }}</h2>
      <div v-if="section === 'places'" class="place-details">
        <p>{{ selected.address }}</p>
        <template v-if="selected.location?.coordinates">
          <iframe class="place-map-preview" :src="placeMapEmbed(selected.location.coordinates)"
            title="Mapa del lugar en revisión" loading="lazy" referrerpolicy="strict-origin-when-cross-origin" />
          <a :href="openStreetMapLink(selected.location.coordinates)" target="_blank" rel="noopener">Abrir en OpenStreetMap</a>
        </template>
        <div v-if="selected.status === 'approved' && selected.photos?.length" class="place-photo-list">
          <a v-for="(filename, index) in selected.photos" :key="filename" :href="placePhotoUrl(selected._id, filename)" target="_blank" rel="noopener">
            <img :src="placePhotoUrl(selected._id, filename)" :alt="'Foto ' + (index + 1) + ' de ' + selected.name" loading="lazy" />
          </a>
        </div>
      </div>
      <dl v-if="readOnlyVerification" class="verification-details">
        <dt>Solicitud</dt>
        <dd>{{ selected._id }}</dd>
        <dt>Estado</dt>
        <dd>{{ labels[selected.status ?? ''] ?? selected.status }}</dd>
        <template v-if="selected.decidedAt || selected.supportReview?.at">
          <dt>Fecha de decisión</dt>
          <dd>{{ formatDate(selected.decidedAt ?? selected.supportReview?.at) }}</dd>
        </template>
        <template v-if="selected.supportReview?.note">
          <dt>Motivo registrado</dt>
          <dd>{{ selected.supportReview.note }}</dd>
        </template>
      </dl>
      <p v-if="section === 'verifications' && selected.provider === 'support' && !readOnlyVerification">
        Comprueba la identidad, la vigencia del documento y la mayoría de edad antes de decidir.
      </p>
      <div v-if="section === 'verifications' && selected.provider === 'support'">
        <p v-if="readOnlyVerification && evidencePhotos.length">Fotos disponibles hasta {{ formatDate(selected.evidenceExpiresAt) }}.</p>
        <p v-if="loadingEvidence" role="status">Cargando fotos…</p>
        <p v-else-if="readOnlyVerification && !evidencePhotos.length && !decisionError">Las fotos de esta solicitud ya no están disponibles.</p>
        <figure v-for="photo in evidencePhotos" :key="photo.label">
          <figcaption>{{ photo.label }}</figcaption>
          <img :src="photo.url" :alt="photo.label" style="max-width: 100%; max-height: 340px; object-fit: contain" />
        </figure>
      </div>
      <template v-if="!readOnlyDetail">
        <label>Acción
          <select v-model="action" required>
            <option v-if="selected.provider === 'support'" disabled value="">Selecciona una decisión</option>
            <option v-for="(label, value) in actions" :key="value" :value="value">{{ label }}</option>
          </select>
        </label>
        <label v-if="action === 'suspend'">Días <input v-model.number="days" type="number" min="1" max="30" required /></label>
        <label v-if="!roleAction && action !== 'photos'">Motivo <textarea v-model.trim="note" maxlength="300" :required="section === 'verifications' || action !== 'approved'" /></label>
        <PlacePhotoPicker v-if="section === 'places' && availablePlacePhotos && (action === 'approved' || action === 'photos')"
          v-model="decisionPlacePhotos" :label="action === 'photos' ? 'Agregar fotos del lugar' : 'Fotos del lugar (opcional)'"
          :limit="availablePlacePhotos" :disabled="working" />
      </template>
      <p v-if="decisionError" role="alert">{{ decisionError }}</p>
      <div class="controls">
        <button v-if="!readOnlyDetail" type="submit" :disabled="working || !action ||
          (selected.provider === 'support' && !evidencePhotos.length) || (action === 'photos' && !decisionPlacePhotos.length)">
          {{ action === 'photos' ? 'Guardar fotos' : 'Guardar decisión' }}
        </button>
        <button type="button" :disabled="working" @click="decisionDialog?.close()">{{ readOnlyDetail ? 'Cerrar' : 'Cancelar' }}</button>
      </div>
    </form>
    </dialog>
  </section>
</template>

<script setup lang="ts">
import { onBeforeUnmount, computed, nextTick, ref, watch, reactive, defineAsyncComponent } from 'vue'
import { useAuthStore } from '../stores/auth'
import { openStreetMapLink, placeMapEmbed, placePhotoUrl, type AddressMatch, type DatePlace } from '../services/datePlaces'
import PlacePhotoPicker from './places/PlacePhotoPicker.vue'

const PlacePinEditor = defineAsyncComponent(() => import('./places/PlacePinEditor.vue'))

type Section = 'places' | 'users' | 'verifications' | 'activity'
interface Row {
  _id: string
  name?: string
  email?: string
  action?: string
  user?: string
  role?: string
  status?: string
  category?: string
  documentType?: string
  evidenceExpiresAt?: string
  provider?: string
  providerStatus?: string
  verificationStatus?: string
  reportCount?: number
  supportReview?: { note: string; at?: string }
  decidedAt?: string
  address?: string
  hours?: string
  location?: { coordinates: [number, number] }
  photos?: string[]
  actor?: string
  note?: string
  createdAt?: string
  at?: string
}
const props = defineProps<{ section: Section }>()
const auth = useAuthStore()
const api = (import.meta.env.VITE_API_URL ?? 'http://localhost:3000/api').replace(/\/$/, '')
const titles = { places: 'Lugares', users: 'Usuarios', verifications: 'Verificaciones', activity: 'Registro de actividad' }
const labels: Record<string, string> = { pending: 'Pendiente', approved: 'Aprobado', rejected: 'Rechazado', removed: 'Retirado', expired: 'Vencido', active: 'Activa', watch: 'En observación', suspended: 'Suspendida' }
const filters = {
  places: { pending: labels.pending, approved: labels.approved, rejected: labels.rejected, removed: labels.removed },
  users: { active: labels.active, watch: labels.watch, suspended: labels.suspended },
  verifications: { pending: labels.pending, approved: labels.approved, rejected: labels.rejected, expired: labels.expired },
  activity: { reports: 'Reportes', places: 'Lugares', users: 'Usuarios', verifications: 'Verificaciones' },
}
const rows = ref<Row[]>([])
const selected = ref<Row | null>(null)
const decisionDialog = ref<HTMLDialogElement | null>(null)
const search = ref('')
const draftStatus = ref('')
const applied = ref({ q: '', status: '' })
const page = ref(1)
const nextPage = ref<number | null>(null)
const reload = ref(0)
const loading = ref(false)
const working = ref(false)
const error = ref('')
const decisionError = ref('')
const action = ref('')
const note = ref('')
const days = ref(7)
const admin = computed(() => auth.user?.role === 'admin')
const canInvite = computed(() => admin.value || auth.user?.canInviteSupport === true)
const inviteEmail = ref('')
const inviteFeedback = ref('')
const inviteFailed = ref(false)
const sendingInvite = ref(false)

async function sendSupportInvite() {
  if (sendingInvite.value || !inviteEmail.value) return
  sendingInvite.value = true
  inviteFailed.value = false
  inviteFeedback.value = ''
  try {
    const response = await request('support-invitations', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: inviteEmail.value }),
    })
    const result = await response.json()
    inviteFeedback.value = result.message
    inviteEmail.value = ''
  } catch (cause) {
    inviteFailed.value = true
    inviteFeedback.value = cause instanceof Error ? cause.message : 'No pudimos enviar la invitación.'
  } finally {
    sendingInvite.value = false
  }
}

const roleAction = computed(() => ['grant', 'revoke'].includes(action.value))
const actions = computed((): Record<string, string> => {
  if (props.section === 'places') {
    if (selected.value?.status === 'approved') {
      return availablePlacePhotos.value ? { photos: 'Agregar fotos', removed: 'Quitar del catálogo' } : { removed: 'Quitar del catálogo' }
    }
    if (selected.value?.status === 'removed') return { approved: 'Restaurar en el catálogo' }
    return { approved: 'Aprobar y publicar', rejected: 'Rechazar' }
  }
  if (props.section === 'verifications') return selected.value?.provider === 'support'
    ? { approved: 'Aprobar identidad', rejected: 'Rechazar identidad' }
    : { review: 'Registrar revisión' }
  if (selected.value?.role === 'moderator') return { revoke: 'Retirar rol de Soporte' }
  return { warn: 'Registrar advertencia', watch: 'Poner en observación', suspend: 'Suspender temporalmente',
    restore: 'Restaurar cuenta', ...(admin.value ? { ban: 'Bloquear permanentemente', grant: 'Asignar rol de Soporte' } : {}) }
})

function hasEvidence(row: Row) {
  return !!row.evidenceExpiresAt && Date.parse(row.evidenceExpiresAt) > Date.now()
}

const readOnlyPlace = computed(() => props.section === 'places' && !!selected.value && !canEdit(selected.value))
const readOnlyDetail = computed(() => readOnlyVerification.value || readOnlyPlace.value)
function remainingPlacePhotos(row: Row) {
  return Math.max(0, 3 - (row.photos?.length ?? 0))
}
const availablePlacePhotos = computed(() => selected.value ? remainingPlacePhotos(selected.value) : 0)
const readOnlyVerification = computed(() => props.section === 'verifications' && !!selected.value && !canEdit(selected.value))

function canEdit(row: Row) {
  if (props.section === 'places') return ['pending', 'approved', 'removed'].includes(row.status ?? '')
  if (props.section === 'verifications') return !row.supportReview && (row.provider !== 'support' || (row.status === 'pending' && !!row.email && hasEvidence(row)))
  return props.section === 'users' && (row.role === 'user' || (admin.value && row.role === 'moderator'))
}

function formatDate(value?: string) {
  return value ? new Date(value).toLocaleString('es-MX') : ''
}

async function request(path: string, options: RequestInit = {}) {
  if (!auth.token) throw new Error('Inicia sesión para usar Soporte.')
  const response = await fetch(api + '/moderation/' + path, {
    ...options, headers: { Authorization: 'Bearer ' + auth.token, ...options.headers },
  })
  if (!response.ok) {
    const result = await response.json().catch(() => null)
    throw new Error(result?.message ?? 'No pudimos completar la operación.')
  }
  return response
}

const placeDialog = ref<HTMLDialogElement | null>(null)
const placeDraft = reactive({ name: '', address: '', category: 'cafe' as DatePlace['category'] })
const placeMatches = ref<AddressMatch[]>([])
const placePin = ref<AddressMatch | null>(null)
const selectedPlaceMatch = ref<AddressMatch | null>(null)
const editingPlacePin = ref(false)
const placeBusy = ref(false)
const placeError = ref('')
const placeMessage = ref('')
const newPlacePhotos = ref<File[]>([])
const decisionPlacePhotos = ref<File[]>([])

function placeForm(details: Record<string, string | number>, files: File[]) {
  const body = new FormData()
  for (const [key, value] of Object.entries(details)) body.set(key, String(value))
  for (const file of files) body.append('photos', file)
  return body
}
const jsonHeaders = { 'Content-Type': 'application/json' }

watch(() => placeDraft.address, () => {
  placeMatches.value = []
  placePin.value = null
  selectedPlaceMatch.value = null
  editingPlacePin.value = false
  placeError.value = ''
})

function blockBusyPlace(event: Event) {
  if (placeBusy.value) event.preventDefault()
}

function selectPlace(match: AddressMatch) {
  selectedPlaceMatch.value = match
  placePin.value = { ...match }
}

function adjustPlacePin([longitude, latitude]: [number, number]) {
  if (!placePin.value) return
  Object.assign(placePin.value, { longitude, latitude })
  editingPlacePin.value = false
}

async function lookupPlace() {
  if (placeBusy.value || placeDraft.address.length < 5) return
  placeBusy.value = true
  placeError.value = ''
  try {
    const response = await request('places/address-search', {
      method: 'POST', headers: jsonHeaders, body: JSON.stringify({ address: placeDraft.address }),
    })
    const data = await response.json() as { results: AddressMatch[] }
    placeMatches.value = data.results
    if (data.results.length === 1) placePin.value = data.results[0] ?? null
    if (!data.results.length) placeError.value = 'No encontramos la dirección. Prueba con calle, número y ciudad.'
  } catch (cause) {
    placeError.value = cause instanceof Error ? cause.message : 'No pudimos buscar la dirección.'
  } finally {
    placeBusy.value = false
  }
}

async function publishPlace() {
  if (!placePin.value || placeBusy.value || editingPlacePin.value) return
  placeBusy.value = true
  placeError.value = ''
  placeMessage.value = ''
  try {
    const { longitude, latitude } = placePin.value
    await request('places', {
      method: 'POST', body: placeForm({ ...placeDraft, longitude, latitude }, newPlacePhotos.value),
    })
    placeMessage.value = `${placeDraft.name} ya está en el catálogo.`
    Object.assign(placeDraft, { name: '', address: '', category: 'cafe' })
    newPlacePhotos.value = []
    placeDialog.value?.close()
    reload.value++
  } catch (cause) {
    placeError.value = cause instanceof Error ? cause.message : 'No pudimos publicar el lugar.'
  } finally {
    placeBusy.value = false
  }
}

function params(number: number) {
  const query = new URLSearchParams({ page: String(number) })
  if (applied.value.status) query.set(props.section === 'activity' ? 'category' : 'status', applied.value.status)
  if (applied.value.q && props.section !== 'activity') query.set('q', applied.value.q)
  return query
}

function filter() {
  applied.value = { q: search.value, status: draftStatus.value }
  page.value = 1
}

watch([page, applied, reload, () => auth.token], async (_, __, onCleanup) => {
  const controller = new AbortController()
  onCleanup(() => controller.abort())
  error.value = ''
  loading.value = true
  try {
    const response = await request(props.section + '?' + params(page.value), { signal: controller.signal })
    const data = await response.json()
    if (!controller.signal.aborted) {
      rows.value = data.items
      nextPage.value = data.nextPage
    }
  } catch (cause) {
    if (!controller.signal.aborted) {
      rows.value = []
      nextPage.value = null
      error.value = cause instanceof Error ? cause.message : 'No pudimos cargar los registros.'
    }
  } finally {
    if (!controller.signal.aborted) loading.value = false
  }
}, { immediate: true })

const evidencePhotos = ref<{ label: string; url: string }[]>([])
const loadingEvidence = ref(false)
let evidenceRequest: AbortController | undefined

function clearEvidence() {
  evidenceRequest?.abort()
  evidenceRequest = undefined
  evidencePhotos.value.forEach(({ url }) => URL.revokeObjectURL(url))
  evidencePhotos.value = []
  loadingEvidence.value = false
}

function closeDecision() {
  clearEvidence()
  selected.value = null
}

onBeforeUnmount(clearEvidence)

async function loadEvidence(row: Row) {
  const controller = new AbortController()
  evidenceRequest = controller
  loadingEvidence.value = true
  const labels = { front: 'Frente del documento', back: 'Reverso del documento', selfie: 'Selfie' }
  const slots = row.documentType === 'passport' ? ['front', 'selfie'] as const : ['front', 'back', 'selfie'] as const
  try {
    const photos = await Promise.all(slots.map(async (slot) => {
      const response = await fetch(api + '/moderation/verifications/' + encodeURIComponent(row._id) + '/evidence/' + slot, {
        headers: { Authorization: 'Bearer ' + auth.token },
        signal: controller.signal,
      })
      if (!response.ok) throw new Error('Las fotos no están disponibles.')
      return { label: labels[slot], image: await response.blob() }
    }))
    if (!controller.signal.aborted) {
      evidencePhotos.value = photos.map(({ label, image }) => ({ label, url: URL.createObjectURL(image) }))
    }
  } catch {
    if (!controller.signal.aborted) decisionError.value = 'No pudimos abrir todas las fotos de la solicitud.'
  } finally {
    if (!controller.signal.aborted) loadingEvidence.value = false
  }
}

async function edit(row: Row, initialAction?: string) {
  clearEvidence()
  selected.value = row
  decisionPlacePhotos.value = []
  action.value = initialAction ?? (row.provider === 'support' ? '' : Object.keys(actions.value)[0] ?? '')
  note.value = ''
  days.value = 7
  decisionError.value = ''
  await nextTick()
  decisionDialog.value?.showModal()
  if (props.section === 'verifications' && row.provider === 'support' && hasEvidence(row)) void loadEvidence(row)
}

function cancelDecision(event: Event) {
  if (working.value) event.preventDefault()
}

async function save() {
  if (!selected.value || working.value || !action.value || readOnlyDetail.value) return
  working.value = true
  decisionError.value = ''
  try {
    let path = props.section + '/' + encodeURIComponent(selected.value._id)
    if (props.section === 'places' && action.value === 'photos') {
      if (!decisionPlacePhotos.value.length) return
      await request(path + '/photos', { method: 'POST', body: placeForm({}, decisionPlacePhotos.value) })
      placeMessage.value = 'Fotos agregadas al lugar.'
      decisionDialog.value?.close()
      reload.value++
      return
    }
    let body: object
    if (roleAction.value) {
      path += '/role'
      body = { role: action.value === 'grant' ? 'moderator' : 'user' }
    } else if (props.section === 'places') {
      body = { status: action.value, reason: note.value }
    } else if (props.section === 'verifications') {
      path += '/review'
      body = { note: note.value, ...(selected.value.provider === 'support' ? { status: action.value } : {}) }
    } else {
      path += '/status'
      body = { action: action.value, reason: note.value, ...(action.value === 'suspend' ? { days: days.value } : {}) }
    }
    if (props.section === 'places' && action.value === 'approved' && decisionPlacePhotos.value.length) {
      await request(path, { method: 'PATCH', body: placeForm({ status: action.value, reason: note.value }, decisionPlacePhotos.value) })
    } else {
      await request(path, { method: 'PATCH', body: JSON.stringify(body), headers: jsonHeaders })
    }
    if (props.section === 'places' && (action.value === 'removed' || selected.value.status === 'removed')) {
      placeMessage.value = action.value === 'removed' ? 'Lugar retirado del catálogo.' : 'Lugar restaurado en el catálogo.'
    }
    decisionDialog.value?.close()
    reload.value++
  } catch (cause) {
    decisionError.value = cause instanceof Error ? cause.message : 'No pudimos guardar la decisión.'
  } finally {
    working.value = false
  }
}

async function exportCsv() {
  working.value = true
  error.value = ''
  try {
    const filtersAtStart = params(1)
    const parts: string[] = []
    let number = 1
    for (;;) {
      const query = new URLSearchParams(filtersAtStart)
      query.set('page', String(number))
      query.set('format', 'csv')
      const response = await request('activity?' + query)
      const csv = await response.text()
      parts.push(number === 1 ? csv : csv.slice(csv.indexOf('\n') + 1))
      const next = Number(response.headers.get('X-Next-Page'))
      if (next <= number || !Number.isSafeInteger(next)) break
      number = next
    }
    const url = URL.createObjectURL(new Blob(parts, { type: 'text/csv;charset=utf-8' }))
    const link = document.createElement('a')
    link.href = url
    link.download = 'actividad-soporte.csv'
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 0)
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : 'No pudimos exportar la actividad.'
  } finally {
    working.value = false
  }
}
</script>

<style scoped>
.invite-form { padding: 16px; margin-bottom: 16px; border: 1px solid var(--rm-border); border-radius: 14px; }
.invite-form p { flex-basis: 100%; margin: 0; }
.invite-form [role='alert'] { color: var(--rm-accent); }

.operations { display: grid; gap: 18px; min-width: 0; }
h1, h2 { font-family: var(--font-heading); }
h1 { font-size: 44px; }
.controls { display: flex; align-items: end; flex-wrap: wrap; gap: 10px; }
label { display: grid; gap: 4px; }
input, select, textarea, button { color: inherit; font: inherit; border: 1px solid var(--rm-border); border-radius: 10px; padding: 8px 12px; background: white; }
button { cursor: pointer; }
button:disabled { opacity: .5; }
ul { list-style: none; display: grid; gap: 8px; }
li { padding: 14px; border: 1px solid var(--rm-border); border-radius: 14px; overflow-wrap: anywhere; }
li { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 10px; }
li p, time { color: var(--rm-text-muted); }
dialog {
  margin: auto;
  width: min(460px, calc(100% - 32px));
  max-height: calc(100dvh - 32px);
  padding: 20px;
  border: 1px solid var(--rm-border);
  border-radius: 18px;
  color: var(--rm-text);
}
.place-dialog { width: min(620px, calc(100% - 32px)); }
.place-fields { display: grid; gap: 10px; min-width: 0; padding: 0; margin: 0; border: 0; }
.place-fields input:not([type='radio']) { width: 100%; min-width: 0; }
.place-fields legend { margin-bottom: 8px; }
.place-fields .place-match { grid-template-columns: auto minmax(0, 1fr); align-items: start; padding: 8px; border: 1px solid var(--rm-border); border-radius: 10px; }
.place-map { height: min(400px, 55dvh); }
.place-details { display: grid; gap: 8px; }
.place-map-preview { width: 100%; height: min(260px, 36dvh); display: block; border: 1px solid var(--rm-border); border-radius: 12px; }
.place-photo-list { display: flex; flex-wrap: wrap; gap: 8px; }
.place-photo-list img { display: block; width: 82px; height: 62px; object-fit: cover; border-radius: 8px; }
.publish { background: var(--rm-accent); color: white; border-color: transparent; }
dialog::backdrop { background: #14121470; }
.decision { display: grid; gap: 14px; overflow-wrap:anywhere; }
.decision select, .decision textarea { width: 100%; min-width: 0; }
.decision textarea { resize: vertical; min-height: 80px; }
.decision button[type='submit'] { background: var(--rm-accent); color: white; border-color: transparent; }
.filter-select { position: relative; display: grid; min-width: 0; }
.filter-select select { padding-right: 38px; background: white; }
.filter-select img { position: absolute; top: 50%; right: 14px; transform: translateY(-50%); width: 14px; height: 14px; pointer-events: none; }
select { appearance: none; padding-right: 32px; background: white url('../assets/support/chevron-down.svg') right 12px center / 12px no-repeat; }
[role='alert'] { color: var(--rm-accent-dark); }
.empty-state { padding:20px; border:1px dashed var(--rm-border); border-radius:14px; text-align:center; color:var(--rm-text-muted); }

@media (max-width: 820px) {
  .operations { gap:14px; }
  h1 { font-size:30px; line-height:1.15; font-weight:var(--rm-weight-medium); }
  form.controls { display:grid; grid-template-columns:minmax(0,1fr) minmax(0,1fr); }
  form.controls label { min-width:0; }
  form.controls input, form.controls select { width:100%; min-width:0; min-height:44px; }
  form.controls button { min-height:44px; }
}
.verification-details { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 2fr); gap: 8px 14px; }
.verification-details dt { color: var(--rm-text-secondary); }
.verification-details dd { overflow-wrap: anywhere; }
</style>
