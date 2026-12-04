<template>
  <div class="chat-page">
    <div v-if="store.loading" class="not-found" role="status">Cargando conversación…</div>
    <div v-else-if="store.error" class="not-found" role="alert">
      <p>{{ store.error }}</p>
      <button type="button" class="btn-primary" @click="retryConnection++">Reintentar</button>
    </div>
    <div v-else-if="conv" class="chat-shell">
      <header class="chat-head">

        <component :is="conv.otherUserId ? RouterLink : 'div'" class="who"
          :to="conv.otherUserId ? { name: 'PublicProfile', params: { id: conv.otherUserId } } : undefined"
          :aria-label="conv.otherUserId ? 'Ver perfil de ' + conv.name : undefined">
          <div class="avatar-wrap">
            <img :src="conv.photo" :alt="conv.name" class="avatar" />
            <span v-if="conv.online" class="online-dot" aria-hidden="true" />
          </div>
          <div class="who-text">
            <h1>{{ conv.name }}</h1>
            <span v-if="store.useMocks" class="status" :class="{ live: conv.online }">{{ statusText }}</span>
          </div>
        </component>

        <div ref="streakToolbar" class="streak-toolbar"></div>
        <div class="menu-wrap">
          <button
            type="button"
            class="icon-btn"
            aria-label="Más opciones"
            aria-haspopup="menu"
            :aria-expanded="menuOpen"
            @click="menuOpen = !menuOpen"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <circle cx="12" cy="5.500" r="1.600" />
              <circle cx="12" cy="12" r="1.600" />
              <circle cx="12" cy="18.500" r="1.600" />
            </svg>
          </button>

          <div v-if="menuOpen" class="menu-backdrop" @click="menuOpen = false" />
          <ul v-if="menuOpen" class="menu" role="menu">
            <li role="none">
              <button type="button" role="menuitem" class="menu-item danger" @click="askUnmatch">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path d="M12 20s-7-4.400-8.800-8.800C2 8 3.800 5 6.800 5c1.900 0 3.200 1 4 2.300" />
                  <path d="M14.800 5.400C15.500 5.100 16.200 5 16.800 5c3 0 4.800 3 3.600 6.200-.5 1.200-1.400 2.400-2.500 3.500" />
                  <path d="M4 4l16 16" />
                </svg>
                Deshacer match
              </button>
            </li>
            <li v-if="!store.useMocks && conv.otherUserId" role="none">
              <button type="button" role="menuitem" class="menu-item danger" @click="reportProfile">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path d="M5 21V4m0 1c5-4 9 4 14 0v10c-5 4-9-4-14 0" />
                </svg>
                Bloquear o reportar perfil
              </button>
            </li>
          </ul>
          <ReportButton v-if="!store.useMocks && conv.otherUserId" ref="profileReportControl"
            hide-trigger type="profile" :target-id="conv.otherUserId" label="Bloquear o reportar perfil" @blocked="router.replace('/chats')" />
        </div>
      </header>

      <StreakBanner :conversation-id="conv.id" :toolbar-target="streakToolbar" :invite-blocked="activeInvitation" />
      <DateInvitations v-if="store.useMocks" :conversation-id="conv.id" />
      <ChatInvitations v-else :match-id="conv.id" @active="activeInvitation = $event" />
      <div ref="listEl" class="messages" aria-live="polite">
        <div v-if="!conv.messages.length" class="icebreaker">
          <img :src="conv.photo" alt="" class="ice-avatar" />
          <h2>Hiciste match con <em>{{ conv.name }}</em></h2>
          <p>Rompe el hielo con un primer mensaje.</p>
        </div>

        <div v-for="m in conv.messages" :key="m.id" class="row" :class="m.from">
          <div class="bubble message-bubble" tabindex="0" aria-haspopup="dialog"
            @contextmenu.prevent="openMessageActions(m)"
            @keydown.shift.f10.prevent="openMessageActions(m)"
            @keydown.enter.self.prevent="openMessageActions(m)"
            @pointerdown="startMessageGesture($event, m)"
            @pointermove="moveMessageGesture" @pointerup="endMessageGesture($event)"
            @pointercancel="clearGesture" @pointerleave="clearGesture"
            :style="gestureMessageId === m.id ? { transform: 'translateX(' + dragOffset + 'px)' } : undefined">
            <blockquote v-if="m.reply" class="quoted-message">
              <strong>{{ m.reply.from === 'me' ? 'Tú' : conv.name }}</strong>
              <span>{{ m.reply.text }}</span>
            </blockquote>
            <ViewOncePhoto v-if="m.viewOnce && !store.useMocks" class="message-photo" :path="messagePhotoPath(conv.id, m.id)"
              :mine="m.from === 'me'" :opened="m.viewOnce.opened" :expired="m.viewOnce.expired"
              @opened="markViewOnceOpened(conv.id, m)" />
            <PrivatePhoto v-else-if="m.photo && !store.useMocks" class="message-photo" :path="messagePhotoPath(conv.id, m.id)"
              :alt="m.from === 'me' ? 'Foto que enviaste' : 'Foto de ' + conv.name" @loaded="scrollToBottom(false)" />
            <p v-if="m.text">{{ m.text }}</p>
            <span class="meta">
              <span v-if="favorites.includes(m.id)" role="img" aria-label="Favorito">★</span>
              {{ formatHour(m.sentAt) }}
              <svg v-if="m.from === 'me'" class="tick" role="img" :aria-label="isRead(m) ? 'Leído' : 'Enviado'" :class="{ read: isRead(m) }" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M4 12.5l4 4L16 8" />
                <path v-if="isRead(m)" d="M12 14.5l1.5 1.5L21 8" />
              </svg>
            </span>
          </div>
        </div>

        <div v-if="typing" class="row them">
          <div class="bubble typing" aria-label="Escribiendo">
            <span /><span /><span />
          </div>
        </div>
      </div>

      <p v-if="sendError" role="alert">{{ sendError }}</p>
      <p v-if="!store.useMocks && !connected && !sendError" role="status">Conectando al chat…</p>
      <div v-if="replying" class="reply-preview">
        <div><strong>Respondiendo a {{ replying.from === 'me' ? 'ti' : conv.name }}</strong><p>{{ messageSummary(replying) }}</p></div>
        <button type="button" aria-label="Cancelar respuesta" @click="replying = null">×</button>
      </div>
      <div v-if="photo" class="photo-preview">
        <img :src="photo.url" alt="Foto que vas a enviar" />
        <div><strong>{{ viewOnce ? 'Foto de una vez' : 'Foto lista para enviar' }}</strong>
          <p>{{ viewOnce ? 'Se abre 1 vez' : photo.file.name }}</p></div>
        <button type="button" class="view-once-toggle" :aria-pressed="viewOnce" :disabled="sending"
          title="Solo se podrá abrir una vez" @click="viewOnce = !viewOnce">
          <span class="badge" aria-hidden="true">1</span> Ver una vez
        </button>
        <button type="button" class="remove-photo" aria-label="Quitar foto" :disabled="sending" @click="clearPhoto">×</button>
      </div>
      <form class="composer" @submit.prevent="send">
        <template v-if="!store.useMocks">
          <input ref="photoInput" class="photo-input" type="file" accept="image/jpeg,image/png"
            tabindex="-1" aria-hidden="true" @change="choosePhoto" />
          <button type="button" class="attach-btn" aria-label="Adjuntar foto" title="Adjuntar foto"
            :disabled="sending || !connected" @click="photoInput?.click()">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <rect x="3" y="5" width="18" height="14" rx="2" />
              <circle cx="9" cy="10" r="1.6" />
              <path d="m21 16-5-5-9 8" />
            </svg>
          </button>
        </template>
        <input
          ref="composerInput"
          v-model="text"
          type="text"
          maxlength="500"
          :placeholder="photo ? 'Agrega un comentario (opcional)' : 'Escribe un mensaje...'"
          aria-label="Mensaje"
          autocomplete="off"
        />
        <button type="submit" class="send-btn" :disabled="(!text.trim() && !photo) || sending || (!store.useMocks && !connected)" :aria-label="photo ? 'Enviar foto' : 'Enviar mensaje'">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M5 12h14M13 6l6 6-6 6" />
          </svg>
        </button>
      </form>

      <dialog ref="messageActionsDialog" class="message-options" aria-label="Opciones del mensaje"
        @click.self="messageActionsDialog?.close()">
        <div v-if="actionMessage" class="message-options-panel">
          <button type="button" autofocus @click="beginReply(actionMessage)">Responder</button>
          <button type="button" @click="toggleFavorite(actionMessage)">
            {{ favorites.includes(actionMessage.id) ? 'Quitar de favoritos' : 'Marcar como favorito' }}
          </button>
          <button v-if="!store.useMocks && actionMessage.from === 'them'" class="report-action"
            type="button" @click="reportMessage(actionMessage)">Reportar mensaje</button>
          <button type="button" @click="messageActionsDialog?.close()">Cerrar</button>
        </div>
      </dialog>
      <ReportButton v-if="!store.useMocks" ref="reportControl" hide-trigger type="message" @blocked="router.replace('/chats')"
        :target-id="reportTarget" label="Reportar mensaje" />

      <UnmatchModal v-if="confirming" :name="conv.name" :loading="unmatching" :error="unmatchError" @cancel="confirming = false" @confirm="doUnmatch" />
    </div>

    <div v-else class="not-found">
      <h1>Esta conversación ya no existe</h1>
      <button type="button" class="btn-primary" @click="router.push('/chats')">Ir a mis mensajes</button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { randomUuid } from "../utils/randomUuid"
