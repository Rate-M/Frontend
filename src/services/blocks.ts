const api = (import.meta.env.VITE_API_URL ?? 'http://localhost:3000/api').replace(/\/$/, '')

export interface BlockedProfile {
  id: string
  name: string
}

export async function requestBlocks(token: string, method = 'GET', id?: string) {
  const response = await fetch(api + '/users/me/blocks' + (id ? '/' + encodeURIComponent(id) : ''), {
    method,
    headers: { Authorization: 'Bearer ' + token },
  })
  if (!response.ok) {
    const data = await response.json().catch(() => null)
    throw new Error(data?.message ?? 'No pudimos actualizar los bloqueos.')
  }
  return response
}
