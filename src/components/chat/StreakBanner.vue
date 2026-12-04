<template>
  <Teleport :to="toolbarTarget ?? 'body'" :disabled="!toolbarTarget">
    <button v-if="unlocked" ref="trigger" type="button" class="streak-trigger"
      :aria-label="`Ver racha de ${days} días`" :aria-expanded="visible" :aria-controls="panelId"
      @click="visible = true">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M12 2c1 4-2 5.4-2 8 0 1 .6 1.7 1.5 2-.1-1.9 1.7-3.3 2.6-4.8 1.4 2.8 4.9 4.6 4.9 8a7 7 0 1 1-14 0c0-4.7 4-6.3 7-13.2Z" />
      </svg>
      {{ days }}
    </button>
  </Teleport>

  <Transition name="streak-panel">
    <section v-if="unlocked" v-show="visible" :id="panelId" class="streak" aria-label="Racha desbloqueada" aria-live="polite">
      <div class="row">
        <span class="panel-flame" aria-hidden="true">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor">
            <path d="M12 3c.8 3.4 4.5 5.2 4.5 9.8a4.5 4.5 0 01-9 0c0-1.7.7-2.9 1.8-3.9.2 1.2.9 1.8 1.7 2C11.2 9 11 6 12 3z" />
          </svg>
        </span>
        <div class="streak-copy">
          <p class="title">{{ days }} {{ days === 1 ? 'día seguido' : 'días seguidos' }} escribiéndose</p>
          <p class="hint">{{ subtitle }}</p>
        </div>
        <span class="count" aria-hidden="true">{{ days }}</span>
        <button type="button" class="close-btn" aria-label="Cerrar aviso de racha" @click="close">×</button>
      </div>
      <progress class="progress" :value="threshold ?? 1" :max="threshold ?? 1"
        aria-label="Progreso para desbloquear Invitar a cita"></progress>
      <p class="hint">{{ inviteBlocked ? 'Ya tienen una invitación o cita activa en este chat.' : '¡Desbloqueado! Ya pueden planear su cita.' }}</p>
      <button v-if="!inviteBlocked" type="button" class="invite-btn" @click="goInvite">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor"
          stroke-width="1.6" stroke-linecap="round" aria-hidden="true">
          <rect x="3.5" y="5" width="17" height="15" rx="2.5" />
          <path d="M3.5 10h17M8 3v4M16 3v4" />
        </svg>
        Invitar a cita
      </button>
    </section>
  </Transition>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useChatStore } from '../../stores/chat'
import { useStreakThreshold } from '../../composables/useStreakThreshold'

const props = defineProps<{ conversationId: string; toolbarTarget?: HTMLElement | null; inviteBlocked?: boolean }>()

const { threshold } = useStreakThreshold()
const router = useRouter()
const store = useChatStore()
const persistedDays = computed(() => store.getById(props.conversationId)?.streakDays)
const localStreak = computed(() => persistedDays.value === undefined ? store.streakOf(props.conversationId) : null)
const days = computed(() => persistedDays.value ?? localStreak.value?.days ?? 0)
const subtitle = computed(() => {
  if (persistedDays.value !== undefined) return 'La racha se actualiza al cerrar cada día.'
  return localStreak.value?.doneToday ? '¡Hoy ya cumplieron! Vuelvan mañana.' : 'Escribe hoy para no perder la racha.'
})
const unlocked = computed(() => threshold.value !== null && days.value >= threshold.value)
const panelId = computed(() => 'streak-panel-' + props.conversationId)
const visible = ref(false)
const trigger = ref<HTMLButtonElement | null>(null)

watch([() => props.conversationId, unlocked], ([, open]) => {
  visible.value = open
}, { immediate: true })

function close() {
  visible.value = false
  trigger.value?.focus()
}

function goInvite() {
  if (unlocked.value && !props.inviteBlocked) router.push({ path: '/cita/nueva', query: { con: props.conversationId } })
}
</script>

<style scoped>
.streak-trigger, .close-btn {
  min-width: 44px;
  min-height: 44px;
  border: 0;
  border-radius: 999px;
  color: var(--rm-accent-dark);
  cursor: pointer;
}
.streak-trigger { display: inline-flex; align-items: center; justify-content: center; gap: 4px; padding-inline: 8px; background: var(--rm-btn-secondary); font-weight: var(--rm-weight-heading); }
.streak-trigger:hover, .close-btn:hover { background: var(--rm-surface-active); }
.close-btn { background: transparent; font-size: 24px; }
.streak { margin: 10px 16px 0; display: grid; gap: 10px; padding: 14px 16px; border: 1px solid var(--rm-btn-secondary); border-radius: 20px; background: #fdf3f2; }
.row { display: flex; justify-content: space-between; align-items: center; gap: 8px; }
.panel-flame { display: grid; place-items: center; width: 40px; height: 40px; flex-shrink: 0; border-radius: 50%; border: 1px solid var(--rm-accent); color: var(--rm-accent); }
.streak-copy { flex: 1; min-width: 0; }
.count { color: var(--rm-accent); font-size: 26px; font-weight: var(--rm-weight-strong); }
.progress { width: 100%; height: 8px; accent-color: var(--rm-accent); }
.title { font-size: 14px; font-weight: var(--rm-weight-strong); }
.hint { font-size: 12px; color: var(--rm-text-secondary); margin-top: 4px; }
.invite-btn { display: flex; align-items: center; justify-content: center; gap: 8px; min-height: 44px; padding: 8px 14px; border: 0; border-radius: 999px; background: var(--rm-text); color: white; font-weight: var(--rm-weight-strong); cursor: pointer; }
.streak-panel-enter-active, .streak-panel-leave-active { transition: opacity 160ms ease, transform 160ms ease; }
.streak-panel-enter-from, .streak-panel-leave-to { opacity: 0; transform: translateY(-5px); }
@media (prefers-reduced-motion: reduce) {
  .streak-panel-enter-active, .streak-panel-leave-active { transition: none; }
}
</style>
