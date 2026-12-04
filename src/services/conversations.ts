import { placeholderPhoto } from '../types/discover'
import type { ChatMessage, Conversation } from '../types/chat'

const apiUrl = (import.meta.env.VITE_API_URL ?? 'http://localhost:3000/api').replace(/\/$/, '')

export interface ApiMessage {
  matchId: string
  id: string
  senderId: string
  text: string
  photo?: boolean
  viewOnce?: { opened: boolean; expired: boolean }
  createdAt: string
  reply?: { messageId: string; senderId: string; text: string }
}

interface Match {
  id: string
  users: string[]
}

interface ActiveConversation {
  id: string
  otherUserId: string
  lastMessage: ApiMessage
  streakDays: number
}

async function get<T>(path: string, token: string, signal: AbortSignal): Promise<T> {
  const response = await fetch(apiUrl + path, { headers: { Authorization: 'Bearer ' + token }, signal })
  if (!response.ok) throw new Error('No pudimos consultar tus conversaciones.')
  return response.json()
}

async function allPages<T>(
  path: string, token: string, signal: AbortSignal,
  items: (page: Record<string, unknown>) => T[],
) {
  const result: T[] = []
  let before: string | null = null
  do {
    const page: Record<string, unknown> = await get(
      path + (before ? '?before=' + encodeURIComponent(before) : ''), token, signal,
    )
    result.push(...items(page))
    before = typeof page.nextCursor === 'string' ? page.nextCursor : null
  } while (before)
  return result
}

export function messageFromApi(message: ApiMessage, userId: string): ChatMessage {
  const from = message.senderId === userId ? 'me' : 'them'
  return {
    id: message.id, from, text: message.text, sentAt: Date.parse(message.createdAt),
    ...(message.photo ? { photo: true } : {}),
    ...(message.viewOnce ? { viewOnce: { ...message.viewOnce } } : {}),
    ...(from === 'me' ? { status: 'sent' } : {}),
    ...(message.reply ? { reply: {
      messageId: message.reply.messageId,
      from: message.reply.senderId === userId ? 'me' : 'them',
      text: message.reply.text,
    } } : {}),
  }
}

export async function loadMatchProfile(otherId: string, token: string, signal: AbortSignal) {
  const profile = await get<{ name: string; photos: string[] }>(
    '/profiles/' + encodeURIComponent(otherId), token, signal,
  )
  const photo = profile.photos?.[0]
  return {
    name: profile.name,
    photo: photo ? new URL(photo, new URL(apiUrl, window.location.origin).origin).href : undefined,
  }
}

export async function loadConversations(token: string, userId: string, signal: AbortSignal): Promise<Conversation[]> {
  const [matches, active] = await Promise.all([
    allPages('/matches', token, signal, (page) => page.matches as Match[]),
    allPages('/conversations', token, signal, (page) => page.conversations as ActiveConversation[]),
  ])
  const byMatch = new Map(active.map((conversation) => [conversation.id, conversation]))
  return Promise.all(matches.map(async (match): Promise<Conversation> => {
    const conversation = byMatch.get(match.id)
    const otherId = conversation?.otherUserId ?? match.users.find((id) => id !== userId)
    const profile = otherId
      ? await loadMatchProfile(otherId, token, signal).catch(() => null)
      : null
    const name = profile?.name || 'Tu match'
    return {
      id: match.id, otherUserId: otherId, name, online: false, unread: 0,
      photo: profile?.photo ?? placeholderPhoto('Match', '#B3202E', '#F8D5D2'),
      messages: conversation ? [messageFromApi(conversation.lastMessage, userId)] : [],
      streakDays: conversation?.streakDays ?? 0,
    }
  }))
}

export async function loadHistory(token: string, userId: string, matchId: string, signal: AbortSignal) {
  const page = await get<{
    messages: ApiMessage[]
    readThrough?: { me: string | null; other: string | null }
  }>(
    '/matches/' + encodeURIComponent(matchId) + '/messages', token, signal,
  )
  return {
    messages: page.messages.map((message) => messageFromApi(message, userId)).reverse(),
    readThrough: page.readThrough ?? { me: null, other: null },
  }
}

export async function deleteMatch(token: string, matchId: string) {
  const response = await fetch(apiUrl + '/matches/' + encodeURIComponent(matchId), {
    method: 'DELETE',
    headers: { Authorization: 'Bearer ' + token },
  })
  if (!response.ok && response.status !== 404) {
    const data = await response.json().catch(() => null)
    throw new Error(data?.message ?? 'No pudimos deshacer el match.')
  }
}

export const MESSAGE_PHOTO_TYPES = ['image/jpeg', 'image/png']
export const MESSAGE_PHOTO_MAX_BYTES = 5 * 1024 * 1024

export function messagePhotoPath(matchId: string, messageId: string) {
  return '/matches/' + encodeURIComponent(matchId) + '/messages/' + encodeURIComponent(messageId) + '/photo'
}

export async function sendPhotoMessage(
  token: string, matchId: string,
  fields: { clientMessageId: string; text?: string; replyTo?: string; viewOnce?: boolean }, photo: File,
): Promise<ApiMessage> {
  const body = new FormData()
  body.set('clientMessageId', fields.clientMessageId)
  if (fields.text) body.set('text', fields.text)
  if (fields.replyTo) body.set('replyTo', fields.replyTo)
  if (fields.viewOnce) body.set('viewOnce', 'true')
  body.set('photo', photo)
  const response = await fetch(apiUrl + '/matches/' + encodeURIComponent(matchId) + '/messages/photo', {
    method: 'POST', headers: { Authorization: 'Bearer ' + token }, body,
  })
  const data = await response.json().catch(() => null)
  if (!response.ok || !data?.message) throw new Error(data?.message ?? 'No pudimos enviar la foto.')
  return data.message
}
