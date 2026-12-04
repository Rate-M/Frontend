<template>
  <aside class="sidebar">
    <RouterLink to="/descubrir" aria-label="Rate&amp;Rated" class="logo">
      <img :src="logo" alt="Rate&amp;Rated Dating" />
    </RouterLink>
    <nav aria-label="Navegación principal">
      <RouterLink v-for="item in navigation" :key="item.to" :to="item.to"
        :class="{ selected: item.routes.includes(String(route.name)) }">
        <img :src="item.icon" alt="" />
        {{ item.label }}
      </RouterLink>
    </nav>
    <RouterLink v-if="auth.isAuthenticated" to="/perfil" class="account" aria-label="Abrir mi perfil">
      <span class="initials" aria-hidden="true">{{ accountName.slice(0, 2).toUpperCase() }}</span>
      <span>{{ accountName }}<small v-if="isVerified">Cuenta verificada</small></span>
    </RouterLink>
    <button v-if="auth.isAuthenticated" type="button" class="sign-out" @click="signOut">
      Cerrar sesión
    </button>
  </aside>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '../../stores/auth'
import { useVerificationStore } from '../../stores/verification'
import { loadMyProfile } from '../../services/profiles'
import logo from '../../assets/Logo Rate&Rated Dating con Corazones copy.png'
import discoverIcon from '../../assets/figma/498c5.svg'
import messagesIcon from '../../assets/figma/b52fb.svg'
import placesIcon from '../../assets/figma/baf32.svg'
import reviewsIcon from '../../assets/figma/8cfcd.svg'
import profileIcon from '../../assets/figma/d53b5.svg'

const props = defineProps<{ name?: string }>()
const route = useRoute()
const router = useRouter()
const auth = useAuthStore()
const verification = useVerificationStore()
const profileName = ref('')
const accountName = computed(() => props.name || profileName.value || auth.user?.name || 'Mi perfil')
const isVerified = computed(() => verification.status === null
  ? auth.user?.verified === true || auth.user?.verificationStatus === 'approved'
  : verification.status === 'approved')

watch([() => auth.token, () => route.name === 'MyProfile'], async ([token, ownProfile], _, onCleanup) => {
  profileName.value = ''
  if (!token || ownProfile || import.meta.env.VITE_USE_MOCKS === 'true') return

  let stale = false
  onCleanup(() => { stale = true })
  try {
    const profile = await loadMyProfile(token)
    if (!stale) profileName.value = profile.displayName
  } catch {
    // Keep the account link usable when the profile is unavailable.
  }
}, { immediate: true })

function signOut() {
  auth.logout()
  return router.replace({ name: 'Login' })
}

const navigation = [
  { to: '/descubrir', label: 'Descubrir', icon: discoverIcon, routes: ['Discover'] },
  { to: '/chats', label: 'Mensajes', icon: messagesIcon, routes: ['Chats', 'Chat'] },
  { to: '/lugares', label: 'Lugares', icon: placesIcon, routes: ['Places'] },
  { to: '/citas', label: 'Mis citas', icon: reviewsIcon, routes: ['Dates', 'Review'] },
  { to: '/perfil', label: 'Mi perfil', icon: profileIcon, routes: ['MyProfile', 'ProfileEdit', 'ProfilePhotos'] },
  { to: '/ajustes', label: 'Ajustes', icon: profileIcon, routes: ['Settings'] },
]
</script>

<style scoped>
.sidebar { display: flex; flex-direction: column; gap: 40px; width: 236px; padding: 32px 16px 24px; border-right: 1px solid #ece4e2; background: var(--rm-surface-muted); }
.logo { display: block; width: 152px; height: 52px; overflow: hidden; align-self: center; position: relative; }
.logo img { display: block; width: 100%; height: 100%; object-fit: contain; }
nav { display: grid; width: 100%; gap: 4px; }
nav a { display: flex; align-items: center; gap: 12px; min-height: 44px; padding: 8px 16px; border-radius: 22px; color: #141414; text-decoration: none; font-size: 14px; font-weight: var(--rm-weight-medium); }
nav a.selected { color: #fff; background: #b91f32; font-weight: var(--rm-weight-strong); }
nav a img { filter: brightness(0); }
nav a.selected img { filter: brightness(0) invert(1); }
.account { display: flex; gap: 12px; align-items: center; margin-top: auto; font-size: 13px; overflow-wrap: anywhere; color: var(--rm-text); text-decoration: none; }
.account:hover { color: var(--rm-accent-dark); }
.sign-out { align-self: center; min-height: 44px; padding: 7px 14px; border: 1px solid var(--rm-text); border-radius: 999px; background: white; color: var(--rm-text); font: inherit; cursor: pointer; }
small { display: block; color: #6e6668; font-size: 12px; }
.initials { display: grid; place-items: center; flex: 0 0 40px; height: 40px; border-radius: 50%; color: #fff; background: #b91f32; font-family: var(--font-heading); }
@media (min-width: 901px) {
  .sidebar { gap: clamp(8px, 4dvh, 40px); }
  .logo, .account, .sign-out { flex-shrink: 0; }
  nav { min-height: 0; overflow-y: auto; }
}
@media (max-width: 900px) {
  .sidebar { width: 100%; align-items: center; border-right: 0; border-bottom: 1px solid #ece4e2; gap: 12px; padding: 0 8px; }
  nav { grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 3px; padding-block: 6px; }
  nav a { justify-content: center; gap: 5px; padding: 5px 2px; border-radius: 10px; font-size: clamp(10px, 2.8vw, 13px); }
  nav a img { width: 16px; height: 16px; flex-shrink: 0; }
  nav a.selected { color: var(--rm-accent-dark); background: var(--rm-surface-active); }
  nav a.selected img { filter: brightness(0); }
  .account { display: none; }
  .sign-out { display: none; }
}
</style>
