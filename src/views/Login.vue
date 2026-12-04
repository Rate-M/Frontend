<template>
  <div class="auth-page">
    <section class="auth-brand">
      <div class="brand-content">
        <RouterLink to="/" class="logo-img"><img :src="logoUrl" alt="Rate&amp;Rated Dating" /></RouterLink>

        <div class="brand-copy">
          <h2>Citas reales con <em>gente verificada.</em></h2>
          <ul class="benefits">
            <li>
              <span class="benefit-icon">
                <img :src="shieldIcon" alt="" />
              </span>
              Identidad verificada en cada perfil
            </li>
            <li>
              <span class="benefit-icon">
                <img :src="starIcon" alt="" />
              </span>
              Reseñas mutuas después de cada cita
            </li>
            <li>
              <span class="benefit-icon">
                <img :src="pinIcon" alt="" />
              </span>
              Lugares seguros para la primera cita
            </li>
          </ul>
        </div>
      </div>

      <span class="copyright">© Rate&amp;Rated Dating</span>
    </section>

    <section class="auth-form-side">
      <RouterLink to="/" class="mobile-logo"><img :src="logoUrl" alt="Rate&amp;Rated Dating" /></RouterLink>

      <div class="auth-form-card">
        <form v-if="!challenge" @submit.prevent="handleLogin" class="auth-form" novalidate>
          <div class="form-header">
            <h1>Bienvenida de vuelta</h1>
            <p>Inicia sesión para ver tus matches y citas.</p>
          </div>

          <p v-if="formError" class="form-alert" role="alert">{{ formError }}</p>

          <div class="field">
            <label for="login-email">Correo electrónico</label>
            <div class="input-wrap">
              <img class="input-icon" :src="mailIcon" alt="" />
              <input
                id="login-email"
                v-model="form.email"
                type="email"
                placeholder="tu@correo.com"
                autocomplete="email"
                :class="{ invalid: errors.email }"
                :aria-invalid="!!errors.email"
                aria-describedby="login-email-error"
                @blur="validateEmail"
              />
            </div>
            <span v-if="errors.email" id="login-email-error" class="field-error">{{ errors.email }}</span>
          </div>

          <div class="field">
            <label for="login-password">Contraseña</label>
            <div class="input-wrap password-field">
              <img class="input-icon" :src="lockIcon" alt="" />
              <input
                id="login-password"
                v-model="form.password"
                :type="showPassword ? 'text' : 'password'"
                placeholder="••••••••"
                autocomplete="current-password"
                :class="{ invalid: errors.password }"
                :aria-invalid="!!errors.password"
                aria-describedby="login-password-error"
                @blur="validatePassword"
              />
              <button
                type="button"
                class="toggle-visibility"
                :aria-label="showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'"
                @click="showPassword = !showPassword"
              >
                <img :src="eyeIcon" alt="" />
              </button>
            </div>
            <span v-if="errors.password" id="login-password-error" class="field-error">{{ errors.password }}</span>
          </div>

          <router-link to="/recuperar" class="forgot-link">¿Olvidaste tu contraseña?</router-link>

          <div class="actions">
            <button type="submit" class="btn-primary" :disabled="loading">
              {{ loading ? 'Iniciando sesión...' : 'Iniciar sesión' }}
            </button>
            <router-link to="/registro" class="btn-secondary">Crear cuenta</router-link>
          </div>
        </form>
        <form v-else class="auth-form" @submit.prevent="handleLogin">
          <div class="form-header">
            <h1>Verifica tu acceso</h1>
            <p>{{ recovery ? 'Ingresa uno de tus códigos de recuperación.' : 'Abre Google Authenticator e ingresa el código de Rate&Rated.' }}</p>
          </div>
          <p v-if="formError" class="form-alert" role="alert">{{ formError }}</p>
          <div class="field">
            <label for="login-code">{{ recovery ? 'Código de recuperación' : 'Código de 6 dígitos' }}</label>
            <div class="input-wrap">
              <input id="login-code" ref="codeInput" v-model.trim="code" :inputmode="recovery ? 'text' : 'numeric'"
                :maxlength="recovery ? 20 : 6" autocomplete="one-time-code" required />
            </div>
          </div>
          <button class="btn-primary" :disabled="loading">Verificar</button>
          <button type="button" class="btn-secondary" :disabled="loading" @click="switchCode">
            {{ recovery ? 'Usar Google Authenticator' : 'Usar un código de recuperación' }}
          </button>
          <button type="button" class="btn-secondary" :disabled="loading" @click="backToLogin">Volver al inicio de sesión</button>
        </form>


      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, nextTick } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth'
import logoUrl from '../assets/Logo Rate&Rated Dating con Corazones copy.png'
import shieldIcon from '../assets/figma/91469.svg'
import starIcon from '../assets/figma/cf9f6.svg'
import pinIcon from '../assets/figma/d5a83.svg'
import mailIcon from '../assets/figma/512d9.svg'
import lockIcon from '../assets/figma/66db4.svg'
import eyeIcon from '../assets/figma/5ce6d.svg'

