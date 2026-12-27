import { useCallback, useEffect, useRef, useState } from 'react'
import axios from 'axios'
import { useAuth } from '../contexts/AuthContext'
import { useLocation } from '../contexts/LocationContext'
import AutoScrollAlert from '../components/AutoScrollAlert'

type Delivery = { id: number; status: string; restaurantName: string; restaurantAddress: string; deliveryAddress: string; total: number; courierName?: string; courierAssigned?: boolean; courierLatitude?: number; courierLongitude?: number; courierLocationUpdatedAt?: string }
const API = '/api/v1/orders'
const nextAction: Record<string, { label: string; status: string }> = { READY: { label: 'Picked up order', status: 'PICKED_UP' }, PICKED_UP: { label: 'Start delivery', status: 'IN_TRANSIT' }, IN_TRANSIT: { label: 'Mark arrived', status: 'ARRIVED' }, ARRIVED: { label: 'Complete delivery', status: 'DELIVERED' } }
const money = (amount: number) => `₹${Number(amount).toFixed(2)}`

export default function CourierDashboard() {
  const { user, token } = useAuth()
  const { location } = useLocation()
  const [deliveries, setDeliveries] = useState<Delivery[]>([])
  const [error, setError] = useState('')
  const [working, setWorking] = useState<number | null>(null)
  const deliveriesRef = useRef<Delivery[]>([])
  const locationRef = useRef(location)
  const isCourier = user?.role === 'COURIER'
  deliveriesRef.current = deliveries
  locationRef.current = location

  const loadDeliveries = useCallback(async () => {
    if (!token || !isCourier) return
    try {
      const response = await axios.get<Delivery[]>(`${API}/courier/active`, { headers: { Authorization: `Bearer ${token}` } })
      setDeliveries(response.data)
      setError('')
    } catch (cause) {
      setError(axios.isAxiosError(cause) && cause.response?.status === 403 ? 'Sign in with a courier account to view deliveries.' : 'Could not load live deliveries from the order service.')
    }
  }, [token, isCourier])

  useEffect(() => {
    void loadDeliveries()
    if (!token || !isCourier) return
    const timer = window.setInterval(() => { void loadDeliveries() }, 5_000)
    return () => window.clearInterval(timer)
  }, [loadDeliveries, token, isCourier])

  useEffect(() => {
    if (!token || !isCourier) return
    const sendLocation = () => {
      const currentLocation = locationRef.current
      const moving = deliveriesRef.current.filter(delivery => ['PICKED_UP', 'IN_TRANSIT', 'ARRIVED'].includes(delivery.status))
      if (!currentLocation || currentLocation.source === 'area' || moving.length === 0) return
      void Promise.all(moving.map(delivery => axios.put(`${API}/${delivery.id}/courier-location`, {
        latitude: currentLocation.latitude, longitude: currentLocation.longitude
      }, { headers: { Authorization: `Bearer ${token}` } }).catch(cause => console.warn('Courier GPS update failed:', cause))))
    }
    const timer = window.setInterval(sendLocation, 10_000)
    return () => window.clearInterval(timer)
  }, [token, isCourier])

  async function accept(delivery: Delivery) {
    if (!token) return
    setWorking(delivery.id)
    try {
      await axios.post(`${API}/${delivery.id}/accept`, {}, { headers: { Authorization: `Bearer ${token}` } })
      await loadDeliveries()
    } catch (cause) {
      setError(axios.isAxiosError(cause) && cause.response?.status === 409 ? 'Another courier has already accepted this order.' : 'Could not accept this delivery. Refresh and try again.')
      await loadDeliveries()
    } finally { setWorking(null) }
  }

  async function updateStatus(delivery: Delivery) {
    const action = nextAction[delivery.status]
    if (!action || !token) return
    setWorking(delivery.id)
    try {
      await axios.patch(`${API}/${delivery.id}/status`, { status: action.status }, { headers: { Authorization: `Bearer ${token}` } })
      await loadDeliveries()
    } catch {
      setError('The delivery status could not be updated. Refresh and try again.')
    } finally { setWorking(null) }
  }

  return <main className="min-h-screen bg-[#f8f6f2] pb-12"><header className="border-b border-stone-200 bg-white"><div className="section-shell py-7"><p className="eyebrow">Delivery workspace</p><h1 className="mt-1 text-3xl font-extrabold">Courier dashboard</h1><p className="mt-2 text-slate-600">Accept a ready order, then update each handoff as it happens.</p></div></header><div className="section-shell max-w-5xl py-7">
    {!user && <p className="rounded-2xl bg-amber-50 p-4 text-amber-800">Sign in with a courier account to continue.</p>}
    {user && !isCourier && <p className="rounded-2xl bg-amber-50 p-4 text-amber-800">This account does not have the courier role.</p>}
    {error && <AutoScrollAlert message={error} className="mb-5 rounded-2xl border border-red-100 bg-red-50 p-4 text-red-700" />}
    {isCourier && <><div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-100 bg-emerald-50 p-4 text-sm text-emerald-900"><span className="font-semibold">{location?.source === 'area' ? 'Selected delivery area · live GPS not enabled' : location ? `Location sharing active · accuracy ${Math.round(location.accuracy)} m` : 'Waiting for this device location'}</span><span>Order queue refreshes every 5 seconds</span></div>{deliveries.length === 0 ? <div className="surface-card p-10 text-center"><div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-orange-100 text-2xl text-[#c83f26]">✓</div><h2 className="mt-4 text-xl font-extrabold">You’re all caught up</h2><p className="mt-2 text-slate-600">No ready orders are waiting for a courier.</p></div> : <div className="space-y-4">{deliveries.map(delivery => {
      const isAvailable = delivery.status === 'READY' && !delivery.courierAssigned
      const action = delivery.status === 'READY' ? (isAvailable ? 'Accept delivery' : 'Picked up order') : nextAction[delivery.status]?.label
      return <article key={delivery.id} className="surface-card p-5 sm:p-6"><div className="flex flex-wrap items-start justify-between gap-5"><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><span className="text-sm font-extrabold text-[#c83f26]">Order #{delivery.id}</span><span className="rounded-full bg-stone-100 px-3 py-1 text-xs font-bold text-slate-600">{delivery.status.replace(/_/g, ' ')}</span>{delivery.courierAssigned && <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">Assigned to you</span>}</div><h2 className="mt-3 text-xl font-extrabold">{delivery.restaurantName}</h2><div className="mt-3 grid gap-3 rounded-2xl bg-[#faf8f5] p-4 text-sm sm:grid-cols-2"><p><span className="block text-xs font-bold uppercase tracking-wider text-slate-400">Pickup</span><span className="mt-1 block leading-6 text-slate-700">{delivery.restaurantAddress}</span></p><p><span className="block text-xs font-bold uppercase tracking-wider text-slate-400">Drop-off</span><span className="mt-1 block leading-6 text-slate-700">{delivery.deliveryAddress}</span></p></div><p className="mt-4 font-extrabold text-slate-900">{money(delivery.total)}</p></div>{action && <button disabled={working === delivery.id} onClick={() => isAvailable ? void accept(delivery) : void updateStatus(delivery)} className="btn-primary min-w-40 disabled:opacity-60">{working === delivery.id ? 'Updating…' : action}</button>}</div></article>
    })}</div>}</>}
  </div></main>
}
