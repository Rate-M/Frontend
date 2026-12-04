<template>
  <div class="places-page">
    <section class="places-list" aria-labelledby="places-title">
      <h1 id="places-title">Lugares para tu cita</h1>
      <div v-if="!useMocks" class="filters" role="group" aria-label="Zona de búsqueda">
        <button type="button" class="chip" :aria-pressed="scope === 'catalog'" @click="scope = 'catalog'">Todo el catálogo</button>
        <button type="button" class="chip" :aria-pressed="scope === 'nearby'" @click="scope = 'nearby'">Cerca de mí</button>
      </div>
      <label class="search">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">
          <circle cx="10.5" cy="10.5" r="6.5" /><path d="m15.5 15.5 4 4" />
        </svg>
        <input v-model="query" type="search" placeholder="Buscar por nombre, dirección o ciudad" aria-label="Buscar lugares" maxlength="100" />
      </label>
      <div class="filters" role="group" aria-label="Filtrar por tipo de lugar">
        <button v-for="filter in filters" :key="filter.key" type="button" class="chip"
          :aria-pressed="category === filter.key" @click="category = filter.key">
          {{ filter.label }}
        </button>
      </div>

      <h2>{{ useMocks || scope === 'nearby' ? 'Sugeridos cerca de ti' : 'Lugares del catálogo' }}</h2>
      <p v-if="loading" class="notice" role="status">Buscando lugares…</p>
      <div v-else-if="error" class="notice" role="status">
        <strong>No pudimos cargar los lugares</strong>
        <p>{{ error }}</p>
        <button type="button" class="chip" @click="attempt++">Reintentar</button>
      </div>
      <p v-else-if="!results.length" class="notice" role="status">
        {{ query.trim() ? 'No hay resultados para esta búsqueda.' : 'No encontramos lugares en esta categoría.' }}
      </p>
      <ul v-else class="results">
        <li v-for="place in results" :key="place.id">
          <button type="button" class="row" :aria-pressed="place.id === selected?.id" @click="selectPlace(place.id)">
            <span class="row-icon" aria-hidden="true"><CategoryIcon :category="place.category" :size="20" /></span>
            <span class="row-text">
              <strong>{{ place.name }}</strong>
              <small><span>{{ categoryLabels[place.category] }}</span><template v-if="'distanceKm' in place"> · a {{ place.distanceKm }} km</template></small>
              <small v-if="place.address">{{ place.address }}</small>
            </span>
          </button>
        </li>
      </ul>
      <button v-if="!loading && nextCursor" type="button" class="chip" :disabled="paging || catalogQuery !== query.trim()" @click="loadMore">
        {{ paging ? 'Cargando…' : 'Ver más lugares' }}
      </button>
      <p v-if="pageError" class="notice" role="alert">{{ pageError }}</p>
      <router-link v-if="!useMocks && !loading && !results.length" class="chip manual-place" to="/cita/nueva">
        Elegir un lugar manualmente
      </router-link>
      <details v-if="!useMocks && auth.token" class="propose">
        <summary>Proponer un lugar</summary>
        <form @submit.prevent="selectedAddress ? submitProposal() : lookUpAddress()">
          <label>Nombre <input v-model.trim="proposal.name" required maxlength="100" :disabled="searchingAddress || sending" /></label>
          <label>Dirección
            <input v-model.trim="proposal.address" required minlength="5" maxlength="200"
              placeholder="Calle y número, ciudad" :disabled="searchingAddress || sending" />
          </label>
          <label>Categoría
            <select v-model="proposal.category">
              <option value="cafe">Café</option>
              <option value="restaurante">Restaurante</option>
              <option value="parque">Parque</option>
            </select>
          </label>
          <button v-if="!addressMatches.length" class="chip" :disabled="searchingAddress">
            {{ searchingAddress ? 'Buscando…' : 'Buscar dirección' }}
          </button>
          <fieldset v-if="addressMatches.length > 1" class="address-options">
            <legend>Selecciona la dirección</legend>
            <label v-for="match in addressMatches" :key="match.longitude + ':' + match.latitude" class="address-option">
              <input v-model="selectedAddress" type="radio" name="proposal-address" :value="match" :disabled="sending" />
              <span>{{ match.label }}</span>
            </label>
          </fieldset>
          <div v-if="selectedAddress" class="address-match">
            <strong>Ubicación encontrada</strong>
            <p>{{ selectedAddress.label }}</p>
            <a :href="openStreetMapLink([selectedAddress.longitude, selectedAddress.latitude])"
              target="_blank" rel="noopener">Ver punto en el mapa</a>
            <button v-if="!editingPin" type="button" class="chip adjust-pin" :disabled="sending" ref="adjustPinButton" @click="openPinEditor">
              Ajustar marcador
            </button>
          </div>
          <small v-if="addressMatches.length">Datos de <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a></small>
          <button v-if="selectedAddress && !editingPin" class="chip" :disabled="sending">Enviar a Soporte</button>
        </form>
        <p v-if="proposalMessage" role="status">{{ proposalMessage }}</p>
      </details>
    </section>

    <section ref="preview" class="places-preview" :class="{ 'with-map': mapUrl, 'editing-pin': editingPin }" aria-label="Ubicación del lugar">
      <template v-if="editingPin && selectedAddress">
        <PlacePinEditor :coordinates="[selectedAddress.longitude, selectedAddress.latitude]"
          @confirm="confirmPin" @cancel="closePinEditor" />
      </template>
      <template v-else>
        <PlacesMap v-if="useMocks && demoResults.length" class="demo-map" :places="demoResults"
          :selected-id="selected?.id ?? null" @select="selectedId = $event" />
        <iframe v-else-if="mapUrl" class="osm-map" :src="mapUrl" loading="lazy"
          title="Ubicación del lugar en OpenStreetMap"
          referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>

        <article v-if="selected" class="preview-card">
          <h2>{{ selected.name }}</h2>
          <p v-if="selected.address">{{ selected.address }}</p>
          <div v-if="'photos' in selected && selected.photos.length" class="place-photos" aria-label="Fotos del lugar">
            <a v-for="(photo, index) in selected.photos" :key="photo" :href="photo" target="_blank" rel="noopener">
              <img :src="photo" :alt="'Foto ' + (index + 1) + ' de ' + selected.name" loading="lazy" />
            </a>
          </div>
          <div class="actions">
            <router-link class="chip" :to="{ path: '/cita/nueva', query: { lugar: selected.id, categoria: selected.category } }">
              Invitar aquí
            </router-link>
            <a v-if="'coordinates' in selected" class="chip" :href="openStreetMapLink(selected.coordinates)" target="_blank" rel="noopener">Abrir en OpenStreetMap</a>
          </div>
        </article>
        <p v-else-if="!mapUrl" class="preview-card preview-status" role="status">
          {{ loading ? 'Buscando lugares…' : 'Selecciona un lugar para verlo en el mapa.' }}
        </p>
      </template>
    </section>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, watch, defineAsyncComponent, nextTick } from 'vue'
