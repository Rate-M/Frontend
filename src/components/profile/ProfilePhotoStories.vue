<template>
  <div class="photo-story" role="group" :aria-label="'Fotos de ' + name"
    @keydown.left.prevent="stepPhoto(-1)" @keydown.right.prevent="stepPhoto(1)">
    <img :src="photos[photoIndex]" :alt="'Foto ' + (photoIndex + 1) + ' de ' + name" />
    <template v-if="photos.length > 1">
      <div class="story-bars" aria-hidden="true">
        <span v-for="(_, index) in photos" :key="index" :class="{ current: index === photoIndex }"></span>
      </div>
      <button type="button" class="story-tap previous" aria-label="Foto anterior"
        :aria-disabled="photoIndex === 0" @click="stepPhoto(-1)"><span aria-hidden="true">‹</span></button>
      <button type="button" class="story-tap next" aria-label="Foto siguiente"
        :aria-disabled="photoIndex === photos.length - 1" @click="stepPhoto(1)"><span aria-hidden="true">›</span></button>
      <span class="story-count" aria-live="polite">{{ photoIndex + 1 }} / {{ photos.length }}</span>
    </template>
  </div>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue'

const props = defineProps<{ photos: string[]; name: string }>()
const photoIndex = ref(0)

watch(() => props.photos, () => { photoIndex.value = 0 })

function stepPhoto(direction: number) {
  photoIndex.value = Math.max(0, Math.min(props.photos.length - 1, photoIndex.value + direction))
}
</script>

<style scoped>
.photo-story { position: relative; width: 100%; max-width: 440px; aspect-ratio: 4 / 5; max-height: 60svh; overflow: hidden; isolation: isolate; border-radius: var(--rm-panel-radius); background: var(--rm-surface-muted); }
.photo-story > img { display: block; width: 100%; height: 100%; object-fit: cover; }
.story-bars { display: flex; gap: 5px; position: absolute; inset: 12px 12px auto; pointer-events: none; z-index: 1; }
.story-bars span { flex: 1; height: 3px; border-radius: 999px; background: #ffffff80; box-shadow: 0 0 3px #0008; }
.story-bars .current { background: white; }
.story-tap { position: absolute; inset-block: 0; width: 50%; display: flex; align-items: center; padding: 12px; border: 0; color: white; background: transparent; cursor: pointer; }
.story-tap:focus-visible { outline-color: white; outline-offset: -4px; }
.story-tap[aria-disabled="true"] { cursor: default; }
.story-tap[aria-disabled="true"] span { visibility: hidden; }
.previous { left: 0; }
.next { right: 0; justify-content: flex-end; }
.story-tap span, .story-count { background: #141214aa; border-radius: 999px; }
.story-tap span { display: grid; place-items: center; width: 30px; height: 30px; font-size: 22px; }
.story-count { position: absolute; right: 12px; bottom: 12px; padding: 5px 9px; font-size: 12px; color: white; pointer-events: none; }
</style>
