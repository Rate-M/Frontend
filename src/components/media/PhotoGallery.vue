<template>
  <div class="photo-gallery">
    <button v-for="(photo, index) in photos" :key="photo" type="button" class="thumb"
      :aria-label="'Ver ' + altFor(index).toLowerCase() + ' en grande'" @click="open(index)">
      <img :src="photo" :alt="altFor(index)" loading="lazy" />
    </button>
    <dialog ref="viewer" class="viewer" :aria-label="'Fotos de ' + name" @click.self="viewer?.close()"
      @keydown.left.prevent="step(-1)" @keydown.right.prevent="step(1)" @close="current = -1">
      <figure v-if="current >= 0">
        <img :src="photos[current]" :alt="altFor(current)" />
        <figcaption v-if="photos.length > 1" aria-live="polite">{{ current + 1 }} de {{ photos.length }}</figcaption>
      </figure>
      <button v-if="photos.length > 1" type="button" class="nav prev" aria-label="Foto anterior" @click="step(-1)">‹</button>
      <button v-if="photos.length > 1" type="button" class="nav next" aria-label="Foto siguiente" @click="step(1)">›</button>
      <button type="button" class="close" aria-label="Cerrar foto" autofocus @click="viewer?.close()">×</button>
    </dialog>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'

// Miniaturas que abren las fotos en un modal dentro de la app, sin salir a otra pestaña.
const props = defineProps<{ photos: string[]; name: string }>()
const viewer = ref<HTMLDialogElement | null>(null)
const current = ref(-1)

const altFor = (index: number) => 'Foto ' + (index + 1) + ' de ' + props.name

function open(index: number) {
  current.value = index
  viewer.value?.showModal()
}

function step(delta: number) {
  const count = props.photos.length
  if (current.value < 0 || count < 2) return
  current.value = (current.value + delta + count) % count
}
</script>

<style scoped>
.photo-gallery { display: flex; flex-wrap: wrap; gap: 8px; }
.thumb { display: block; padding: 0; border: 0; border-radius: 8px; overflow: hidden; background: transparent; cursor: zoom-in; }
.thumb img { display: block; width: 82px; height: 62px; object-fit: cover; }
.thumb:focus-visible { outline: 2px solid var(--rm-accent); outline-offset: 2px; }
.viewer { margin: auto; max-width: min(94vw, 960px); max-height: 92dvh; padding: 0; border: 0; border-radius: 14px; background: #000; overflow: visible; }
.viewer::backdrop { background: rgba(0, 0, 0, .85); }
figure { margin: 0; }
figure img { display: block; max-width: min(94vw, 960px); max-height: 86dvh; object-fit: contain; border-radius: 14px; }
figcaption { position: absolute; bottom: 10px; left: 50%; transform: translateX(-50%); padding: 4px 10px; border-radius: 999px; background: rgba(0, 0, 0, .6); color: white; font-size: 13px; }
.close, .nav { position: absolute; display: grid; place-items: center; width: 44px; height: 44px; padding: 0; border: 0; border-radius: 50%; background: rgba(0, 0, 0, .55); color: white; font-size: 26px; line-height: 1; cursor: pointer; }
.close { top: 8px; right: 8px; }
.nav { top: 50%; transform: translateY(-50%); }
.prev { left: 8px; }
.next { right: 8px; }
.close:focus-visible, .nav:focus-visible { outline: 2px solid white; outline-offset: 2px; }
</style>
