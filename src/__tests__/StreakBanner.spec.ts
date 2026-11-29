// @vitest-environment jsdom
import { mount } from '@vue/test-utils'
import { createPinia } from 'pinia'
import { ref } from 'vue'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'
import StreakBanner from '../components/chat/StreakBanner.vue'
import { useChatStore } from '../stores/chat'
import type { ChatMessage } from '../types/chat'

const threshold = ref<number | null>(3)
vi.mock('../composables/useStreakThreshold', () => ({
  useStreakThreshold: () => ({ threshold, loading: ref(false) }),
}))

const conversationId = 'match-de-prueba'
const now = new Date(2026, 10, 27, 12)

function messagesOn(daysAgo: number, ...senders: ChatMessage['from'][]): ChatMessage[] {
  const date = new Date(2026, 10, 27 - daysAgo, 10)
  return senders.map((from, index) => ({
    id: `${daysAgo}-${index}`,
    sentAt: date.getTime(),
    text: 'Hola',
    from,
  }))
}

function renderBanner(messages: ChatMessage[], exists = true, streakDays?: number) {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(now)
  const pinia = createPinia()
  const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/', component: { template: '<div />' } }] })
  useChatStore(pinia).conversations = exists
    ? [{ id: conversationId, name: 'Alex', photo: '', online: false, unread: 0, messages, streakDays }]
    : []
  return mount(StreakBanner, {
    props: { conversationId },
    global: { plugins: [pinia, router] },
    attachTo: document.body,
  })
}

afterEach(() => {
  threshold.value = 3
  vi.useRealTimers()
})

describe('Indicador de racha del chat', () => {
  it('oculta el aviso antes de llegar al umbral configurado', () => {
    threshold.value = 5
    const banner = renderBanner([], true, 4)
    expect(banner.find('section').exists()).toBe(false)
    expect(banner.find('.streak-trigger').exists()).toBe(false)
    banner.unmount()
  })

  it('abre el aviso al desbloquearse y permite cerrarlo y volver a abrirlo', async () => {
    threshold.value = 5
    const banner = renderBanner([], true, 3)
    threshold.value = 3
    await banner.vm.$nextTick()
    expect(banner.get('section').isVisible()).toBe(true)
    expect(banner.get('.streak-trigger').text()).toBe('3')
    expect(banner.get('.invite-btn').text()).toBe('Invitar a cita')

    await banner.get('.close-btn').trigger('click')
    expect(banner.get('.streak-trigger').attributes('aria-expanded')).toBe('false')
    expect(banner.get('section').attributes('style')).toContain('display: none')

    await banner.get('.streak-trigger').trigger('click')
    expect(banner.get('.streak-trigger').attributes('aria-expanded')).toBe('true')
    expect(banner.get('section').isVisible()).toBe(true)
    banner.unmount()
  })

  it('mantiene el aviso oculto si no hay un umbral disponible', () => {
    threshold.value = null
    const banner = renderBanner([], true, 5)
    expect(banner.find('section').exists()).toBe(false)
    banner.unmount()
  })

  it('usa la racha guardada aunque el historial disponible sea limitado', () => {
    const banner = renderBanner(messagesOn(0, 'me'), true, 4)
    expect(banner.text()).toContain('4 días seguidos')
    banner.unmount()
  })

  it('oculta el indicador cuando la conversación ya no existe', () => {
    const banner = renderBanner([], false)
    expect(banner.find('section').exists()).toBe(false)
    banner.unmount()
  })
})