import { ref, computed, watch, nextTick, onMounted, onUnmounted } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import ReportButton from '../components/ReportButton.vue'
import UnmatchModal from '../components/chat/UnmatchModal.vue'
import StreakBanner from '../components/chat/StreakBanner.vue'
import ChatInvitations from '../components/dates/ChatInvitations.vue'
import DateInvitations from '../components/dates/DateInvitations.vue'
import { io, type Socket } from 'socket.io-client'
import PrivatePhoto from '../components/media/PrivatePhoto.vue'
import ViewOncePhoto from '../components/chat/ViewOncePhoto.vue'
import {
  loadHistory, messageFromApi, messagePhotoPath, sendPhotoMessage,
  MESSAGE_PHOTO_MAX_BYTES, MESSAGE_PHOTO_TYPES, type ApiMessage,
} from '../services/conversations'
import type { ChatMessage } from '../types/chat'
import { useAuthStore } from '../stores/auth'
import { useChatStore } from '../stores/chat'
import { formatHour } from '../utils/chatTime'

const route = useRoute()
const router = useRouter()
const store = useChatStore()
const auth = useAuthStore()
const apiUrl = import.meta.env.VITE_API_URL ?? 'http://localhost:3000/api'
type SendResult = { ok: true; message: ApiMessage } | { ok: false; error: { message: string } }
let socket: Socket | undefined
let pending: { matchId: string; text: string; clientMessageId: string; replyTo?: string } | undefined
const connected = ref(false)
const sending = ref(false)
const sendError = ref('')
const retryConnection = ref(0)