import PlacesMap from '../components/places/PlacesMap.vue'
import CategoryIcon from '../components/places/CategoryIcon.vue'
import { places, categoryLabels } from '../types/places'
import type { PlaceCategory } from '../types/places'
import { useAuthStore } from '../stores/auth'
import { loadDatePlaceArea, loadPlaceCatalog, openStreetMapLink, placeMapEmbed, proposeDatePlace, searchPlaceAddress, type AddressMatch, type DatePlace } from '../services/datePlaces'

const PlacePinEditor = defineAsyncComponent(() => import('../components/places/PlacePinEditor.vue'))

const useMocks = import.meta.env.VITE_USE_MOCKS === 'true'
const auth = useAuthStore()


const scope = ref<'catalog' | 'nearby'>('catalog')
const category = ref<PlaceCategory | 'all'>('all')
const loadedPlaces = ref<DatePlace[]>([])
const areaCenter = ref<DatePlace['coordinates'] | null>(null)
const loading = ref(false)
const paging = ref(false)
const error = ref('')
const pageError = ref('')
const attempt = ref(0)
const query = ref('')
const catalogQuery = ref('')
const nextCursor = ref<string | null>(null)
const selectedId = ref<string | null>(null)
let activeRequest: AbortController | undefined

watch(query, (value, _, onCleanup) => {
  const timeout = setTimeout(() => { catalogQuery.value = value.trim() }, 250)
  onCleanup(() => clearTimeout(timeout))
})