const apiUrl = import.meta.env.VITE_API_URL ?? 'http://localhost:3000/api'
const useMocks = import.meta.env.VITE_USE_MOCKS === 'true'
const router = useRouter()
const authStore = useAuthStore()

const form = reactive({
  email: '',
  password: ''
})

const errors = reactive({
  email: '',
  password: ''
})

const loading = ref(false)
const showPassword = ref(false)
const formError = ref('')
const challenge = ref('')
const code = ref('')
const recovery = ref(false)
const codeInput = ref<HTMLInputElement>()

function backToLogin() {
  challenge.value = ''
  recovery.value = false
  code.value = ''
  formError.value = ''
}

function switchCode() {
  recovery.value = !recovery.value
  code.value = ''
  formError.value = ''
  codeInput.value?.focus()
}

const validateEmail = () => {
  if (!form.email.trim()) {
    errors.email = 'El correo es requerido'
  } else if (!/\S+@\S+\.\S+/.test(form.email.trim())) {
    errors.email = 'Ingresa un correo válido'
  } else {
    errors.email = ''
  }
}

const validatePassword = () => {
  if (!form.password) {
    errors.password = 'La contraseña es requerida'
  } else if (form.password.length < 8) {
    errors.password = 'La contraseña debe tener al menos 8 caracteres'
  } else {
    errors.password = ''
  }
}