const conv = computed(() => store.getById(route.params.id as string))
type Receipt = { matchId: string; readerId: string; messageId: string }
let reading: string | undefined
const isRead = (message: ChatMessage) => {
  if (store.useMocks) return message.status === 'read'
  const cursor = conv.value?.readThrough?.other
  return !!cursor && message.id <= cursor
}

const typing = computed(() => !!conv.value && store.typingId === conv.value.id)

const text = ref('')
const photoInput = ref<HTMLInputElement | null>(null)
const photo = ref<{ file: File; url: string } | null>(null)
const viewOnce = ref(false)
let pendingPhoto: {
  matchId: string; file: File; text: string; clientMessageId: string; replyTo?: string; viewOnce: boolean
} | undefined
const messageSummary = (message: ChatMessage) =>
  message.text || (message.viewOnce ? 'Foto de una vez' : message.photo ? 'Foto' : '')

function markViewOnceOpened(id: string, message: ChatMessage) {
  if (message.viewOnce) mergeMessages(id, [{ ...message, viewOnce: { ...message.viewOnce, opened: true } }])
}

function clearPhoto() {
  if (photo.value) URL.revokeObjectURL(photo.value.url)
  photo.value = null
  viewOnce.value = false
  pendingPhoto = undefined
  if (photoInput.value) photoInput.value.value = ''
}

function choosePhoto(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file) return
  if (!MESSAGE_PHOTO_TYPES.includes(file.type) || file.size > MESSAGE_PHOTO_MAX_BYTES) {
    sendError.value = 'Elige una foto JPG o PNG de máximo 5 MB.'
    return
  }
  clearPhoto()
  sendError.value = ''
  photo.value = { file, url: URL.createObjectURL(file) }
  composerInput.value?.focus()
}