watch([scope, category, () => auth.token, attempt, () => scope.value === 'catalog' ? catalogQuery.value : ''],
  async ([selectedScope, selectedCategory, token, , search], _, onCleanup) => {
    if (useMocks || selectedCategory === 'museo') return
    loadedPlaces.value = []
    areaCenter.value = null
    selectedId.value = null
    nextCursor.value = null
    error.value = pageError.value = ''
    paging.value = false
    loading.value = !!token
    if (!token) return

    const controller = new AbortController()
    activeRequest = controller
    onCleanup(() => controller.abort())
    try {
      if (selectedScope === 'catalog') {
        const page = await loadPlaceCatalog(token, selectedCategory, search, controller.signal)
        if (controller.signal.aborted) return
        loadedPlaces.value = page.places
        nextCursor.value = page.nextCursor
      } else {
        const area = await loadDatePlaceArea(token, selectedCategory, controller.signal)
        if (controller.signal.aborted) return
        loadedPlaces.value = area.places
        areaCenter.value = area.coordinates
      }
    } catch (cause) {
      if (!controller.signal.aborted) error.value = cause instanceof Error ? cause.message : 'No pudimos consultar lugares.'
    } finally {
      if (!controller.signal.aborted) loading.value = false
    }
  }, { immediate: true })

async function loadMore() {
  const cursor = nextCursor.value
  const token = auth.token
  const controller = activeRequest
  if (!cursor || !token || !controller || paging.value || scope.value !== 'catalog' || category.value === 'museo') return
  paging.value = true
  pageError.value = ''
  try {
    const page = await loadPlaceCatalog(token, category.value, catalogQuery.value, controller.signal, cursor)
    if (controller.signal.aborted) return
    loadedPlaces.value.push(...page.places)
    nextCursor.value = page.nextCursor
  } catch (cause) {
    if (!controller.signal.aborted) pageError.value = cause instanceof Error ? cause.message : 'No pudimos cargar más lugares.'
  } finally {
    if (!controller.signal.aborted) paging.value = false
  }
}

const filters: { key: PlaceCategory | 'all'; label: string }[] = [
  { key: 'all', label: 'Todos' },
  { key: 'cafe', label: 'Café' },
  { key: 'restaurante', label: 'Restaurante' },
  { key: 'parque', label: 'Parque' },
  ...(useMocks ? [{ key: 'museo' as const, label: categoryLabels.museo }] : []),
]

const searchText = (value: string) => value.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()
const matchesQuery = (place: { name: string; address: string }) =>
  searchText(place.name + ' ' + place.address).includes(searchText(query.value.trim()))

const demoResults = computed(() => places
  .filter((place) => (category.value === 'all' || place.category === category.value) && matchesQuery(place))
  .sort((a, b) => a.distanceKm - b.distanceKm))
const results = computed(() => useMocks ? demoResults.value : scope.value === 'catalog' ? loadedPlaces.value : loadedPlaces.value.filter(matchesQuery))
const selected = computed(() => results.value.find((place) => place.id === selectedId.value) ?? results.value[0])

const mapUrl = computed(() => {
  if (useMocks) return null
  const address = selectedAddress.value
  const place = selected.value
  const marker: DatePlace['coordinates'] | null = address ? [address.longitude, address.latitude]
    : place && 'coordinates' in place ? place.coordinates : null
  const center = marker ?? areaCenter.value
  if (!center) return null
  const longitude = marker ? center[0] : Math.round(center[0] * 100) / 100
  const latitude = marker ? center[1] : Math.round(center[1] * 100) / 100
  return placeMapEmbed([longitude, latitude], !!marker)
})

const proposal = reactive({
  name: '', address: '', category: 'cafe' as DatePlace['category'],
})
const proposalMessage = ref('')
const sending = ref(false)

const searchingAddress = ref(false)
const addressMatches = ref<AddressMatch[]>([])
const selectedAddress = ref<AddressMatch | null>(null)
const editingPin = ref(false)
const preview = ref<HTMLElement | null>(null)
const adjustPinButton = ref<HTMLButtonElement | null>(null)

async function selectPlace(id: string) {
  selectedId.value = id
  if (window.matchMedia('(max-width: 900px)').matches) {
    await nextTick()
    preview.value?.scrollIntoView({ block: 'start' })
  }
}

async function openPinEditor() {
  editingPin.value = true
  await nextTick()
  preview.value?.scrollIntoView({ block: 'nearest' })
}

async function closePinEditor() {
  editingPin.value = false
  await nextTick()
  adjustPinButton.value?.focus()
}

watch(selectedAddress, () => { editingPin.value = false })