const handleLogin = async () => {
  if (loading.value) return
  formError.value = ''
  if (challenge.value) {
    const format = recovery.value ? /^[a-f0-9]{20}$/i : /^\d{6}$/
    if (!format.test(code.value)) {
      formError.value = 'Ingresa un código válido.'
      return
    }
  } else {
    validateEmail()
    validatePassword()
    if (errors.email || errors.password) return
  }

  loading.value = true

  try {
    const email = form.email.trim()
    if (useMocks) {
      authStore.login('fake-token', { email, name: 'Usuario', verified: true })
    } else {
      const response = await fetch(`${apiUrl}/auth/login${challenge.value ? '/totp' : ''}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(challenge.value ? { challenge: challenge.value, code: code.value } : { email, password: form.password }),
      })
      const data = await response.json()
      if (response.status === 202 && data.mfaRequired && typeof data.challenge === 'string') {
        challenge.value = data.challenge
        form.password = ''
        await nextTick()
        codeInput.value?.focus()
        return
      }
      if (!response.ok || typeof data.token !== 'string' || !data.user?.id) {
        formError.value = data.message ?? 'No pudimos iniciar tu sesión. Verifica tus datos.'
        return
      }
      authStore.login(data.token, {
        ...data.user,
        verified: data.user.verificationStatus === 'approved',
      })
    }
    await router.push(['moderator', 'admin'].includes(authStore.user?.role) ? '/soporte/reportes' : '/descubrir')
  } catch {
    formError.value = 'No pudimos conectar con el servidor. Intenta de nuevo.'
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.auth-page {
  min-height: 100vh;
  display: grid;
  grid-template-columns: 1fr;
}

.auth-brand {
  display: none;
}

.logo-img,
.mobile-logo {
  display: block;
  flex-shrink: 0;
}

.logo-img { width: min(100%, clamp(250px, 27vw, 390px)); align-self: center; }

.mobile-logo {
  width: min(100%, 280px);
  margin: 0 auto 24px;
}

.logo-img img,
.mobile-logo img {
  display: block;
  width: 100%;
  height: auto;
}

.brand-content {
  margin: auto 0;
  display: flex;
  flex-direction: column;
  gap: 40px;
}

.brand-copy {
  display: flex;
  flex-direction: column;
  gap: 28px;
  max-width: 480px;
}

.brand-copy h2 {
  margin: 0;
  font-family: var(--font-heading);
  font-weight: var(--rm-weight-medium);
  font-size: 44px;
  line-height: 1.08;
}
.brand-copy h2 em {
  font-style: italic;
  color: var(--rm-accent);
}

.benefits {
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.benefits li {
  display: flex;
  align-items: center;
  gap: 16px;
  font-size: 15px;
  color: var(--rm-text-body);
}

.benefit-icon {
  width: 44px;
  height: 44px;
  flex-shrink: 0;
  border-radius: 999px;
  border: 1px solid var(--rm-accent);
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--rm-text);
}

.copyright {
  font-size: 12px;
  color: var(--rm-text-muted);
}

.auth-form-side {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 40px 20px;
}

.auth-form-card {
  width: 100%;
  max-width: 400px;
  display: flex;
  flex-direction: column;
  gap: 22px;
  background: var(--rm-bg);
  border-radius: 28px;
  padding: 28px 22px 24px;
  box-shadow: var(--rm-panel-outline);
}

.auth-form {
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.form-header {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-bottom: 4px;
  text-align: center;
}

.form-header h1 {
  margin: 0;
  font-family: var(--font-heading);
  font-weight: var(--rm-weight-medium);
  font-size: 40px;
  line-height: 1.05;
}

.form-header p {
  margin: 0;
  font-size: 15px;
  color: var(--rm-text-secondary);
}

.form-alert {
  margin: 0;
  padding: 12px 16px;
  border-radius: 12px;
  background: #fbeaea;
  border: 1px solid var(--rm-accent);
  color: var(--rm-accent-dark);
  font-size: 13px;
}

.field {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.field label {
  font-size: 13px;
  font-weight: var(--rm-weight-strong);
  letter-spacing: 0.02em;
}

.input-wrap {
  position: relative;
  display: flex;
  align-items: center;
}

.input-icon {
  position: absolute;
  left: 18px;
  color: var(--rm-text-muted);
  pointer-events: none;
}

.input-wrap input {
  width: 100%;
  height: 52px;
  box-sizing: border-box;
  padding: 0 18px 0 48px;
  border: 1px solid var(--rm-border);
  border-radius: 999px;
  background: var(--rm-bg);
  font-family: var(--font-body);
  font-size: 15px;
  color: var(--rm-text);
  transition: border-color 0.2s;
}

.password-field input {
  padding-right: 52px;
}

.input-wrap input::placeholder {
  color: var(--rm-placeholder);
}

.input-wrap input:focus {
  outline: none;
  border-color: var(--rm-text);
}

.input-wrap input.invalid {
  border-color: var(--rm-accent);
}

.toggle-visibility {
  position: absolute;
  right: 4px;
  width: 44px;
  height: 44px;
  border: 0;
  background: transparent;
  color: var(--rm-text-muted);
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  padding: 0;
}

.field-error {
  font-size: 12px;
  color: var(--rm-accent);
}

.forgot-link {
  align-self: flex-end;
  font-size: 13px;
  color: var(--rm-text-muted);
  text-decoration: none;
}
.forgot-link:hover {
  color: var(--rm-accent-dark);
}

.actions {
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin-top: 4px;
}

.btn-primary,
.btn-secondary {
  height: 54px;
  border-radius: 999px;
  font-family: var(--font-body);
  font-size: 15px;
  font-weight: var(--rm-weight-strong);
  letter-spacing: 0.06em;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  text-decoration: none;
  border: 0;
  transition: background 0.2s, opacity 0.2s;
}

.btn-primary {
  background: var(--rm-text);
  color: #fff;
}
.btn-primary:hover:not(:disabled) {
  background: #000;
}
.btn-primary:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.btn-secondary {
  background: var(--rm-btn-secondary);
  color: var(--rm-text);
}
.btn-secondary:hover {
  background: var(--rm-surface-active);
}

.btn-secondary { background: #b91f32; color: white; }
.btn-secondary:hover { background: #9d192a; color: white; }
.input-wrap input { border-color: #ece4e2; }
.input-wrap input:autofill { box-shadow: 0 0 0 100px white inset; }

@media (min-width: 900px) {
  .auth-page {
    min-height: 100dvh;
    grid-template-columns: minmax(0, 1fr) minmax(340px, 400px);
    column-gap: clamp(28px, 6.25vw, 80px);
    padding: 40px clamp(36px, 9.375vw, 120px) 40px clamp(28px, 5vw, 64px);
  }
  .auth-brand { display: grid; grid-template-rows: 1fr auto; gap: 24px; }
  .brand-content { place-self: center; width: min(100%, 520px); margin: 0; gap: 12px; }
  .brand-copy { width: 100%; max-width: 520px; }
  .brand-copy h2 { font-size: clamp(38px, 4.0625vw, 52px); line-height: 1.15; text-align: center; }
  .benefits { align-self: center; gap: 16px; }
  .benefits li { gap: 14px; font-size: 14px; }
  .benefit-icon { width: 40px; height: 40px; }
  .mobile-logo { display: none; }
  .auth-form-side { padding: 0; }
  .auth-form-card { box-shadow: none; padding: 0; }
  .form-header { text-align: left; gap: 6px; margin-bottom: 6px; }
  .form-header h1 { font-size: clamp(32px, 3.125vw, 40px); line-height: 1.15; font-weight: var(--rm-weight-strong); }
  .form-header p, .field label, .forgot-link { font-size: 12px; }
  .auth-form { gap: 14px; }
  .field { gap: 8px; }
  .input-wrap input { height: 51px; padding-left: 44px; font-size: 14px; }
  .actions { gap: 14px; margin-top: 0; }
  .btn-primary, .btn-secondary { height: 47px; font-size: 14px; letter-spacing: 0; }
}
</style>