async function sendPhoto(id: string, clean: string, quoted: ChatMessage | null) {
  const selected = photo.value
  const token = auth.token
  if (!selected || !token) return
  if (pendingPhoto?.matchId !== id || pendingPhoto.file !== selected.file ||
    pendingPhoto.text !== clean || pendingPhoto.replyTo !== quoted?.id || pendingPhoto.viewOnce !== viewOnce.value) {
    pendingPhoto = {
      matchId: id, file: selected.file, text: clean, clientMessageId: randomUuid(), viewOnce: viewOnce.value,
      ...(quoted ? { replyTo: quoted.id } : {}),
    }
  }
  const attempt = pendingPhoto
  const connection = socket
  sendError.value = ''
  sending.value = true
  try {
    const message = await sendPhotoMessage(token, id, attempt, attempt.file)
    if (socket !== connection) return
    mergeMessages(id, [messageFromApi(message, auth.user.id)])
    if (photo.value === selected) clearPhoto()
    if (text.value.trim() === clean) text.value = ''
    if (replying.value === quoted) replying.value = null
  } catch (error) {
    if (socket === connection) sendError.value = error instanceof Error ? error.message : 'No pudimos enviar la foto.'
  } finally {
    if (socket === connection) sending.value = false
  }
}
const composerInput = ref<HTMLInputElement | null>(null)
const replying = ref<ChatMessage | null>(null)
const actionMessage = ref<ChatMessage | null>(null)
const messageActionsDialog = ref<HTMLDialogElement | null>(null)
const reportControl = ref<InstanceType<typeof ReportButton> | null>(null)
const reportTarget = ref('')
const favorites = ref<string[]>([])
const favoritesKey = computed(() => `ratem.messageFavorites:${auth.user?.id ?? 'demo'}:${route.params.id}`)



let gesture: { pointerId: number; x: number; y: number; message: ChatMessage } | undefined
let pressTimer: ReturnType<typeof setTimeout> | undefined
const gestureMessageId = ref('')
const dragOffset = ref(0)

function clearGesture() {
  clearTimeout(pressTimer)
  gesture = undefined
  gestureMessageId.value = ''
  dragOffset.value = 0
}

async function openMessageActions(message: ChatMessage) {
  clearGesture()
  actionMessage.value = message
  await nextTick()
  if (actionMessage.value?.id !== message.id) return
  if (!messageActionsDialog.value?.open) messageActionsDialog.value?.showModal()
}

function startMessageGesture(event: PointerEvent, message: ChatMessage) {
  if (event.pointerType !== 'touch' || !event.isPrimary) return
  clearGesture()
  gesture = { pointerId: event.pointerId, x: event.clientX, y: event.clientY, message }
  gestureMessageId.value = message.id
  pressTimer = setTimeout(() => openMessageActions(message), 500)
}

function moveMessageGesture(event: PointerEvent) {
  if (gesture?.pointerId !== event.pointerId) return
  const x = event.clientX - gesture.x
  const y = Math.abs(event.clientY - gesture.y)
  if (Math.abs(x) > 9 || y > 9) clearTimeout(pressTimer)
  if (y > 16 && y > Math.abs(x)) return clearGesture()
  dragOffset.value = Math.max(0, Math.min(x, 68))
}

function endMessageGesture(event: PointerEvent) {
  if (gesture?.pointerId !== event.pointerId) return
  const message = gesture.message
  const shouldReply = dragOffset.value >= 50
  clearGesture()
  if (shouldReply) beginReply(message)
}

function beginReply(message: ChatMessage) {
  replying.value = message
  messageActionsDialog.value?.close()
  composerInput.value?.focus()
}

function toggleFavorite(message: ChatMessage) {
  favorites.value = favorites.value.includes(message.id)
    ? favorites.value.filter((id) => id !== message.id)
    : [...favorites.value, message.id]
  localStorage.setItem(favoritesKey.value, JSON.stringify(favorites.value))
  messageActionsDialog.value?.close()
}

async function reportMessage(message: ChatMessage) {
  reportTarget.value = message.id
  messageActionsDialog.value?.close()
  await nextTick()
  reportControl.value?.open()
}

watch(favoritesKey, (key) => {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(key) ?? '[]')
    favorites.value = Array.isArray(stored) ? stored.filter((id): id is string => typeof id === 'string') : []
  } catch {
    favorites.value = []
  }
  clearGesture()
  replying.value = null
  actionMessage.value = null
  messageActionsDialog.value?.close()
}, { immediate: true })

