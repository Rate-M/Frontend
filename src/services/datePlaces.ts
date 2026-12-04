import type { PlaceCategory } from '../types/places'

type SearchCategory = Exclude<PlaceCategory, 'museo'>

const apiUrl = (import.meta.env.VITE_API_URL ?? 'http://localhost:3000/api').replace(/\/$/, '')

export interface DatePlace {
  id: string
  name: string
  category: SearchCategory
  address: string
  coordinates: [number, number]
  photos: string[]
}

interface CatalogPlace {
  _id: string
  name: string
  category: SearchCategory
  address: string
  location: { coordinates: [number, number] }
  photos?: string[]
}

function toDatePlace(place: CatalogPlace): DatePlace {
  return {
    id: place._id,
    name: place.name,
    category: place.category,
    address: place.address,
    coordinates: place.location.coordinates,
    photos: place.photos?.map((filename) => placePhotoUrl(place._id, filename)) ?? [],
  }
}

async function get<T>(token: string, path: string, signal: AbortSignal, errorMessage: string): Promise<T> {
  const response = await fetch(apiUrl + path, {
    headers: { Authorization: 'Bearer ' + token }, signal,
  })
  if (!response.ok) throw new Error(errorMessage)
  return response.json()
}

export async function loadDatePlaces(token: string, category: SearchCategory, signal: AbortSignal): Promise<DatePlace[]> {
  return (await loadDatePlaceArea(token, category, signal)).places
}

export async function loadDatePlaceArea(token: string, category: SearchCategory | 'all', signal: AbortSignal) {
  const error = 'No pudimos consultar los lugares cercanos.'
  const { location } = await get<{ location?: { coordinates?: [number, number] } }>(token, '/profiles/me', signal, error)
  const coordinates = location?.coordinates
  if (!coordinates || coordinates.length !== 2) {
    throw new Error('Comparte tu ubicación desde Descubrimiento para consultar lugares cercanos.')
  }
  const [longitude, latitude] = coordinates
  const query = new URLSearchParams({ lat: String(latitude), lng: String(longitude) })
  if (category !== 'all') query.set('category', category)
  const { places } = await get<{ places: CatalogPlace[] }>(token, '/places/community?' + query, signal, error)
  return { coordinates, places: places.map(toDatePlace) }
}

export async function loadPlaceCatalog(token: string, category: SearchCategory | 'all', search: string,
  signal: AbortSignal, before?: string) {
  const query = new URLSearchParams({ q: search })
  if (category !== 'all') query.set('category', category)
  if (before) query.set('before', before)
  const { places, nextCursor } = await get<{ places: CatalogPlace[]; nextCursor: string | null }>(
    token, '/places/community/catalog?' + query, signal, 'No pudimos consultar el catálogo de lugares.',
  )
  return { places: places.map(toDatePlace), nextCursor }
}

export async function loadCatalogPlace(token: string, id: string, signal: AbortSignal) {
  const { place } = await get<{ place: CatalogPlace }>(
    token, '/places/community/' + encodeURIComponent(id), signal, 'El lugar seleccionado no está disponible.',
  )
  return toDatePlace(place)
}

export interface AddressMatch {
  label: string
  latitude: number
  longitude: number
}

export async function searchPlaceAddress(token: string, address: string): Promise<AddressMatch[]> {
  const response = await fetch(apiUrl + '/places/address-search', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
    body: JSON.stringify({ address }),
  })
  const data = await response.json().catch(() => null)
  if (!response.ok || !Array.isArray(data?.results)) {
    throw new Error(data?.message ?? 'No pudimos buscar esa dirección.')
  }
  return data.results
}

export async function proposeDatePlace(token: string, place: {
  name: string
  category: SearchCategory
  address: string
  latitude: number
  longitude: number
}) {
  const response = await fetch(apiUrl + '/places/proposals', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
    body: JSON.stringify(place),
  })
  if (!response.ok) {
    const error = await response.json().catch(() => null)
    throw new Error(error?.message ?? 'No pudimos enviar el lugar a Soporte.')
  }
}

export function openStreetMapLink([longitude, latitude]: [number, number]) {
  return `https://www.openstreetmap.org/?mlat=${latitude}&mlon=${longitude}#map=17/${latitude}/${longitude}`
}


export function placePhotoUrl(id: string, filename: string) {
  return `${apiUrl}/places/community/${encodeURIComponent(id)}/photos/${encodeURIComponent(filename)}`
}

export function placeMapEmbed([longitude, latitude]: [number, number], marker = true) {
  const params = new URLSearchParams({
    bbox: [Math.max(-180, longitude - 0.008), Math.max(-90, latitude - 0.006),
      Math.min(180, longitude + 0.008), Math.min(90, latitude + 0.006)].join(','),
    layer: 'mapnik',
  })
  if (marker) params.set('marker', [latitude, longitude].join(','))
  return `https://www.openstreetmap.org/export/embed.html?${params}`
}
