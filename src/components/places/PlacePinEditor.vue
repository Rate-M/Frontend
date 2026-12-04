<template>
  <div class="pin-editor">
    <p>Arrastra el marcador, toca el punto exacto o mueve el mapa y usa su centro.</p>
    <div ref="canvas" class="pin-map" role="region" aria-label="Mapa para ajustar el marcador"></div>
    <div class="pin-actions">
      <button type="button" @click="useCenter">Usar centro del mapa</button>
      <button type="button" @click="emit('cancel')">Cancelar</button>
      <button type="button" class="confirm" @click="confirm">Confirmar ubicación</button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { icon, map, marker, tileLayer, type Map, type Marker, type LeafletMouseEvent } from 'leaflet'
import pinUrl from 'leaflet/dist/images/marker-icon.png'
import pinRetinaUrl from 'leaflet/dist/images/marker-icon-2x.png'
import 'leaflet/dist/leaflet.css'

const props = defineProps<{ coordinates: [number, number] }>()
const emit = defineEmits<{ confirm: [coordinates: [number, number]]; cancel: [] }>()
const canvas = ref<HTMLElement | null>(null)
let editor: Map | undefined
let pin: Marker | undefined

onMounted(() => {
  if (!canvas.value) return
  const [longitude, latitude] = props.coordinates
  editor = map(canvas.value, { scrollWheelZoom: false, worldCopyJump: true })
    .setView([latitude, longitude], 17)
  tileLayer(import.meta.env.VITE_MAP_TILES_URL || 'https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
  }).addTo(editor)
  pin = marker([latitude, longitude], {
    draggable: true,
    autoPan: true,
    alt: 'Marcador del lugar',
    icon: icon({ iconUrl: pinUrl, iconRetinaUrl: pinRetinaUrl, iconSize: [25, 41], iconAnchor: [12, 41] }),
  }).addTo(editor)
  editor.on('click', (event: LeafletMouseEvent) => pin?.setLatLng(event.latlng))
  canvas.value.focus({ preventScroll: true })
})

function useCenter() {
  if (editor) pin?.setLatLng(editor.getCenter())
}

function confirm() {
  const point = pin?.getLatLng().wrap()
  if (point) emit('confirm', [point.lng, point.lat])
}

onBeforeUnmount(() => editor?.remove())
</script>

<style scoped>
.pin-editor { display: grid; grid-template-rows: auto minmax(0, 1fr) auto; width: 100%; height: 100%; min-width: 0; background: var(--rm-bg); }
.pin-editor p { margin: 0; padding: 12px 16px; font-size: 13px; color: var(--rm-text-secondary); }
.pin-map { min-height: 0; isolation: isolate; }
.pin-map:focus-visible { outline: 2px solid var(--rm-accent); outline-offset: -2px; }
.pin-actions { display: flex; flex-wrap: wrap; gap: 8px; padding: 12px 16px; }
.pin-actions button {
  padding: 8px 12px;
  border: 1px solid var(--rm-border);
  border-radius: 999px;
  background: var(--rm-bg);
  color: var(--rm-text);
  font: inherit;
  font-size: 13px;
  cursor: pointer;
}
.pin-actions .confirm { background: var(--rm-text); color: var(--rm-bg); }
</style>
