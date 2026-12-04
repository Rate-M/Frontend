<template>
  <SidebarLayout :name="profile?.displayName">
    <main class="profile-content">
      <p v-if="loading" role="status">Cargando tu perfil…</p>
      <div v-else-if="!profile">
        <p role="alert">{{ error }}</p>
        <button type="button" class="pill" @click="load">Reintentar</button>
      </div>

      <template v-else>
        <div class="view-switch" role="group" aria-label="Vista del perfil">
          <button type="button" :aria-pressed="!preview" @click="preview = false">Mi perfil</button>
          <button type="button" :aria-pressed="preview" @click="showPreview">Cómo me ven</button>
        </div>
        <section aria-label="Información del perfil">
          <header class="identity">
            <img v-if="profile.photos[0]" class="avatar" :src="profile.photos[0].url" alt="" />
            <span v-else class="avatar placeholder"><img :src="userIcon" alt="" /></span>
            <div class="identity-name">
              <h1>{{ profile.displayName }}<template v-if="profile.age">, {{ profile.age }}</template></h1>
              <span class="verified">✓ Identidad verificada</span>
            </div>
            <RouterLink v-if="!preview" to="/perfil/editar" class="pill">Editar perfil</RouterLink>
          </header>
          <div v-if="profile.bio || !preview" class="bio">
            <p v-if="profile.bio">{{ profile.bio }}</p>
            <button v-if="!preview" type="button" class="bio-action" @click="openBio">
              {{ profile.bio ? 'Editar descripción' : 'Agregar descripción' }}
            </button>
          </div>
          <ul class="interests" aria-label="Intereses">
            <li v-for="interest in profile.interests" :key="interest">{{ interest }}</li>
            <li v-if="!preview" class="add-interest"><RouterLink to="/perfil/editar">+ Agregar interés</RouterLink></li>
          </ul>
        </section>

        <div v-if="!preview" class="progress-card">
          <label for="photo-progress">Fotos de tu perfil</label>
          <span>{{ profile.photos.length }} de 6 fotos</span>
          <progress id="photo-progress" :value="profile.photos.length" max="6"></progress>
        </div>

        <section v-if="!preview || profile.photos.length" aria-labelledby="photos-title">
          <div class="section-heading">
            <div>
              <h2 id="photos-title">{{ preview ? 'Fotos' : 'Mis fotos' }}</h2>
              <small v-if="!preview">{{ profile.photos.length }} de 6 fotos</small>
            </div>
            <RouterLink v-if="!preview" to="/perfil/fotos" class="pill">Editar fotos</RouterLink>
          </div>
          <ProfilePhotoStories v-if="preview" :photos="storyPhotos" :name="profile.displayName" />
          <div v-else class="photos">
            <button v-for="(photo, index) in profile.photos" :key="photo.id" type="button"
              :aria-label="index === 0 ? 'Ver foto principal' : 'Ver foto ' + (index + 1)"
              @click="openPhoto(index)">
              <img :src="photo.url" alt="" :loading="index === 0 ? 'eager' : 'lazy'" />
              <span v-if="index === 0 && !preview" class="main-badge">Principal</span>
            </button>
            <template v-if="!preview">
              <RouterLink v-for="slot in 6 - profile.photos.length" :key="'slot-' + slot"
                class="photo-add" to="/perfil/fotos">+ Agregar fotos</RouterLink>
            </template>
          </div>
        </section>

        <section v-if="preview" aria-labelledby="public-reviews-title">
          <div class="section-heading">
            <h2 id="public-reviews-title">Reseñas</h2>
            <small v-if="published?.reviewCount && published.averageRating !== null">
              ★ {{ ratingFormat.format(published.averageRating) }} de 5 · {{ published.reviewCount }}
              {{ published.reviewCount === 1 ? 'reseña' : 'reseñas' }}
            </small>
          </div>
          <p v-if="loadingReviews" role="status">Cargando reseñas…</p>
          <div v-else-if="reviewsError" class="review-feedback">
            <p role="alert">{{ reviewsError }}</p>
            <button type="button" class="pill" @click="showPreview">Reintentar</button>
          </div>
          <p v-else-if="published && !published.reviews.length">Todavía no hay reseñas publicadas.</p>
          <ul v-else-if="published" class="published-reviews">
            <li v-for="review in published.reviews" :key="review.id">
              <span class="review-stars" :aria-label="review.rating + ' de 5 estrellas'">
                {{ '★'.repeat(review.rating) + '☆'.repeat(5 - review.rating) }}
              </span>
              <time :datetime="review.publishedAt">{{ dateFormat.format(new Date(review.publishedAt)) }}</time>
              <p v-if="review.comment">{{ review.comment }}</p>
            </li>
          </ul>
        </section>

        <template v-if="!preview">
          <section aria-labelledby="reviews-title">
            <div class="section-heading">
              <div><h2 id="reviews-title">Reseñas</h2><small>Consulta las reseñas de tus citas.</small></div>
              <RouterLink class="pill" to="/citas">Ver reseñas</RouterLink>
            </div>
          </section>
          <section aria-labelledby="preferences-title">
            <h2 id="preferences-title">A quién buscas</h2>
            <small>Define a quién ves en Descubrir.</small>
            <dl>
              <div class="setting-row"><div><dt>Edad</dt><dd>{{ profile.ageMin }} a {{ profile.ageMax }} años</dd></div><RouterLink class="pill" to="/ajustes">Cambiar</RouterLink></div>
              <div class="setting-row"><div><dt>Distancia</dt><dd>Hasta {{ profile.maxDistanceKm }} km</dd></div><RouterLink class="pill" to="/ajustes">Cambiar</RouterLink></div>
            </dl>
          </section>
          <section aria-labelledby="privacy-title">
            <h2 id="privacy-title">Privacidad</h2>
            <div class="setting-row">
              <div><strong>Ubicación</strong><p>{{ profile.hasLocation ? 'Compartes tu zona aproximada' : 'Ubicación sin compartir' }}</p></div>
              <RouterLink class="pill" to="/ajustes?seccion=privacidad">Abrir ajustes</RouterLink>
            </div>
          </section>
        </template>
      </template>

      <dialog ref="bioDialog" class="bio-dialog" aria-labelledby="bio-title" @cancel="savingBio && $event.preventDefault()">
        <form @submit.prevent="submitBio">
          <h2 id="bio-title">Descripción del perfil</h2>
          <label for="my-profile-bio">Sobre ti</label>
          <textarea id="my-profile-bio" v-model="bioDraft" :maxlength="LIMITS.bio" :disabled="savingBio" rows="5" autofocus />
          <small>{{ bioDraft.length }}/{{ LIMITS.bio }}</small>
          <p v-if="bioError" class="bio-error" role="alert">{{ bioError }}</p>
          <div class="bio-actions">
            <button type="button" class="pill" :disabled="savingBio" @click="bioDialog?.close()">Cancelar</button>
            <button type="submit" class="pill bio-save" :disabled="savingBio || bioDraft.trim() === profile?.bio">
              {{ savingBio ? 'Guardando…' : 'Guardar descripción' }}
            </button>
          </div>
        </form>
      </dialog>
      <p v-if="bioSaved" role="status" class="visually-hidden">Descripción guardada.</p>

      <dialog ref="photoDialog" class="photo-dialog" aria-label="Mis fotos">
        <form method="dialog"><button type="submit" class="pill" autofocus>Cerrar</button></form>
        <img v-if="activePhoto" :src="activePhoto.url" :alt="'Foto ' + (photoIndex + 1)" />
      </dialog>
    </main>
  </SidebarLayout>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import SidebarLayout from '../components/layout/SidebarLayout.vue'
