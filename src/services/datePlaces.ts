import type { PlaceCategory } from '../types/places'

type SearchCategory = Exclude<PlaceCategory, 'museo'>

const apiUrl = (import.meta.env.VITE_API_URL ?? 'http://localhost:3000/api').replace(/\/$/, '')

export interface DatePlace {
  id: string
  name: string
  category: SearchCategory
  address: string
  coordinates: [number, number]
}

export async function loadDatePlaces(token: string, category: SearchCategory, signal: AbortSignal): Promise<DatePlace[]> {
  return (await loadDatePlaceArea(token, category, signal)).places
}

export async function loadDatePlaceArea(token: string, category: SearchCategory, signal: AbortSignal) {
  async function get<T>(path: string): Promise<T> {
    const response = await fetch(apiUrl + path, {
      headers: { Authorization: 'Bearer ' + token }, signal,
    })
    if (!response.ok) throw new Error('No pudimos consultar los lugares cercanos.')
    return response.json()
  }

  const { location } = await get<{ location?: { coordinates?: [number, number] } }>('/profiles/me')
  const coordinates = location?.coordinates
  if (!coordinates || coordinates.length !== 2) {
    throw new Error('Comparte tu ubicación desde Descubrimiento para consultar lugares cercanos.')
  }
  const [longitude, latitude] = coordinates
  const query = new URLSearchParams({ lat: String(latitude), lng: String(longitude), category })
  const { places } = await get<{ places: {
    _id: string
    name: string
    category: SearchCategory
    address: string
    location: { coordinates: [number, number] }
  }[] }>('/places/community?' + query)
  const nearby = places.map((place) => ({
    id: place._id,
    name: place.name,
    category: place.category,
    address: place.address,
    coordinates: place.location.coordinates,
  }))
  return { coordinates, places: nearby }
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
