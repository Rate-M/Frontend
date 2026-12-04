<template>
  <main class="activation-page">
    <section class="activation-card" aria-labelledby="activation-title">
      <img :src="logo" alt="Rate&Rated Dating" width="160" />
      <h1 id="activation-title">Activa tu acceso a Soporte</h1>

      <template v-if="completed">
        <p role="status">Tu cuenta de Soporte está activa.</p>
        <RouterLink class="primary" to="/login">Iniciar sesión en Soporte</RouterLink>
      </template>
      <p v-else-if="!token" role="alert">Abre el enlace de invitación que recibiste por correo.</p>
      <form v-else @submit.prevent="activate">
        <p>Elige una contraseña para entrar al panel de Soporte.</p>
        <label>Contraseña
          <input v-model="password" type="password" autocomplete="new-password" minlength="12" maxlength="72" required />
        </label>
        <label>Repite la contraseña
          <input v-model="repeatPassword" type="password" autocomplete="new-password" minlength="12" maxlength="72" required />
        </label>
        <label class="accept">
          <input v-model="accepted" type="checkbox" required />
          <span>Acepto los <button type="button" class="legal-link" @click="legal = 'terms'">términos</button>
            y el <button type="button" class="legal-link" @click="legal = 'privacy'">aviso de privacidad</button>.</span>
        </label>
        <p v-if="error" role="alert" class="error">{{ error }}</p>
        <button class="primary" :disabled="busy">{{ busy ? 'Activando…' : 'Activar cuenta' }}</button>
      </form>
    </section>
    <LegalModal :type="legal" @close="legal = null" />
  </main>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useRoute } from 'vue-router'
import logo from '../assets/Logo Rate&Rated Dating con Corazones copy.png'
import LegalModal from '../components/LegalModal.vue'

const route = useRoute()
const token = ref(route.hash.slice(1))
const password = ref('')
const repeatPassword = ref('')
const accepted = ref(false)
const completed = ref(false)
const busy = ref(false)
const error = ref('')
const legal = ref<'terms' | 'privacy' | null>(null)
const api = (import.meta.env.VITE_API_URL ?? 'http://localhost:3000/api').replace(/\/$/, '')

async function activate() {
  if (busy.value || !accepted.value) return
  if (password.value !== repeatPassword.value) {
    error.value = 'Las contraseñas deben coincidir.'
    return
  }
  if (new TextEncoder().encode(password.value).length > 72) {
    error.value = 'La contraseña es demasiado larga.'
    return
  }

  busy.value = true
  error.value = ''
  try {
    const response = await fetch(api + '/auth/support-invitations/accept', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token: token.value, password: password.value, acceptPrivacy: true, acceptTerms: true }),
    })
    if (!response.ok) {
      const result = await response.json().catch(() => null)
      throw new Error(result?.message ?? 'No pudimos activar tu cuenta.')
    }
    window.history.replaceState(window.history.state, '', route.path)
    token.value = ''
    password.value = ''
    repeatPassword.value = ''
    completed.value = true
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : 'No pudimos activar tu cuenta.'
  } finally {
    busy.value = false
  }
}
</script>

<style scoped>
.activation-page { min-height: 100vh; display: grid; place-items: start center; padding: 24px 16px; }
.activation-card { width: min(100%, 520px); padding: clamp(24px, 6vw, 42px); border: 1px solid var(--rm-border); border-radius: 24px; display: grid; gap: 18px; }
.activation-card img { justify-self: center; max-width: 100%; }
.activation-card h1, .activation-card p { margin: 0; }
.activation-card form, .activation-card label { display: grid; gap: 8px; }
.activation-card form { gap: 15px; }
.activation-card input[type='password'] { width: 100%; padding: 11px 14px; border: 1px solid var(--rm-border); border-radius: 12px; background: var(--rm-bg); color: var(--rm-text); font: inherit; }
.activation-card .accept { grid-template-columns: auto 1fr; align-items: start; }
.legal-link { padding: 0; border: 0; background: transparent; color: var(--rm-accent); font: inherit; text-decoration: underline; cursor: pointer; }
.primary { display: block; padding: 13px 18px; border: 0; border-radius: 999px; background: var(--rm-text); color: white; font: inherit; text-align: center; text-decoration: none; cursor: pointer; }
.error { color: var(--rm-accent); }
</style>
