import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react'

export type Coordinates = { latitude: number; longitude: number; accuracy: number; capturedAt: number; source?: 'gps' | 'area' }
type LocationState = {
  location: Coordinates | null
  locationLabel: string
  status: 'idle' | 'requesting' | 'granted' | 'denied' | 'unavailable' | 'error'
  error: string
  retry: () => void
  getCurrentLocation: () => Promise<Coordinates>
  selectDeliveryArea: (coordinates: Pick<Coordinates, 'latitude' | 'longitude'>, label: string) => void
}
const LocationContext = createContext<LocationState | null>(null)
const LOCATION_CACHE_KEY = 'food-delivery-location-v1'
const LOCATION_LABEL_KEY = 'food-delivery-location-label-v1'

function readCachedLocation(): Coordinates | null {
  try {
    const value = localStorage.getItem(LOCATION_CACHE_KEY)
    if (!value) return null
    const parsed = JSON.parse(value) as Coordinates
    if (!Number.isFinite(parsed.latitude) || !Number.isFinite(parsed.longitude)) return null
    return parsed
  } catch { return null }
}

function readCachedLocationLabel() {
  try {
    return localStorage.getItem(LOCATION_LABEL_KEY) || (readCachedLocation() ? 'Current location' : '')
  } catch {
    return ''
  }
}

export function LocationProvider({ children }: { children: ReactNode }) {
  const [location, setLocation] = useState<Coordinates | null>(readCachedLocation)
  const [locationLabel, setLocationLabel] = useState(readCachedLocationLabel)
  const [status, setStatus] = useState<LocationState['status']>(() => readCachedLocation() ? 'granted' : 'idle')
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)
  const watchIdRef = useRef<number | null>(null)

  function saveCurrentLocation(position: GeolocationPosition): Coordinates {
    const current: Coordinates = {
      latitude: position.coords.latitude,
      longitude: position.coords.longitude,
      accuracy: position.coords.accuracy,
      capturedAt: position.timestamp,
      source: 'gps',
    }
    setLocation(current)
    setLocationLabel('Current location')
    setStatus('granted')
    setError('')
    try {
      localStorage.setItem(LOCATION_CACHE_KEY, JSON.stringify(current))
      localStorage.setItem(LOCATION_LABEL_KEY, 'Current location')
    } catch { /* Location can still be used for this page session. */ }
    return current
  }

  useEffect(() => {
    if (attempt === 0) return
    if (!navigator.geolocation) {
      setStatus('unavailable')
      setError('This browser does not support location access. Open the app in a browser that supports GPS location.')
      return
    }
    setStatus('requesting')
    setError('')
    const options: PositionOptions = { enableHighAccuracy: true, timeout: 20_000, maximumAge: 30_000 }
    const watchId = navigator.geolocation.watchPosition(position => {
      saveCurrentLocation(position)
    }, reason => {
      if (reason.code === reason.PERMISSION_DENIED) {
        setStatus('denied')
        setError('Location permission was not granted. You can still choose a delivery area manually.')
      } else if (readCachedLocation()) {
        setStatus('granted')
        setError(reason.code === reason.POSITION_UNAVAILABLE ? 'Using your selected delivery area while GPS reconnects.' : 'Using your selected delivery area while GPS refreshes.')
      } else {
        setStatus('error')
        setError(reason.code === reason.POSITION_UNAVAILABLE ? 'Your device could not determine a location. Turn on location services and retry.' : 'Location access timed out. Check that location services are enabled and retry.')
      }
    }, options)
    watchIdRef.current = watchId
    return () => {
      navigator.geolocation.clearWatch(watchId)
      if (watchIdRef.current === watchId) watchIdRef.current = null
    }
  }, [attempt])

  const retry = () => setAttempt(value => value + 1)

  function getCurrentLocation() {
    return new Promise<Coordinates>((resolve, reject) => {
      if (!navigator.geolocation) {
        const message = 'This browser does not support location access.'
        setStatus('unavailable')
        setError(message)
        reject(new Error(message))
        return
      }
      setStatus('requesting')
      setError('')
      navigator.geolocation.getCurrentPosition(
        position => resolve(saveCurrentLocation(position)),
        reason => {
          const message = reason.code === reason.PERMISSION_DENIED
            ? 'Location permission was not granted. Allow access in your browser and try again.'
            : reason.code === reason.POSITION_UNAVAILABLE
              ? 'Your device could not determine a location. Turn on location services and try again.'
              : 'Location access timed out. Check that location services are enabled and try again.'
          setStatus(reason.code === reason.PERMISSION_DENIED ? 'denied' : 'error')
          setError(message)
          reject(new Error(message))
        },
        { enableHighAccuracy: true, timeout: 20_000, maximumAge: 30_000 }
      )
    })
  }

  function selectDeliveryArea(coordinates: Pick<Coordinates, 'latitude' | 'longitude'>, label: string) {
    if (watchIdRef.current !== null && navigator.geolocation) {
      navigator.geolocation.clearWatch(watchIdRef.current)
      watchIdRef.current = null
    }
    const selected = { ...coordinates, accuracy: 1000, capturedAt: Date.now(), source: 'area' as const }
    setLocation(selected)
    setLocationLabel(label)
    setStatus('granted')
    setError('')
    try {
      localStorage.setItem(LOCATION_CACHE_KEY, JSON.stringify(selected))
      localStorage.setItem(LOCATION_LABEL_KEY, label)
    } catch { /* Location can still be used for this page session. */ }
  }

  return <LocationContext.Provider value={{ location, locationLabel, status, error, retry, getCurrentLocation, selectDeliveryArea }}>{children}</LocationContext.Provider>
}

export function useLocation() {
  const context = useContext(LocationContext)
  if (!context) throw new Error('useLocation must be used inside LocationProvider')
  return context
}