const listEl = ref<HTMLElement | null>(null)
const menuOpen = ref(false)
const activeInvitation = ref(false)
const streakToolbar = ref<HTMLElement | null>(null)
const profileReportControl = ref<InstanceType<typeof ReportButton> | null>(null)

function reportProfile() {
  menuOpen.value = false
  profileReportControl.value?.open()
}
const confirming = ref(false)
const unmatching = ref(false)
const unmatchError = ref('')

const statusText = computed(() => {
  if (typing.value) return 'Escribiendo...'
  return conv.value?.online ? 'En línea' : 'Fuera de línea'
})

const scrollToBottom = async (smooth = true) => {
  await nextTick()
  listEl.value?.scrollTo?.({ top: listEl.value.scrollHeight, behavior: smooth ? 'smooth' : 'auto' })
}

const mergeMessages = (id: string, messages: ChatMessage[]) => {
  const chat = store.getById(id)
  if (!chat) return
  const unique = new Map(chat.messages.map((message) => [message.id, message]))
  for (const message of messages) unique.set(message.id, message)
  chat.messages = [...unique.values()].sort((a, b) => a.sentAt - b.sentAt || a.id.localeCompare(b.id))
}

const advanceRead = (id: string, side: 'me' | 'other', messageId: string | null) => {
  const conversation = store.getById(id)
  if (!conversation || !messageId) return
  const cursors = conversation.readThrough ?? { me: null, other: null }
  const previous = cursors[side]
  if (!previous || messageId > previous) conversation.readThrough = { ...cursors, [side]: messageId }
}

const markVisibleRead = async () => {
  const conversation = conv.value
  const connection = socket
  if (store.useMocks || !conversation || !connection?.connected || document.hidden ||
    !document.hasFocus() || reading) return

  const last = conversation.messages.reduce<string | null>((latest, message) =>
    message.from === 'them' && (!latest || message.id > latest) ? message.id : latest, null)
  if (!last || last <= (conversation.readThrough?.me ?? '')) return
  reading = last
  let acknowledged = false
  try {
    const response = await connection.timeout(5000).emitWithAck('message:read', {
      matchId: conversation.id, messageId: last,
    })
    if (socket === connection && response.ok) {
      advanceRead(conversation.id, 'me', response.receipt.messageId)
      acknowledged = true
    }
  } catch {
    // La siguiente reconexión o interacción puede volver a intentar.
  } finally {
    if (socket === connection) {
      reading = undefined
      if (acknowledged) void markVisibleRead()
    }
  }
}

const send = async () => {
  const id = conv.value?.id
  const clean = text.value.trim()
  if (!id || (!clean && !photo.value) || sending.value) return
  const quoted = replying.value
  if (photo.value && !store.useMocks) return sendPhoto(id, clean, quoted)
  if (store.useMocks) {
    store.sendMessage(id, clean, quoted ? { messageId: quoted.id, from: quoted.from, text: messageSummary(quoted) } : undefined)
    replying.value = null
    text.value = ''
    return
  }
  const connection = socket
  if (!connection?.connected) return
  if (pending?.matchId !== id || pending.text !== clean || pending.replyTo !== quoted?.id) {
    pending = { matchId: id, text: clean, clientMessageId: randomUuid(), ...(quoted ? { replyTo: quoted.id } : {}) }
  }
  sendError.value = ''
  sending.value = true
  try {
    const result: SendResult = await connection.timeout(8000).emitWithAck('message:send', pending)
    if (socket !== connection) return
    if (!result.ok) {
      sendError.value = result.error.message
      return
    }
    mergeMessages(id, [messageFromApi(result.message, auth.user.id)])
    pending = undefined
    if (text.value.trim() === clean) text.value = ''
    if (replying.value === quoted) replying.value = null
  } catch {
    if (socket === connection) sendError.value = 'No recibimos confirmación. Puedes reintentar el envío.'
  } finally {
    if (socket === connection) sending.value = false
  }
}

const askUnmatch = () => {
  menuOpen.value = false
  unmatchError.value = ''
  confirming.value = true
}

const doUnmatch = async () => {
  const id = conv.value?.id
  if (!id || unmatching.value) return
  unmatching.value = true
  unmatchError.value = ''
  try {
    if (await store.unmatch(id) && route.params.id === id) {
      confirming.value = false
      await router.replace('/chats')
    }
  } catch (error) {
    unmatchError.value = error instanceof Error ? error.message : 'No pudimos deshacer el match.'
  } finally {
    unmatching.value = false
  }
}