import ProfilePhotoStories from '../components/profile/ProfilePhotoStories.vue'
import userIcon from '../assets/figma/01023.svg'
import { loadMyProfile, loadPublishedProfileReviews, saveProfileBio, type PublishedProfileReviews } from '../services/profiles'
import { useAuthStore } from '../stores/auth'
import { LIMITS } from '../types/profile'

const router = useRouter()
const auth = useAuthStore()
const profile = ref<Awaited<ReturnType<typeof loadMyProfile>> | null>(null)
const preview = ref(false)
const storyPhotos = computed(() => profile.value?.photos.map((photo) => photo.url) ?? [])
const published = ref<PublishedProfileReviews | null>(null)
const loadingReviews = ref(false)
const reviewsError = ref('')
const ratingFormat = new Intl.NumberFormat('es-MX', { maximumFractionDigits: 1 })
const dateFormat = new Intl.DateTimeFormat('es-MX', { dateStyle: 'medium' })

async function showPreview() {
  preview.value = true
  if (!auth.token || !profile.value || published.value || loadingReviews.value) return

  reviewsError.value = ''
  loadingReviews.value = true
  try {
    published.value = await loadPublishedProfileReviews(auth.token, profile.value.userId)
  } catch {
    reviewsError.value = 'No pudimos cargar las reseñas.'
  } finally {
    loadingReviews.value = false
  }
}

