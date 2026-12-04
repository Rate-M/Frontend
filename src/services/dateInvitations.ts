const apiUrl = (import.meta.env.VITE_API_URL ?? 'http://localhost:3000/api').replace(/\/$/, '')

export interface ChatInvitation {
  id: string
  direction: 'sent' | 'received'
  placeId?: string
  placeName?: string
  placeCoordinates?: [number, number]
  manualPlace?: string
  startsAt: string
  note: string
  status: 'pending' | 'accepted' | 'declined'
  revision: number
  reviewsComplete?: boolean
  awaitingYourResponse: boolean
}

export type InvitationResponse = { action: 'accept' | 'decline'; revision: number }
  | { action: 'propose'; revision: number; startsAt: string }

export class InvitationError extends Error {
  constructor(message: string, readonly status: number) {
    super(message)
  }
}

async function request<T>(matchId: string, token: string, signal: AbortSignal, id?: string, body?: InvitationResponse): Promise<T> {
  const path = '/matches/' + encodeURIComponent(matchId) + '/invitations'
  const response = await fetch(apiUrl + path + (id ? '/' + encodeURIComponent(id) : ''), {
    method: body ? 'PATCH' : 'GET',
    headers: { Authorization: 'Bearer ' + token, ...(body ? { 'Content-Type': 'application/json' } : {}) },
    body: body ? JSON.stringify(body) : undefined,
    signal,
  })
  const result = await response.json().catch(() => null)
  if (!response.ok || !result) {
    throw new InvitationError(result?.message ?? 'No pudimos consultar o actualizar la cita.', response.status)
  }
  return result
}

export function listInvitations(matchId: string, token: string, signal: AbortSignal) {
  return request<{ invitations: ChatInvitation[]; hasActiveInvitation?: boolean }>(matchId, token, signal)
}

export function respondToInvitation(matchId: string, token: string, signal: AbortSignal, id: string, body: InvitationResponse) {
  return request<ChatInvitation>(matchId, token, signal, id, body)
}

export async function createInvitation(
  matchId: string, token: string, payload: ({ placeId: string } | { manualPlace: string }) & { startsAt: string; note: string },
) {
  const response = await fetch(apiUrl + '/matches/' + encodeURIComponent(matchId) + '/invitations', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
  if (!response.ok) {
    const result = await response.json().catch(() => null)
    throw new InvitationError(result?.message ?? 'No pudimos enviar la invitación.', response.status)
  }
}