watch(
  () => [conv.value?.messages.length, typing.value],
  () => {
    if (conv.value) store.markRead(conv.value.id)
    scrollToBottom()
  }
)

watch([() => route.params.id, () => auth.token, retryConnection], async ([id, token], _, onCleanup) => {
  if (store.useMocks || typeof id !== 'string' || !token) return
  const controller = new AbortController()
  onCleanup(() => {
    controller.abort()
    socket?.disconnect()
    socket = undefined
    pending = undefined
    connected.value = false
    sending.value = false
    sendError.value = ''
    text.value = ''
    clearPhoto()
    reading = undefined
  })
  await store.refresh(id)
  if (controller.signal.aborted || !store.getById(id)) return
  const userId = auth.user.id
  const connection = io(new URL(apiUrl, window.location.origin).origin, { auth: { token } })
  socket = connection
  connection.on('connect', async () => {
    connected.value = true
    sendError.value = ''
    try {
      const history = await loadHistory(token, userId, id, controller.signal)
      if (!controller.signal.aborted) {
        mergeMessages(id, history.messages)
        advanceRead(id, 'me', history.readThrough.me)
        advanceRead(id, 'other', history.readThrough.other)
        void markVisibleRead()
      }
    } catch {
      if (!controller.signal.aborted) sendError.value = 'No pudimos actualizar el historial del chat.'
    }
  })
  connection.on('disconnect', () => {
    connected.value = false
    if (!connection.active && !controller.signal.aborted) {
      sendError.value = 'La conexión se cerró. Vuelve a abrir el chat para reconectar.'
    }
  })
  connection.on('connect_error', () => {
    sendError.value = 'No pudimos conectar al chat.'
  })
  connection.on('message:read', (receipt: Receipt) => {
    if (receipt.matchId === id) advanceRead(id, receipt.readerId === userId ? 'me' : 'other', receipt.messageId)
  })
  connection.on('message:new', (message: ApiMessage) => {
    if (message.matchId === id) mergeMessages(id, [messageFromApi(message, userId)])
  })
  connection.on('message:updated', (message: ApiMessage) => {
    if (message.matchId !== id) return
    const current = store.getById(id)?.messages.find((item) => item.id === message.id)
    const updated = messageFromApi(message, userId)
    if (current?.status) updated.status = current.status
    mergeMessages(id, [updated])
  })
}, { immediate: true })

watch(() => conv.value?.messages, () => { void markVisibleRead() }, { flush: 'post' })

onMounted(() => {
  document.addEventListener('visibilitychange', markVisibleRead)
  window.addEventListener('focus', markVisibleRead)
  if (conv.value) {
    store.markRead(conv.value.id)
    scrollToBottom(false)
  }
})
onUnmounted(() => {
  clearGesture()
  clearPhoto()
  document.removeEventListener('visibilitychange', markVisibleRead)
  window.removeEventListener('focus', markVisibleRead)
})
</script>

<style scoped>
.chat-page {
  height: 100vh;
  height: 100dvh;
  display: flex;
  justify-content: center;
}

.chat-shell {
  width: 100%;
  max-width: 560px;
  height: 100%;
  display: flex;
  flex-direction: column;
}

.chat-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 12px 16px;
  border-bottom: 1px solid var(--rm-border);
}

.icon-btn {
  width: 44px;
  height: 44px;
  flex-shrink: 0;
  border-radius: 999px;
  border: 1px solid var(--rm-border);
  background: var(--rm-bg);
  color: var(--rm-text);
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: border-color 0.2s;
}
.icon-btn:hover {
  border-color: var(--rm-text);
}

.who {
  color: var(--rm-text);
  text-decoration: none;
  flex: 1;
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
}
.avatar-wrap {
  position: relative;
  flex-shrink: 0;
}
.avatar {
  width: 46px;
  height: 46px;
  border-radius: 999px;
  object-fit: cover;
  display: block;
}
.online-dot {
  position: absolute;
  right: 0;
  bottom: 0;
  width: 12px;
  height: 12px;
  border-radius: 999px;
  background: var(--rm-success);
  border: 2px solid var(--rm-bg);
}
a.who:hover h1 { color: var(--rm-accent-dark); }