const bioDialog = ref<HTMLDialogElement | null>(null)
const bioDraft = ref('')
const savingBio = ref(false)
const bioError = ref('')
const bioSaved = ref(false)

function openBio() {
  bioDraft.value = profile.value?.bio ?? ''
  bioError.value = ''
  bioSaved.value = false
  bioDialog.value?.showModal()
}

async function submitBio() {
  if (!auth.token || !profile.value || savingBio.value) return
  const bio = bioDraft.value.trim()
  savingBio.value = true
  bioError.value = ''
  try {
    await saveProfileBio(auth.token, bio)
    profile.value.bio = bio
    bioSaved.value = true
    bioDialog.value?.close()
  } catch (cause) {
    bioError.value = cause instanceof Error ? cause.message : 'No pudimos guardar tu descripción.'
  } finally {
    savingBio.value = false
  }
}

const photoDialog = ref<HTMLDialogElement | null>(null)
const photoIndex = ref(0)
const activePhoto = computed(() => profile.value?.photos[photoIndex.value])

function openPhoto(index: number) {
  photoIndex.value = index
  photoDialog.value?.showModal()
}

const loading = ref(true)
const error = ref('')

async function load() {
  if (!auth.token) {
    await router.replace('/login')
    return
  }
  loading.value = true
  error.value = ''
  try {
    profile.value = await loadMyProfile(auth.token)
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : 'No pudimos cargar tu perfil.'
  } finally {
    loading.value = false
  }
}

onMounted(load)
</script>

