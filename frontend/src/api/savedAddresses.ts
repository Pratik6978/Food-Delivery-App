import axios from 'axios'

export type SavedAddress = {
  id: string
  label: string
  line1: string
  line2: string
  area: string
  city: string
  state: string
  postalCode: string
  isDefault: boolean
  latitude?: number
  longitude?: number
}

const addressesUrl = (userId: number) => `/api/v1/users/${userId}/addresses`
const cacheKey = (userId: number) => `saved-addresses-${userId}`
const migrationKey = (userId: number) => `saved-addresses-migrated-${userId}`

export function readSavedAddressCache(userId: number): SavedAddress[] {
  try {
    const saved = localStorage.getItem(cacheKey(userId))
    return saved ? JSON.parse(saved) as SavedAddress[] : []
  } catch {
    return []
  }
}

export async function loadSavedAddresses(
  userId: number,
  token: string,
  legacyAddress?: string
): Promise<SavedAddress[]> {
  const headers = { Authorization: `Bearer ${token}` }
  if (localStorage.getItem(migrationKey(userId)) !== 'true') {
    const cachedAddresses = readSavedAddressCache(userId)
    const addressesToImport = cachedAddresses.length || !legacyAddress?.trim()
      ? cachedAddresses
      : [{
          id: `legacy-${userId}`,
          label: 'Home',
          line1: legacyAddress.trim(),
          line2: '',
          area: '',
          city: '',
          state: '',
          postalCode: '',
          isDefault: true
        }]
    await axios.post(`${addressesUrl(userId)}/import`, addressesToImport, { headers })
    localStorage.setItem(migrationKey(userId), 'true')
  }

  const response = await axios.get<SavedAddress[]>(addressesUrl(userId), { headers })
  localStorage.setItem(cacheKey(userId), JSON.stringify(response.data))
  return response.data
}

export async function replaceSavedAddresses(
  userId: number,
  token: string,
  addresses: SavedAddress[]
): Promise<SavedAddress[]> {
  const response = await axios.put<SavedAddress[]>(addressesUrl(userId), addresses, {
    headers: { Authorization: `Bearer ${token}` }
  })
  localStorage.setItem(cacheKey(userId), JSON.stringify(response.data))
  return response.data
}
