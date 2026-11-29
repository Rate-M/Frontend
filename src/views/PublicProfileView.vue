<template>
  <main class="public-profile">
    <p v-if="loading" role="status">Cargando perfil…</p>
    <p v-else-if="error" role="alert">{{ error }}</p>
    <template v-else-if="profile">
      <header>
        <img v-if="profile.photos[0]" class="avatar" :src="profile.photos[0]" alt="" />
        <div>
          <h1>{{ profile.name }}<template v-if="profile.age !== null">, {{ profile.age }}</template></h1>
          <p v-if="profile.bio" class="bio">{{ profile.bio }}</p>
        </div>
      </header>
      <ul v-if="profile.interests.length" class="interests" aria-label="Intereses">
        <li v-for="interest in profile.interests" :key="interest">{{ interest }}</li>
      </ul>
      <section v-if="profile.photos.length" aria-labelledby="public-photos">
        <h2 id="public-photos">Fotos</h2>
        <ProfilePhotoStories :photos="profile.photos" :name="profile.name" />
      </section>
      <section aria-labelledby="public-reviews">
        <h2 id="public-reviews">Reseñas</h2>
        <p v-if="!profile.reviewCount">Todavía no tiene reseñas publicadas.</p>
        <template v-else>
          <p>{{ profile.averageRating?.toLocaleString('es-MX', { maximumFractionDigits: 1 }) }} de 5 · {{ profile.reviewCount }}
            {{ profile.reviewCount === 1 ? 'reseña' : 'reseñas' }}</p>
          <ul class="reviews">
            <li v-for="review in profile.reviews" :key="review.id">
              <strong :aria-label="review.rating + ' de 5 estrellas'">{{ '★'.repeat(review.rating) + '☆'.repeat(5 - review.rating) }}</strong>
              <time :datetime="review.publishedAt">{{ dateFormat.format(new Date(review.publishedAt)) }}</time>
              <p v-if="review.comment">{{ review.comment }}</p>
            </li>
          </ul>
        </template>
      </section>
      <ReportButton v-if="auth.user?.id !== String(route.params.id)" type="profile"
        :target-id="String(route.params.id)" label="Bloquear o reportar perfil" @blocked="router.replace('/descubrir')" />
    </template>
  </main>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue'
import ProfilePhotoStories from '../components/profile/ProfilePhotoStories.vue'
import ReportButton from '../components/ReportButton.vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth'
import { loadPublicProfile } from '../services/profiles'

const auth = useAuthStore()
const route = useRoute()
const router = useRouter()
const profile = ref<Awaited<ReturnType<typeof loadPublicProfile>> | null>(null)
const loading = ref(true)

const error = ref('')
const dateFormat = new Intl.DateTimeFormat('es-MX', { dateStyle: 'medium' })


watch([() => route.params.id, () => auth.token], async ([id, token], _, onCleanup) => {
  const controller = new AbortController()
  onCleanup(() => controller.abort())
  profile.value = null
  error.value = ''
  loading.value = true
  try {
    if (typeof id !== 'string' || !token) throw new Error('El perfil no está disponible.')
    profile.value = await loadPublicProfile(token, id, controller.signal)
  } catch (cause) {
    if (!controller.signal.aborted) error.value = cause instanceof Error ? cause.message : 'No pudimos cargar el perfil.'
  } finally {
    if (!controller.signal.aborted) loading.value = false
  }
}, { immediate: true })
</script>

<style scoped>
.public-profile { max-width: var(--rm-content-width); margin-inline: auto; padding: 24px clamp(16px, 4vw, 48px) 48px; display: grid; gap: 24px; }

header { display: flex; align-items: center; gap: 14px; }
.avatar { width: 64px; height: 64px; flex-shrink: 0; border-radius: 50%; object-fit: cover; }
h1 { font-size: clamp(23px, 5vw, 38px); overflow-wrap: anywhere; }
h2 { font-size: 20px; margin-bottom: 10px; }
.bio { margin-top: 6px; overflow-wrap: anywhere; }
.interests { display: flex; flex-wrap: wrap; gap: 6px; list-style: none; }
.interests li { padding: 6px 10px; border-radius: 999px; font-size: 13px; background: var(--rm-btn-secondary); }
.reviews { list-style: none; display: grid; gap: 8px; margin-top: 12px; }
.reviews li { border: 1px solid var(--rm-border); border-radius: 12px; padding: 12px; overflow-wrap: anywhere; }
.reviews strong { color: var(--rm-accent-dark); }
.reviews time { margin-left: 10px; font-size: 12px; color: var(--rm-text-secondary); }
.reviews li p { margin-top: 6px; }

</style>