<style scoped>
.profile-content { width: min(100%, var(--rm-content-width)); margin-inline: auto; padding: 32px clamp(16px, 4vw, 48px) 56px; display: grid; gap: 32px; }
.view-switch { display: flex; gap: 6px; }
.view-switch button, .pill { border: 0; border-radius: 999px; min-height: 38px; padding: 8px 15px; font: var(--rm-weight-strong) 13px var(--font-body); cursor: pointer; color: var(--rm-text); background: var(--rm-btn-secondary); text-decoration: none; display: inline-flex; align-items: center; }
.view-switch button { background: transparent; }
.view-switch button[aria-pressed="true"], .pill:hover, .view-switch button:hover { background: var(--rm-surface-active); color: var(--rm-accent-dark); }
.identity, .section-heading, .setting-row { display: flex; align-items: center; gap: 12px; justify-content: space-between; flex-wrap: wrap; }
.identity-name { flex: 1; min-width: 145px; }
.avatar { flex: 0 0 72px; width: 72px; height: 72px; border-radius: 50%; object-fit: cover; }
.placeholder { display: grid; place-items: center; background: var(--rm-accent); }
h1 { font: var(--rm-weight-strong) clamp(28px, 4vw, 40px)/1.12 var(--font-heading); overflow-wrap: anywhere; margin-bottom: 6px; }
h2 { font: var(--rm-weight-strong) 22px/1.2 var(--font-body); }
small, dd, .setting-row p { font-size: 13px; color: var(--rm-text-secondary); }
.verified { display: inline-block; font-size: 12px; color: #216746; background: var(--rm-success-bg); border-radius: 999px; padding: 3px 8px; }
.bio { display: grid; justify-items: start; gap: 6px; margin-block: 20px 12px; line-height: 1.5; overflow-wrap: anywhere; }
.bio p { white-space: pre-wrap; }
.bio-action { border: 0; padding: 6px 0; background: transparent; color: var(--rm-accent-dark); text-decoration: underline; cursor: pointer; }
.bio-dialog { margin: auto; width: min(460px, calc(100% - 32px)); max-height: calc(100% - 32px); padding: 24px; color: var(--rm-text); background: var(--rm-bg); border: 1px solid var(--rm-border); border-radius: 16px; }
.bio-dialog::backdrop { background: #141214a0; }
.bio-dialog form { display: grid; gap: 10px; }
.bio-dialog textarea { width: 100%; padding: 12px; font: inherit; color: inherit; background: var(--rm-bg); border: 1px solid var(--rm-border); border-radius: 10px; resize: vertical; }
.bio-dialog small { justify-self: end; color: var(--rm-text-muted); }
.bio-actions { display: flex; flex-wrap: wrap; justify-content: end; gap: 8px; }
.bio-actions .bio-save { background: var(--rm-text); color: var(--rm-bg); }
.bio-actions button:disabled { opacity: .55; cursor: default; }
.bio-error { color: var(--rm-accent-dark); }
.visually-hidden { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
.interests { list-style: none; display: flex; flex-wrap: wrap; gap: 6px; margin-top: 12px; }
.interests li { padding: 5px 9px; background: var(--rm-btn-secondary); border-radius: 999px; font-size: 12px; overflow-wrap: anywhere; }
.interests .add-interest { background: transparent; border: 1px dashed var(--rm-border); }
.add-interest a { text-decoration: none; }
.progress-card { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 10px; padding: 16px 20px; border: 1px solid var(--rm-border); border-radius: 16px; font-size: 13px; }
.progress-card label { font-weight: var(--rm-weight-strong); }
progress { width: 100%; height: 8px; accent-color: var(--rm-accent); }
.section-heading { margin-bottom: 12px; }
.photos { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); grid-auto-rows: clamp(70px, 10vw, 125px); gap: 8px; }
.photos > :first-child { grid-column: span 2; grid-row: span 2; }
.photos button, .photo-add { position: relative; display: grid; place-items: center; overflow: hidden; border-radius: 12px; padding: 0; min-width: 0; background: var(--rm-btn-secondary); }
.photos button { border: 0; cursor: zoom-in; }
.photos img { position: absolute; width: 100%; height: 100%; inset: 0; object-fit: cover; }
.photo-add { border: 1px dashed var(--rm-border); font-size: 12px; color: var(--rm-text-secondary); text-decoration: none; text-align: center; }
.photo-add:hover { border-color: var(--rm-accent); color: var(--rm-accent-dark); }
.main-badge { position: absolute; top: 8px; left: 8px; border-radius: 999px; padding: 4px 8px; font-size: 11px; font-weight: var(--rm-weight-strong); background: white; }
.setting-row { border-top: 1px solid #ece4e2; padding-block: 12px; margin-top: 10px; font-size: 14px; }
dt, .setting-row strong { font-weight: var(--rm-weight-strong); }
.photo-dialog { margin: auto; padding: 12px; border: 0; border-radius: 16px; max-width: calc(100% - 32px); max-height: calc(100% - 32px); }
.photo-dialog::backdrop { background: #141214c2; }
.photo-dialog form { text-align: right; margin-bottom: 8px; }
.photo-dialog img { display: block; max-width: min(100%, 780px); max-height: 76dvh; object-fit: contain; }
.published-reviews { list-style: none; display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 250px), 1fr)); gap: 10px; }
.published-reviews li { padding: 14px; border: 1px solid var(--rm-border); border-radius: var(--rm-panel-radius); }
.published-reviews time { margin-left: 10px; font-size: 12px; color: var(--rm-text-secondary); }
.published-reviews p { margin-top: 6px; overflow-wrap: anywhere; }
.review-stars { color: var(--rm-accent-dark); }
.review-feedback { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; }
@media (max-width: 560px) {
  .profile-content { gap: 24px; padding-top: 20px; }
  .identity { column-gap: 10px; }
  .avatar { flex-basis: 56px; width: 56px; height: 56px; }
  .identity .pill { margin-left: auto; }
  h1 { font-size: clamp(24px, 6.5vw, 32px); }
  h2 { font-size: 20px; }
  .photos { grid-template-columns: repeat(2, minmax(0, 1fr)); grid-auto-rows: clamp(92px, 30vw, 160px); }
  .photos > :first-child { grid-column: 1 / -1; grid-row: span 2; }
  .photos img { object-position: center 32%; }
  .published-reviews { grid-template-columns: minmax(0, 1fr); }
}
</style>