function confirmPin([longitude, latitude]: [number, number]) {
  if (!selectedAddress.value) return
  selectedAddress.value = { ...selectedAddress.value, longitude, latitude }
  void closePinEditor()
  proposalMessage.value = 'Marcador ajustado. Puedes enviar el lugar a Soporte.'
}

watch([() => proposal.address, () => proposal.name], () => {
  addressMatches.value = []
  selectedAddress.value = null
})

async function lookUpAddress() {
  if (searchingAddress.value || !auth.token || proposal.address.length < 5) return
  searchingAddress.value = true
  proposalMessage.value = ''
  try {
    addressMatches.value = await searchPlaceAddress(auth.token, proposal.address)
    if (!addressMatches.value.length && proposal.name) {
      const segments = proposal.address.split(',').map((part) => part.trim())
      const postalCity = segments.find((part) => /^\d{5}\s+\p{L}/u.test(part))
      const city = postalCity?.replace(/^\d{5}\s+/, '') ?? (segments.length === 2 ? segments[1] : '')
      if (city) {
        const businessName = searchText(proposal.name)
        const matches = await searchPlaceAddress(auth.token, `${proposal.name}, ${city}`)
        addressMatches.value = matches.filter((match) => searchText(match.label.split(',')[0] ?? '').includes(businessName))
        if (addressMatches.value.length) proposalMessage.value = 'Encontramos el lugar por nombre. Confirma el punto en el mapa antes de enviarlo.'
      }
    }
    if (addressMatches.value.length === 1) selectedAddress.value = addressMatches.value[0] ?? null
    if (!addressMatches.value.length) proposalMessage.value = 'No encontramos esa dirección. Revisa que estén el nombre del lugar, la calle y la ciudad.'
  } catch (error) {
    proposalMessage.value = error instanceof Error ? error.message : 'No pudimos buscar esa dirección.'
  } finally {
    searchingAddress.value = false
  }
}

async function submitProposal() {
  const match = selectedAddress.value
  if (sending.value || editingPin.value || !auth.token || !match) return
  sending.value = true
  proposalMessage.value = ''
  try {
    await proposeDatePlace(auth.token, { ...proposal, latitude: match.latitude, longitude: match.longitude })
    Object.assign(proposal, { name: '', address: '' })
    proposalMessage.value = 'Lugar enviado. Aparecerá en el catálogo cuando Soporte lo apruebe.'
  } catch (error) {
    proposalMessage.value = error instanceof Error ? error.message : 'No pudimos enviar el lugar.'
  } finally {
    sending.value = false
  }
}
</script>

<style scoped>
.places-page {
  display: grid;
  grid-template-columns: minmax(290px, 38%) minmax(0, 1fr);
  min-height: 100dvh;
}
.places-list { min-width: 0; padding: 32px clamp(16px, 2.3vw, 36px); }