.who-text {
  display: flex;
  flex-direction: column;
  min-width: 0;
}
.who-text h1 {
  margin: 0;
  font-family: var(--font-heading);
  font-weight: var(--rm-weight-medium);
  font-size: 26px;
  line-height: 1.05;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.status {
  font-size: 12px;
  color: var(--rm-text-muted);
}
.status.live {
  color: var(--rm-success);
}

.streak-toolbar:empty { display: none; }
.streak-toolbar { flex-shrink: 0; }
.menu-wrap {
  position: relative;
  flex-shrink: 0;
}
.menu-backdrop {
  position: fixed;
  inset: 0;
  z-index: 10;
}
.menu {
  position: absolute;
  top: 52px;
  right: 0;
  z-index: 11;
  min-width: 210px;
  list-style: none;
  padding: 6px;
  border-radius: 18px;
  background: var(--rm-bg);
  border: 1px solid var(--rm-border);
  box-shadow: 0 10px 30px rgba(20, 18, 20, 0.12);
}
.menu-item {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px 14px;
  border: 0;
  border-radius: 12px;
  background: transparent;
  font-family: var(--font-body);
  font-size: 14px;
  font-weight: var(--rm-weight-strong);
  cursor: pointer;
  text-align: left;
}
.menu-item.danger {
  color: var(--rm-accent);
}
.menu-item:hover {
  background: #fdf3f2;
}

.messages {
  flex: 1;
  overflow-y: auto;
  padding: 20px 16px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.icebreaker {
  margin: auto;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  text-align: center;
  padding: 24px;
}
.ice-avatar {
  width: 96px;
  height: 96px;
  border-radius: 999px;
  object-fit: cover;
  box-shadow: 0 6px 18px rgba(20, 18, 20, 0.15);
}
.icebreaker h2 {
  margin: 0;
  font-family: var(--font-heading);
  font-weight: var(--rm-weight-medium);
  font-size: 30px;
  line-height: 1.1;
}
.icebreaker h2 em {
  font-style: italic;
  color: var(--rm-accent);
}
.icebreaker p {
  font-size: 14px;
  color: var(--rm-text-secondary);
}

.row {
  display: flex;
}
.row.me {
  justify-content: flex-end;
}
.row.them {
  justify-content: flex-start;
}

.bubble {
  max-width: 78%;
  padding: 10px 14px 6px;
  border-radius: 20px;
  font-size: 15px;
  line-height: 1.45;
  overflow-wrap: anywhere;
}
.row.me .bubble {
  background: var(--rm-accent);
  color: #fff;
  border-bottom-right-radius: 6px;
}
.row.them .bubble {
  background: #f4eeed;
  color: var(--rm-text);
  border-bottom-left-radius: 6px;
}

.meta {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 4px;
  margin-top: 2px;
  font-size: 11px;
  opacity: 0.75;
}
.tick {
  opacity: 0.7;
}
.tick.read {
  opacity: 1;
}

.bubble.typing {
  display: flex;
  gap: 5px;
  padding: 14px 16px;
}
.bubble.typing span {
  width: 7px;
  height: 7px;
  border-radius: 999px;
  background: var(--rm-placeholder);
  animation: blink 1.2s infinite ease-in-out;
}
.bubble.typing span:nth-child(2) {
  animation-delay: 0.15s;
}
.bubble.typing span:nth-child(3) {
  animation-delay: 0.3s;
}
@keyframes blink {
  0%, 60%, 100% { opacity: 0.3; transform: translateY(0); }
  30% { opacity: 1; transform: translateY(-3px); }
}

.composer {
  display: flex;
  gap: 10px;
  padding: 12px 16px calc(12px + env(safe-area-inset-bottom, 0px));
  border-top: 1px solid var(--rm-border);
  background: var(--rm-bg);
}
.composer input {
  flex: 1;
  height: 48px;
  padding: 0 20px;
  border: 1px solid var(--rm-border);
  border-radius: 999px;
  background: var(--rm-bg);
  font-family: var(--font-body);
  font-size: 15px;
  color: var(--rm-text);
  transition: border-color 0.2s;
}
.composer input::placeholder {
  color: var(--rm-placeholder);
}
.composer input:focus {
  outline: none;
  border-color: var(--rm-text);
}
.send-btn {
  width: 48px;
  height: 48px;
  flex-shrink: 0;
  border: 0;
  border-radius: 999px;
  background: var(--rm-accent);
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: background 0.2s, opacity 0.2s;
}
.send-btn:hover:not(:disabled) {
  background: var(--rm-accent-dark);
}
.send-btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.not-found {
  margin: auto;
  max-width: 360px;
  padding: 24px;
  display: flex;
  flex-direction: column;
  gap: 20px;
  text-align: center;
}
.not-found h1 {
  margin: 0;
  font-family: var(--font-heading);
  font-weight: var(--rm-weight-medium);
  font-size: 32px;
  line-height: 1.1;
}
.btn-primary {
  height: 54px;
  border: 0;
  border-radius: 999px;
  background: var(--rm-text);
  color: #fff;
  font-family: var(--font-body);
  font-size: 15px;
  font-weight: var(--rm-weight-strong);
  letter-spacing: 0.06em;
  cursor: pointer;
  transition: background 0.2s;
}
.btn-primary:hover {
  background: #000;
}
.message-bubble { touch-action: pan-y; -webkit-touch-callout: none; user-select: none; }
.quoted-message { display: grid; gap: 3px; margin-bottom: 6px; padding: 6px 8px; border-inline-start: 3px solid currentColor; border-radius: 6px; background: #14121412; }
.quoted-message span, .reply-preview p { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; overflow: hidden; overflow-wrap: anywhere; }
.photo-preview { display: flex; align-items: center; gap: 10px; padding: 8px 16px; background: var(--rm-btn-secondary); }
.photo-preview img { width: 52px; height: 52px; flex: none; border-radius: 10px; object-fit: cover; }
.photo-preview > div { flex: 1; min-width: 0; }
.photo-preview p { overflow: hidden; color: var(--rm-text-muted); text-overflow: ellipsis; white-space: nowrap; }
.photo-preview .remove-photo { min-width: 44px; min-height: 44px; border: 0; background: transparent; font-size: 22px; cursor: pointer; }
.view-once-toggle { display: inline-flex; flex: none; align-items: center; gap: 6px; min-height: 40px; padding: 6px 12px; border: 1px solid var(--rm-border); border-radius: 999px; background: var(--rm-bg); color: var(--rm-text-secondary); font: inherit; font-size: 14px; cursor: pointer; }
.view-once-toggle[aria-pressed='true'] { border-color: var(--rm-accent); background: var(--rm-accent); color: white; }
.view-once-toggle:focus-visible { outline: 2px solid var(--rm-accent); outline-offset: 2px; }
.view-once-toggle .badge { display: grid; place-items: center; width: 18px; height: 18px; border: 1.5px dashed currentColor; border-radius: 50%; font-size: 10px; font-weight: 600; }
.photo-input { display: none; }
.attach-btn { display: grid; flex: none; place-items: center; width: 44px; height: 44px; border: 0; border-radius: 50%; background: transparent; color: var(--rm-text-secondary); cursor: pointer; }
.attach-btn:hover:not(:disabled) { background: var(--rm-btn-secondary); color: var(--rm-accent); }
.attach-btn:focus-visible { outline: 2px solid var(--rm-accent); outline-offset: 2px; }
.attach-btn:disabled { opacity: .45; cursor: not-allowed; }
.message-photo { margin-bottom: 4px; }
.reply-preview { display: flex; justify-content: space-between; align-items: center; gap: 8px; padding: 8px 16px; background: var(--rm-btn-secondary); }
.reply-preview > div { min-width: 0; }
.reply-preview button { min-width: 44px; min-height: 44px; border: 0; background: transparent; font-size: 22px; cursor: pointer; }
.message-options { margin: auto; width: min(320px, calc(100% - 32px)); padding: 0; border: 1px solid var(--rm-border); border-radius: 16px; }
.message-options::backdrop { background: #14121460; }
.message-options-panel { display: grid; padding: 8px; }
.message-options-panel button { min-height: 44px; text-align: left; padding: 8px 12px; border: 0; border-radius: 8px; background: var(--rm-bg); color: var(--rm-text); cursor: pointer; }
.message-options-panel button:hover { background: var(--rm-btn-secondary); }
.message-options-panel .report-action { color: var(--rm-accent-dark); }
@media (max-width: 600px) {
  .message-options { margin: auto auto 0; width: 100%; max-width: none; border-radius: 16px 16px 0 0; }
  .message-options-panel { padding-bottom: max(8px, env(safe-area-inset-bottom)); }
}
@media (max-width: 900px) {
  .chat-page { height: 100%; }
}
</style>
