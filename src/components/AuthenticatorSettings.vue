<template>
  <section class="authenticator" aria-labelledby="authenticator-title">
    <h3 id="authenticator-title">Google Authenticator</h3>
    <p v-if="enabled !== null" role="status">{{ enabled ? 'Verificación en dos pasos activa' : 'Verificación en dos pasos desactivada' }}</p>
    <p v-if="error" role="alert">{{ error }}</p>

    <template v-if="recoveryCodes.length">
      <h4>Códigos de recuperación</h4>
      <p>Guárdalos ahora. Cada código se puede usar una vez si pierdes acceso a Google Authenticator.</p>
      <ul class="recovery">
        <li v-for="value in recoveryCodes" :key="value"><code>{{ value }}</code></li>
      </ul>
      <button type="button" @click="recoveryCodes = []">Ya los guardé</button>
    </template>

    <form v-else-if="editing" @submit.prevent="submit">
      <label v-if="!secret">Confirma tu contraseña
        <input v-model="password" type="password" autocomplete="current-password" required />
      </label>
      <template v-if="secret">
        <p>Escanea el QR en Google Authenticator o ingresa la clave manualmente.</p>
        <img v-if="qr" :src="qr" width="184" height="184" alt="Código QR de configuración de Google Authenticator" />
        <code class="manual">{{ secret }}</code>
      </template>
      <label v-if="secret || enabled">{{ enabled ? 'Código de Authenticator o de recuperación' : 'Código de 6 dígitos' }}
        <input v-model.trim="code" :inputmode="enabled ? 'text' : 'numeric'" :maxlength="enabled ? 20 : 6"
          autocomplete="one-time-code" required />
      </label>
      <div class="buttons">
        <button :disabled="busy">{{ enabled ? 'Confirmar desactivación' : secret ? 'Confirmar activación' : 'Generar código QR' }}</button>
        <button type="button" :disabled="busy" @click="resetForm">Cancelar</button>
      </div>
    </form>
    <button v-else-if="enabled !== null" type="button" @click="editing = true">{{ enabled ? 'Desactivar' : 'Configurar' }}</button>
    <button v-else-if="error" type="button" @click="load">Reintentar</button>
    <p v-else role="status">Consultando estado…</p>
  </section>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useAuthStore } from '../stores/auth'

const auth = useAuthStore()
const base = import.meta.env.VITE_API_URL ?? 'http://localhost:3000/api'
const enabled = ref<boolean | null>(null)
const editing = ref(false)
const busy = ref(false)
const error = ref('')
const password = ref('')
const code = ref('')
const secret = ref('')
const qr = ref('')
const recoveryCodes = ref<string[]>([])

async function request(path = '', body?: Record<string, string>) {
  const response = await fetch(`${base}/auth/mfa${path}`, {
    method: body ? 'POST' : 'GET',
    headers: { Authorization: `Bearer ${auth.token}`, 'Content-Type': 'application/json' },
    body: body && JSON.stringify(body),
    cache: 'no-store',
  })
  const result = await response.json()
  if (!response.ok) throw new Error(result.message ?? 'No pudimos completar la solicitud.')
  return result
}

async function load() {
  error.value = ''
  try {
    enabled.value = (await request()).enabled
  } catch (err) {
    error.value = err instanceof Error ? err.message : 'No pudimos consultar el estado.'
  }
}

function resetForm() {
  editing.value = false
  password.value = code.value = secret.value = qr.value = error.value = ''
}

async function submit() {
  if (busy.value) return
  busy.value = true
  error.value = ''
  try {
    if (!enabled.value && !secret.value) {
      const result = await request('/setup', { password: password.value })
      password.value = ''
      secret.value = result.secret
      try {
        const { default: QRCode } = await import('qrcode')
        qr.value = await QRCode.toDataURL(result.uri, { width: 184 })
      } catch {
        // The manual key remains available if QR rendering fails.
      }
      return
    }
    const result = enabled.value
      ? await request('/disable', { password: password.value, code: code.value })
      : await request('/enable', { code: code.value })
    auth.login(result.token, { ...auth.user, ...result.user, verified: result.user.verificationStatus === 'approved' })
    enabled.value = !enabled.value
    recoveryCodes.value = result.recoveryCodes ?? []
    resetForm()
  } catch (err) {
    error.value = err instanceof Error ? err.message : 'No pudimos completar la solicitud.'
  } finally {
    busy.value = false
  }
}

onMounted(load)
</script>

<style scoped>
.authenticator { display: grid; gap: 10px; padding: 20px 0; border-top: 1px solid var(--rm-border); }
.authenticator h3, .authenticator h4, .authenticator p { margin: 0; }
.authenticator form, .authenticator label { display: grid; gap: 8px; }
.authenticator form { max-width: 420px; }
.authenticator input, .authenticator button { padding: 9px 14px; border: 1px solid var(--rm-border); border-radius: 12px; }
.authenticator button { justify-self: start; color: var(--rm-text); background: var(--rm-btn-secondary); }
.buttons { display: flex; flex-wrap: wrap; gap: 8px; }
.manual, .recovery { overflow-wrap: anywhere; }
.recovery { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 8px; padding: 0; list-style: none; }
[role="alert"] { color: var(--rm-accent-dark); }
</style>