h1 {
  margin: 0 0 20px;
  font: var(--rm-weight-medium) clamp(28px, 2.7vw, 38px)/1.1 var(--font-heading);
}
.search {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 0 14px;
  border: 1px solid var(--rm-border);
  border-radius: 999px;
}
.search:focus-within { border-color: var(--rm-accent); }
.search svg { width: 18px; height: 18px; flex-shrink: 0; }
.search input {
  width: 100%;
  min-width: 0;
  height: 42px;
  border: 0;
  outline: 0;
  background: transparent;
  font: inherit;
  color: inherit;
}
.filters, .actions { display: flex; flex-wrap: wrap; gap: 8px; }
.filters { margin: 14px 0 22px; }
.chip {
  padding: 8px 13px;
  border-radius: 999px;
  border: 1px solid var(--rm-border);
  background: var(--rm-bg);
  font: inherit;
  font-size: 13px;
  color: var(--rm-text);
  cursor: pointer;
  text-decoration: none;
}
.chip[aria-pressed="true"], .actions a:first-child {
  background: var(--rm-text);
  border-color: var(--rm-text);
  color: white;
}
.places-list h2 {
  margin: 0 0 10px;
  font-size: 11px;
  font-weight: var(--rm-weight-strong);
  letter-spacing: .09em;
  text-transform: uppercase;
  color: var(--rm-text-secondary);
}
.results { display: grid; gap: 8px; list-style: none; margin: 0; padding: 0; }
.row {
  display: flex;
  align-items: center;
  width: 100%;
  gap: 12px;
  padding: 10px;
  border: 1px solid var(--rm-border);
  border-radius: 14px;
  background: var(--rm-bg);
  color: var(--rm-text);
  text-align: left;
  cursor: pointer;
}
.row:hover, .row[aria-pressed="true"] { border-color: var(--rm-accent); }
.row-icon {
  display: grid;
  place-items: center;
  width: 50px;
  height: 50px;
  flex-shrink: 0;
  border-radius: 10px;
  background: var(--rm-accent);
  color: white;
}
.row-text { display: grid; gap: 4px; min-width: 0; }
.row-text strong { font: var(--rm-weight-strong) 21px/1.1 var(--font-heading); overflow-wrap: anywhere; }
.row-text small { font: 12px var(--font-body); color: var(--rm-text-secondary); }
.row-text small span {
  display: inline-block;
  padding: 2px 7px;
  border-radius: 999px;
  border: 1px solid var(--rm-border);
  color: var(--rm-accent-dark);
}
.notice {
  padding: 18px;
  border: 1px solid var(--rm-border);
  border-radius: 14px;
  font-size: 14px;
  color: var(--rm-text-secondary);
}
.manual-place { display: inline-block; margin-top: 12px; }
.notice { margin: 0; }
.propose {
  margin-top: 20px;
  padding: 14px;
  border: 1px solid var(--rm-border);
  border-radius: 16px;
}
.address-match { padding: 12px; border: 1px solid var(--rm-border); border-radius: 12px; }
.adjust-pin { display: block; margin-top: 8px; }
.address-match p { margin: 4px 0; overflow-wrap: anywhere; }
.propose summary { cursor: pointer; }
.propose form, .propose label { display: grid; gap: 8px; min-width: 0; }
.propose form { margin-top: 14px; gap: 12px; }
.propose input:not([type="radio"]), .propose select {
  box-sizing: border-box;
  width: 100%;
  min-width: 0;
  padding: 9px 11px;
  border: 1px solid var(--rm-border);
  border-radius: 10px;
  background: var(--rm-bg);
  color: inherit;
  font: inherit;
}
.address-options { display: grid; gap: 8px; min-width: 0; margin: 0; padding: 0; border: 0; }
.address-options legend { margin-bottom: 8px; }
.propose .address-option {
  grid-template-columns: auto minmax(0, 1fr);
  align-items: start;
  padding: 10px;
  border: 1px solid var(--rm-border);
  border-radius: 10px;
  font-size: 13px;
  overflow-wrap: anywhere;
  cursor: pointer;
}
.address-option:has(input:checked) { border-color: var(--rm-accent); }
.address-option input { margin: 3px 0 0; accent-color: var(--rm-accent); }
.notice strong { color: var(--rm-text); }
.notice p { margin: 6px 0 12px; }
.places-preview {
  position: sticky;
  top: 0;
  display: grid;
  place-items: start start;
  background: #f6f4f2;
  height: 100dvh;
  min-height: 380px;
  padding: 24px;
  isolation: isolate;
  overflow: hidden;
}
.osm-map, .demo-map {
  position: absolute;
  inset: 0;
  z-index: -1;
  width: 100%;
  height: 100%;
}
.demo-map { border: 0; border-radius: 0; }
.with-map { grid-template-rows: minmax(0, 1fr) auto; padding: 0; }
.places-preview.editing-pin { display: block; padding: 0; }
.osm-map { position: static; z-index: auto; border: 0; }
.with-map .preview-card {
  width: 100%;
  max-width: none;
  border-radius: 0;
  box-shadow: none;
}
.preview-card {
  margin: 0;
  max-width: min(100%, 380px);
  padding: 18px;
  border-radius: 16px;
  background: var(--rm-bg);
  box-shadow: 0 2px 12px #0002;
}
.preview-card h2 { margin: 0; font: var(--rm-weight-strong) 26px var(--font-heading); }
.preview-card p { margin: 4px 0 0; color: var(--rm-text-secondary); font-size: 14px; }
.preview-status { font-size: 14px; color: var(--rm-text-secondary); }
.actions { margin-top: 12px; }
.place-photos { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 10px; }
.place-photos img { display: block; width: 82px; height: 62px; border-radius: 8px; object-fit: cover; }

@media (max-width: 900px) {
  .places-page { grid-template-columns: minmax(0, 1fr); min-height: auto; }
  .places-preview { position: relative; scroll-margin-top: 60px; height: 340px; min-height: 0; padding: 16px; }
  .places-preview.with-map { height: 400px; padding: 0; }
}
</style>
