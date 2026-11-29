<template>
  <div class="profile-page">
    <div class="profile-card">
      <div class="form-header">
        <h1>Editar perfil</h1>
        <p>Actualiza tu información cuando quieras</p>
      </div>

      <p v-if="formError" class="form-alert" role="alert">{{ formError }}</p>
      <p v-if="success" class="success-message" role="status">
        Cambios guardados.
      </p>

      <p v-if="loadingProfile" class="loading-text">Cargando tu perfil...</p>

      <ProfileForm
        v-else-if="initial"
        mode="edit"
        :initial="initial"
        :loading="saving"
        :show-mock-fields="useMocks"
        @submit="handleSave"
        @cancel="router.push('/perfil')"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth'
import { editMyProfile, loadMyProfile, saveProfilePreferences } from '../services/profiles'
import ProfileForm from '../components/profile/ProfileForm.vue'
import { emptyProfile } from '../types/profile'
import type { ProfileFormData } from '../types/profile'

const router = useRouter()
const auth = useAuthStore()
const useMocks = import.meta.env.VITE_USE_MOCKS === 'true'

const initial = ref<ProfileFormData | null>(null)
const loadingProfile = ref(true)
const saving = ref(false)
const success = ref(false)
const formError = ref('')

const placeholderPhoto = (label: string) =>
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="500"><rect width="100%" height="100%" fill="#e6e1e3"/><text x="50%" y="50%" font-family="sans-serif" font-size="28" fill="#8a8486" text-anchor="middle">${label}</text></svg>`
  )

onMounted(async () => {
  try {
    if (!useMocks) {
      if (!auth.token) throw new Error('Inicia sesión para editar tu perfil.')
      initial.value = await loadMyProfile(auth.token)
      return
    }

    initial.value = {
      ...emptyProfile(),
      displayName: 'Ana',
      birthDate: '1999-04-12',
      gender: 'female',
      pronouns: 'ella',
      occupation: 'Diseñadora',
      zodiac: 'aries',
      lookingFor: 'relationship',
      bio: 'Me gusta el café, el senderismo y los domingos de cine.',
      interests: ['Senderismo', 'Cine', 'Café'],
      photos: [
        { id: 'p1', url: placeholderPhoto('Foto 1'), isPrimary: true },
        { id: 'p2', url: placeholderPhoto('Foto 2'), isPrimary: false }
      ],
      interestedIn: ['male'],
      ageMin: 22,
      ageMax: 35,
      maxDistanceKm: 30,
      visible: true
    }
  } catch (error) {
    formError.value = error instanceof Error ? error.message : 'No pudimos cargar tu perfil.'
  } finally {
    loadingProfile.value = false
  }
})

const handleSave = async (data: ProfileFormData) => {
  if (saving.value) return
  formError.value = ''
  success.value = false
  saving.value = true
  try {
    if (!useMocks) {
      if (!auth.token) throw new Error('Inicia sesión para editar tu perfil.')
      await editMyProfile(auth.token, data)
      await saveProfilePreferences(auth.token, data)
    }
    initial.value = data
    success.value = true
  } catch (error) {
    formError.value = error instanceof Error ? error.message : 'No pudimos guardar los cambios.'
  } finally {
    saving.value = false
  }
}
</script>

<style scoped>
.profile-page {
  min-height: 100vh;
  display: flex;
  align-items: flex-start;
  justify-content: center;
  padding: 20px;
}

.profile-card {
  width: 100%;
  max-width: var(--rm-content-width);
  display: flex;
  flex-direction: column;
  gap: 28px;
  background: var(--rm-bg);
  border-radius: var(--rm-panel-radius);
  padding: 40px 32px;
  box-shadow: var(--rm-panel-outline);
}

@media (max-width: 380px) {
  .profile-card {
    padding: 32px 20px;
  }
}

.form-header {
  display: flex;
  flex-direction: column;
  gap: 8px;
  text-align: center;
}
.form-header h1 {
  margin: 0;
  font-family: var(--font-heading);
  font-weight: var(--rm-weight-medium);
  font-size: 34px;
  line-height: 1.1;
}
.form-header p {
  margin: 0;
  font-size: 14px;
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

.success-message {
  margin: 0;
  background: var(--rm-success-bg);
  border: 1px solid var(--rm-success);
  color: var(--rm-success);
  padding: 16px;
  border-radius: 14px;
  text-align: center;
  font-size: 14px;
  line-height: 1.5;
}

.loading-text {
  margin: 0;
  text-align: center;
  font-size: 14px;
  color: var(--rm-text-secondary);
}
@media (min-width: 901px) {
  .profile-page { padding: 32px clamp(16px, 4vw, 48px) 56px; }
  .profile-card { box-shadow: none; padding: 0; }
}
</style>