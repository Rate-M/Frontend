import type { VerificationStatus, DocumentType, CaptureSlot } from '../types/verification'

const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3000/api'
const USE_MOCKS = import.meta.env.VITE_USE_MOCKS === 'true'

const VALID_STATUSES: VerificationStatus[] = ['idle', 'pending', 'approved', 'rejected']

export class UnauthorizedError extends Error {
  constructor() {
    super('No autorizado')
    this.name = 'UnauthorizedError'
  }
}

export class AccountSuspendedError extends Error {}

export function getToken(): string | null {
  return localStorage.getItem('token')
}

function normalize(raw: unknown): VerificationStatus {
  return VALID_STATUSES.includes(raw as VerificationStatus) ? (raw as VerificationStatus) : 'idle'
}

export async function getVerificationStatus(): Promise<VerificationStatus> {
  if (USE_MOCKS) {
    await new Promise((resolve) => setTimeout(resolve, 300))
    return normalize(localStorage.getItem('mock_verification_status') ?? 'pending')
  }

  const response = await fetch(`${API_URL}/auth/verification-status`, {
    headers: { Authorization: `Bearer ${getToken()}` }
  })

  if (response.status === 401) throw new UnauthorizedError()

  if (!response.ok) throw new Error('No pudimos consultar tu verificación.')

  const data = (await response.json()) as { verificationStatus: unknown }
  return normalize(data.verificationStatus)
}
export async function getCurrentVerification(token: string): Promise<VerificationStatus> {
  const response = await fetch(API_URL + '/verification/sessions/current', {
    headers: { Authorization: 'Bearer ' + token },
    cache: 'no-store',
  })
  if (response.status === 401) throw new UnauthorizedError()
  if (response.status === 403) {
    const details = await response.json().catch(() => null)
    if (details?.code === 'ACCOUNT_SUSPENDED') {
      throw new AccountSuspendedError(details.message ?? 'Tu cuenta está suspendida.')
    }
  }
  if (!response.ok) throw new Error('No pudimos consultar tu verificación.')
  return normalize((await response.json()).status)
}

export async function requestIdentityVerification(
  token: string, documentType: DocumentType, captures: Record<CaptureSlot, string | null>,
): Promise<void> {
  const headers = { Authorization: 'Bearer ' + token }
  const body = new FormData()
  body.set('documentType', documentType)
  body.set('evidenceRetention', '7d-from-submission')
  for (const [slot, photo] of Object.entries(captures)) {
    if (photo) body.set(slot, await (await fetch(photo)).blob(), slot + '.jpg')
  }

  const consent = await fetch(API_URL + '/consents/biometric', { method: 'POST', headers })
  if (!consent.ok) throw new Error('No pudimos guardar tu autorización.')

  const response = await fetch(API_URL + '/verification/sessions', {
    method: 'POST',
    headers,
    body,
  })
  if (response.ok) return

  const data = await response.json().catch(() => null)
  throw new Error(response.status >= 500
    ? 'La verificación no está disponible. Intenta de nuevo más tarde.'
    : data?.message ?? 'No pudimos solicitar la verificación.')
}
