<template>
  <section class="review" aria-label="Reseña de la cita">
    <p v-if="error && !dialogOpen" role="alert">{{ error }}</p>
    <button v-if="status?.canReview" type="button" @click="openReview">Escribir reseña</button>
    <div v-else-if="status?.yourReview" class="review-summary">
      <span><strong>Reseña enviada</strong> · {{ status.yourReview.rating }}/5</span>
      <button type="button" @click="openReview">Ver reseña</button>
    </div>
    <dialog ref="reviewDialog" :aria-labelledby="titleId" @cancel="preventCloseWhileSaving" @close="dialogOpen = false">
      <form v-if="status?.canReview" @submit.prevent="submit">
        <h2 :id="titleId">Escribir reseña de la cita</h2>
        <label>Calificación
          <select v-model.number="rating" required autofocus :disabled="busy">
            <option :value="0" disabled>Elige de 1 a 5</option>
            <option v-for="score in 5" :key="score" :value="score">{{ score }}</option>
          </select>
        </label>
        <label>Comentario (opcional)
          <textarea v-model.trim="comment" maxlength="300" rows="3" :disabled="busy" />
        </label>
        <p v-if="error && dialogOpen" role="alert">{{ error }}</p>
        <div class="actions">
          <button type="button" :disabled="busy" @click="reviewDialog?.close()">Cancelar</button>
          <button type="submit" :disabled="busy || !rating">{{ busy ? 'Enviando…' : 'Enviar reseña' }}</button>
        </div>
      </form>
      <div v-else-if="status?.yourReview" class="review-details">
        <h2 :id="titleId">Reseña de la cita</h2>
        <p><strong>Tu reseña</strong> · {{ status.yourReview.rating }}/5</p>
        <p v-if="status.yourReview.comment">{{ status.yourReview.comment }}</p>
        <p v-if="status.yourReview.status === 'hidden'" class="review-note">Tu reseña sigue privada hasta que ambas personas califiquen.</p>
        <template v-if="status.otherReview">
          <p><strong>Reseña de la otra persona</strong> · {{ status.otherReview.rating }}/5</p>
          <p v-if="status.otherReview.comment">{{ status.otherReview.comment }}</p>
        </template>
        <p v-if="error && dialogOpen" role="alert">{{ error }}</p>
        <div class="actions">
          <button v-if="status.yourReview.status === 'hidden'" type="button" :disabled="busy" @click="refresh">Actualizar reseñas</button>
          <button type="button" @click="reviewDialog?.close()">Cerrar</button>
        </div>
      </div>
    </dialog>
    <p v-if="status && !status.canReview && !status.yourReview">Ya terminó el plazo para calificar esta cita.</p>
    <button v-if="error && !status?.yourReview" type="button" :disabled="busy" @click="refresh">Actualizar reseñas</button>
  </section>
</template>

<script setup lang="ts">
import { onMounted, ref, useId } from 'vue'
import { useAuthStore } from '../../stores/auth'

interface Review {
  rating: number
  comment: string
  status: 'hidden' | 'published'
}

interface ReviewStatus {
  canReview: boolean
  yourReview: Review | null
  otherReview: Review | null
}

const props = defineProps<{ matchId: string; invitationId: string }>()
const auth = useAuthStore()
const apiUrl = (import.meta.env.VITE_API_URL ?? 'http://localhost:3000/api').replace(/\/$/, '')
const status = ref<ReviewStatus | null>(null)
const busy = ref(false)
const error = ref('')
const reviewDialog = ref<HTMLDialogElement | null>(null)
const titleId = useId()
const dialogOpen = ref(false)
const rating = ref(0)
const comment = ref('')

function openReview() {
  reviewDialog.value?.showModal()
  dialogOpen.value = true
}

function preventCloseWhileSaving(event: Event) {
  if (busy.value) event.preventDefault()
}

async function request<T>(token: string, body?: { rating: number; comment: string }): Promise<T> {
  const path = '/matches/' + encodeURIComponent(props.matchId) + '/invitations/' + encodeURIComponent(props.invitationId) + '/review'
  const response = await fetch(apiUrl + path, {
    method: body ? 'POST' : 'GET',
    headers: { Authorization: 'Bearer ' + token, ...(body ? { 'Content-Type': 'application/json' } : {}) },
    ...(body ? { body: JSON.stringify(body) } : {}),
  })
  const data = await response.json().catch(() => null)
  if (!response.ok || !data) throw new Error(data?.message ?? 'No pudimos consultar o guardar la reseña.')
  return data
}

async function run(submitReview = false) {
  const token = auth.token
  if (busy.value || !token) return
  busy.value = true
  error.value = ''
  try {
    if (submitReview && status.value?.canReview && rating.value) {
      const review = await request<Review>(token, { rating: rating.value, comment: comment.value })
      if (token !== auth.token) return
      status.value = { ...status.value, canReview: false, yourReview: review }
      reviewDialog.value?.close()
    }
    const result = await request<ReviewStatus>(token)
    if (token === auth.token) status.value = result
  } catch (cause) {
    if (token === auth.token) error.value = cause instanceof Error ? cause.message : 'No pudimos completar la solicitud.'
  } finally {
    busy.value = false
  }
}

const refresh = () => run()
const submit = () => run(true)
onMounted(refresh)
</script>

<style scoped>
.review { flex-basis: 100%; border-top: 1px solid var(--rm-border); margin-top: 8px; padding-top: 8px; display: grid; gap: 6px; }
dialog {
  box-sizing: border-box;
  width: min(440px, calc(100% - 24px));
  max-height: calc(100dvh - 24px);
  margin: auto;
  padding: 24px;
  overflow-y: auto;
  border: 1px solid var(--rm-border);
  border-radius: 18px;
  background: var(--rm-bg);
  color: var(--rm-text);
}
dialog::backdrop { background: #14121470; }
.review-summary { display: flex; align-items: center; flex-wrap: wrap; gap: 6px 12px; font-size: 13px; }
.review-summary button { padding: 4px 8px; }
.review-details { display: grid; gap: 10px; }
.review-details p { margin: 0; overflow-wrap: anywhere; }
.review-note { color: var(--rm-text-secondary); font-size: 14px; }
.review form, label { display: grid; gap: 8px; }
.review form { gap: 14px; }
h2 { margin: 0; font-size: 20px; }
button, select, textarea { max-width: 100%; border: 1px solid var(--rm-border); border-radius: 8px; padding: 8px 12px; font: inherit; color: inherit; background: var(--rm-bg); }
.review > button { justify-self: start; }
textarea { box-sizing: border-box; width: 100%; resize: vertical; }
.actions { display: flex; justify-content: flex-end; flex-wrap: wrap; gap: 8px; }
.actions button[type='submit'] { background: var(--rm-accent); border-color: var(--rm-accent); color: white; }
button:disabled { opacity: .55; }
</style>
