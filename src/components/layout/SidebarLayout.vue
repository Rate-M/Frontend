<template>
  <div class="sidebar-layout" :class="{ collapsed }">
    <div class="sidebar-frame">
      <header class="sidebar-header">
        <RouterLink to="/descubrir" class="mobile-logo" aria-label="Rate&amp;Rated · Descubrir">
          <img :src="logo" alt="Rate&amp;Rated Dating" />
        </RouterLink>
        <NotificationBell class="mobile-bell" />
        <button type="button" class="sidebar-toggle" :aria-expanded="!collapsed"
          aria-controls="ratem-sidebar" :aria-label="toggleLabel" :title="toggleLabel" @click="toggle">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor"
            stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <rect x="3" y="5" width="18" height="14" rx="2" />
            <path d="M9 5v14" />
          </svg>
        </button>
      </header>
      <div id="ratem-sidebar" class="sidebar-nav" :inert="collapsed">
        <AppSidebar :name="name" />
      </div>
    </div>
    <div class="sidebar-content"><slot /></div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import NotificationBell from '../notifications/NotificationBell.vue'
import { useNotificationsStore } from '../../stores/notifications'
import AppSidebar from './AppSidebar.vue'
import logo from '../../assets/Logo Rate&Rated Dating con Corazones copy.png'

defineProps<{ name?: string }>()

const notifications = useNotificationsStore()
let refreshTimer: ReturnType<typeof setInterval> | undefined

function refreshNotifications() {
  if (!document.hidden && !notifications.loading) void notifications.refresh()
}

onMounted(() => {
  refreshNotifications()
  refreshTimer = setInterval(refreshNotifications, 30_000)
})
onUnmounted(() => clearInterval(refreshTimer))

const preferenceKey = 'ratem.sidebarCollapsed'
const collapsed = ref(localStorage.getItem(preferenceKey) === 'true')
const toggleLabel = computed(() => collapsed.value ? 'Mostrar barra lateral' : 'Ocultar barra lateral')

function toggle() {
  collapsed.value = !collapsed.value
  localStorage.setItem(preferenceKey, String(collapsed.value))
}
</script>

<style scoped>
.sidebar-content { min-width: 0; }
.sidebar-header, .sidebar-nav, .mobile-logo, .mobile-bell { display: none; }
.sidebar-header { background: var(--rm-surface-muted); border-right: 1px solid #ece4e2; }
.sidebar-toggle {
  display: grid;
  place-items: center;
  width: 36px;
  height: 36px;
  border: 0;
  border-radius: 9px;
  background: transparent;
  color: var(--rm-text);
  cursor: pointer;
}
.sidebar-toggle:hover { background: #f3e8e7; }
.sidebar-toggle svg { transition: transform 200ms ease; }
.collapsed .sidebar-toggle svg { transform: scaleX(-1); }

@media (min-width: 901px) {
  .sidebar-layout {
    --sidebar-width: 236px;
    display: grid;
    grid-template-columns: var(--sidebar-width) minmax(0, 1fr);
    min-height: 100dvh;
    transition: grid-template-columns 240ms ease;
  }
  .sidebar-layout.collapsed { --sidebar-width: 52px; }
  .sidebar-frame {
    position: fixed;
    inset: 0 auto 0 0;
    z-index: 8;
    width: var(--sidebar-width);
    display: grid;
    grid-template-rows: 48px minmax(0, 1fr);
    background: var(--rm-surface-muted);
    transition: width 240ms ease;
  }
  .sidebar-header { display: flex; justify-content: flex-end; align-items: center; padding-inline: 7px; }
  .sidebar-nav { display: flex; min-height: 0; overflow: hidden; }
  .sidebar-nav > :first-child { flex-shrink: 0; transition: opacity 180ms ease, transform 240ms ease; }
  .collapsed .sidebar-nav > :first-child { opacity: 0; transform: translateX(-24px); }
  .sidebar-content { grid-column: 2; }
}

@media (max-width: 900px) {
  .sidebar-frame { display: contents; }
  .sidebar-header {
    position: sticky;
    top: 0;
    z-index: 8;
    display: flex;
    align-items: center;
    justify-content: space-between;
    min-height: 56px;
    padding: 4px 12px;
    border-right: 0;
    border-bottom: 1px solid var(--rm-border);
  }
  .mobile-bell { display: flex; margin-inline-start: auto; margin-inline-end: 8px; flex-shrink: 0; }
  .mobile-logo { display: block; position: relative; overflow: hidden; width: 126px; height: 44px; flex-shrink: 0; }
  .mobile-logo img { display: block; width: 100%; height: 100%; object-fit: contain; }
  .sidebar-toggle { width: 44px; height: 44px; }
  .sidebar-nav { display: grid; grid-template-rows: 1fr; transition: grid-template-rows 220ms ease; }
  .collapsed .sidebar-nav { grid-template-rows: 0fr; }
  .sidebar-nav > :first-child { min-height: 0; overflow: hidden; padding-block: 0; }
  .sidebar-nav :deep(.logo) { display: none; }

  .sidebar-layout:has(.chat-page) { display: grid; grid-template-rows: auto auto minmax(0, 1fr); height: 100dvh; }
  .sidebar-layout:has(.chat-page) > .sidebar-content { min-height: 0; }
}
@media (prefers-reduced-motion: reduce) {
  .sidebar-layout, .sidebar-frame, .sidebar-toggle svg, .sidebar-nav, .sidebar-nav > :first-child { transition: none !important; }
}
</style>
