<template>
  <div class="places-page">
    <section class="places-list" aria-labelledby="places-title">
      <h1 id="places-title">Lugares para tu cita</h1>
      <label class="search">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">
          <circle cx="10.5" cy="10.5" r="6.5" /><path d="m15.5 15.5 4 4" />
        </svg>
        <input v-model="query" type="search" placeholder="Buscar lugares" aria-label="Buscar lugares" />
      </label>
      <div class="filters" role="group" aria-label="Filtrar por tipo de lugar">
        <button v-for="filter in filters" :key="filter.key" type="button" class="chip"
          :aria-pressed="category === filter.key" @click="category = filter.key">
          {{ filter.label }}
        </button>
      </div>

      <h2>Sugeridos cerca de ti</h2>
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
          <button type="button" class="row" :aria-pressed="place.id === selected?.id" @click="selectedId = place.id">
            <span class="row-icon" aria-hidden="true"><CategoryIcon :category="place.category" :size="20" /></span>
            <span class="row-text">
              <strong>{{ place.name }}</strong>
              <small><span>{{ categoryLabels[place.category] }}</span><template v-if="'distanceKm' in place"> · a {{ place.distanceKm }} km</template></small>
            </span>
          </button>
        </li>
      </ul>
    </section>

    <section class="places-preview" :class="{ 'with-google-map': mapUrl }" aria-label="Ubicación del lugar">
      <PlacesMap v-if="useMocks && demoResults.length" class="demo-map" :places="demoResults"
        :selected-id="selected?.id ?? null" @select="selectedId = $event" />
      <iframe v-else-if="mapUrl" class="google-map" :src="mapUrl"
        title="Ubicación del lugar en Google Maps"
        referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>

      <article v-if="selected" class="preview-card">
        <h2>{{ selected.name }}</h2>
        <p v-if="selected.address">{{ selected.address }}</p>
        <div class="actions">
          <router-link class="chip" :to="{ path: '/cita/nueva', query: { lugar: selected.id, categoria: selected.category } }">
            Invitar aquí
          </router-link>
          <a class="chip" :href="mapsUrl(selected)" target="_blank" rel="noopener">Ver en Google Maps</a>
        </div>
      </article>
      <p v-else class="preview-card preview-status" role="status">
        {{ loading ? 'Buscando lugares cercanos…' : 'El mapa no está disponible por ahora.' }}
      </p>
    </section>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import PlacesMap from '../components/places/PlacesMap.vue'
import CategoryIcon from '../components/places/CategoryIcon.vue'
import { places, categoryLabels } from '../types/places'
import type { PlaceCategory } from '../types/places'
import { useAuthStore } from '../stores/auth'
import { loadDatePlaces, type DatePlace } from '../services/datePlaces'

const useMocks = import.meta.env.VITE_USE_MOCKS === 'true'
const auth = useAuthStore()


const category = ref<PlaceCategory | 'all'>(useMocks ? 'all' : 'cafe')
const nearby = ref<DatePlace[]>([])
const loading = ref(false)
const error = ref('')
const attempt = ref(0)
const query = ref('')
const selectedId = ref<string | null>(null)

watch([category, () => auth.token, attempt], async ([selectedCategory, token], _, onCleanup) => {
  if (useMocks || selectedCategory === 'all' || selectedCategory === 'museo') return
  nearby.value = []
  error.value = ''
  loading.value = !!token
  if (!token) return

  const controller = new AbortController()
  onCleanup(() => controller.abort())
  try {
    const places = await loadDatePlaces(token, selectedCategory, controller.signal)
    if (!controller.signal.aborted) nearby.value = places
  } catch (cause) {
    if (!controller.signal.aborted) error.value = cause instanceof Error ? cause.message : 'No pudimos consultar lugares.'
  } finally {
    if (!controller.signal.aborted) loading.value = false
  }
}, { immediate: true })

const filters: { key: PlaceCategory | 'all'; label: string }[] = [
  ...(useMocks ? [{ key: 'all' as const, label: 'Todos' }] : []),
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
const results = computed(() => useMocks ? demoResults.value : nearby.value.filter(matchesQuery))
const selected = computed(() => results.value.find((place) => place.id === selectedId.value) ?? results.value[0])

const mapsEmbedKey = import.meta.env.VITE_GOOGLE_MAPS_EMBED_KEY?.trim()
const mapUrl = computed(() => {
  if (useMocks || !mapsEmbedKey || !selected.value) return null

  const params = new URLSearchParams({
    key: mapsEmbedKey,
    q: `place_id:${selected.value.id}`,
    language: 'es',
  })
  return `https://www.google.com/maps/embed/v1/place?${params}`
})

const mapsUrl = (place: { name: string; address: string }) =>
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${place.name} ${place.address}`)}`
</script>

<style scoped>
.places-page {
  display: grid;
  grid-template-columns: minmax(290px, 38%) minmax(0, 1fr);
  min-height: 100dvh;
}
.places-list { padding: 32px clamp(16px, 2.3vw, 36px); }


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
.google-map, .demo-map {
  position: absolute;
  inset: 0;
  z-index: -1;
  width: 100%;
  height: 100%;
}
.demo-map { border: 0; border-radius: 0; }
.with-google-map { grid-template-rows: minmax(200px, 1fr) auto; padding: 0; }
.google-map { position: static; z-index: auto; border: 0; }
.with-google-map .preview-card {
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

@media (max-width: 900px) {
  .places-page { grid-template-columns: minmax(0, 1fr); min-height: auto; }
  .places-preview { position: relative; height: 340px; min-height: 0; padding: 16px; }
  .places-preview.with-google-map { height: 400px; padding: 0; }
}
</style>
