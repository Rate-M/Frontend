import { createRouter, createWebHistory } from 'vue-router'
import LandingPage from '../views/LandingPage.vue'
import ActivateSupportView from '../views/ActivateSupportView.vue'
import Login from '../views/Login.vue'
import Register from '../views/Register.vue'
import ForgotPassword from '../views/ForgotPassword.vue'
import ResetPassword from '../views/ResetPassword.vue'
import ProfileCreateView from '../views/ProfileCreateView.vue'
import SettingsView from '../views/SettingsView.vue'
import PublicProfileView from '../views/PublicProfileView.vue'
import MyProfileView from '../views/MyProfileView.vue'
import ProfilePhotosView from '../views/ProfilePhotosView.vue'
import ProfileEditView from '../views/ProfileEditView.vue'
import VerificationView from '../views/VerificationView.vue'
import VerifyEmailView from '../views/VerifyEmailView.vue'
import EmailConfirmedView from '../views/EmailConfirmedView.vue'
import Discover from '../views/Discover.vue'
import NotificationsView from '../views/NotificationsView.vue'
import ChatView from '../views/ChatView.vue'
import ChatsView from '../views/ChatsView.vue'
import PlacesView from '../views/PlacesView.vue'
import DateInviteView from '../views/DateInviteView.vue'
import DatesView from '../views/DatesView.vue'
import VerifyDateView from '../views/VerifyDateView.vue'
import { useAuthStore } from '../stores/auth'
import { getVerificationStatus, UnauthorizedError } from '../services/verification.services'
import SupportReportsView from '../views/SupportReportsView.vue'
import ReviewView from '../views/ReviewView.vue'

const routes = [
  { path: '/', name: 'Landing', component: LandingPage },
  { path: '/soporte/reportes', name: 'SupportReports', component: SupportReportsView },
  { path: '/activar-soporte', name: 'ActivateSupport', component: ActivateSupportView },
  { path: '/login', name: 'Login', component: Login },
  { path: '/registro', name: 'Register', component: Register },
  { path: '/recuperar', name: 'ForgotPassword', component: ForgotPassword },
  { path: '/cambiar-contrasena/:token', name: 'ResetPassword', component: ResetPassword, alias: '/recuperar/:token' },
  { path: '/confirmar-correo', name: 'VerifyEmail', component: VerifyEmailView },
  { path: '/confirmar-correo/:token', name: 'EmailConfirmed', component: EmailConfirmedView },
  { path: '/verificacion', name: 'Verification', component: VerificationView },
  { path: '/perfiles/:id', name: 'PublicProfile', component: PublicProfileView },
  { path: '/perfil', name: 'MyProfile', component: MyProfileView },
  { path: '/ajustes', name: 'Settings', component: SettingsView },
  { path: '/perfil/crear', name: 'ProfileCreate', component: ProfileCreateView },
  { path: '/perfil/fotos', name: 'ProfilePhotos', component: ProfilePhotosView },
  { path: '/perfil/editar', name: 'ProfileEdit', component: ProfileEditView },
  { path: '/descubrir', name: 'Discover', component: Discover },
  { path: '/notificaciones', name: 'Notifications', component: NotificationsView },
  { path: '/chats', name: 'Chats', component: ChatsView },
  { path: '/chat/:id', name: 'Chat', component: ChatView },
  { path: '/lugares', name: 'Places', component: PlacesView },
  { path: '/cita/nueva', name: 'DateInvite', component: DateInviteView },
  { path: '/cita/:id/verificar', name: 'VerifyDate', component: VerifyDateView },
  { path: '/cita/:id/calificar', name: 'Review', component: ReviewView },
  { path: '/citas', name: 'Dates', component: DatesView },
]

const router = createRouter({
  history: createWebHistory(),
  scrollBehavior(to) {
    if (to.name === 'Landing') return to.hash ? { el: to.hash } : { top: 0 }
    if (to.name === 'PublicProfile' || to.name === 'ProfilePhotos' || to.name === 'MyProfile' || to.name === 'Login' || to.name === 'Register' || to.name === 'Settings') return { top: 0 }
  },
  routes,
})

const apiUrl = import.meta.env.VITE_API_URL ?? 'http://localhost:3000/api'
const useMocks = import.meta.env.VITE_USE_MOCKS === 'true'
const profileRoutes = new Set(['Discover', 'ProfileCreate', 'ProfileEdit', 'ProfilePhotos', 'PublicProfile', 'MyProfile', 'Settings',
  'Notifications', 'Chats', 'Chat', 'Places', 'DateInvite', 'Dates'])

router.beforeEach(async (to) => {
  if (!useMocks && (to.name === 'VerifyDate' || to.name === 'Review')) {
    return { name: useAuthStore().token ? 'Dates' : 'Login' }
  }
  if (to.name === 'SupportReports') {
    const auth = useAuthStore()
    if (!auth.token) return { name: 'Login' }
    return ['moderator', 'admin'].includes(auth.user?.role) ? true : { name: 'Discover' }
  }

  if (useMocks || typeof to.name !== 'string' || !profileRoutes.has(to.name)) return true
  const auth = useAuthStore()
  if (!auth.token) return { name: 'Login' }

  try {
    if (await getVerificationStatus() !== 'approved') return { name: 'Verification' }
    if (to.name === 'ProfileCreate') return true

    const response = await fetch(apiUrl + '/profiles/me', {
      headers: { Authorization: 'Bearer ' + auth.token },
    })
    if (response.status === 404) return { name: 'ProfileCreate' }
    if (response.status === 401) throw new UnauthorizedError()
    return true
  } catch (error) {
    if (error instanceof UnauthorizedError) {
      auth.logout()
      return { name: 'Login' }
    }
    return { name: 'Verification' }
  }
})

export default router