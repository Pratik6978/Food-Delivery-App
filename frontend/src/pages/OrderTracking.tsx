import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import axios from 'axios'
import { useAuth } from '../contexts/AuthContext'
import { useLocation } from '../contexts/LocationContext'
import OpenStreetMapDeliveryMap, { type MapPoint } from '../components/OpenStreetMapDeliveryMap'
import ConfirmDialog from '../components/ConfirmDialog'
import AutoScrollAlert from '../components/AutoScrollAlert'

type TrackingInfo = { restaurantId: number; restaurantName: string; deliveryAddress: string; total: number; paymentMethod?: 'CARD' | 'UPI' | 'COD' | 'WALLET'; paymentApp?: string; etaMinutes: number; createdAt: string; deliveryLocation?: MapPoint }
type RefundReceipt = { amountRefunded: number; walletBalance: number }
type LiveOrder = { id: number; status: string; restaurantId: number; restaurantName: string; restaurantAddress: string; restaurantLatitude?: number; restaurantLongitude?: number; deliveryAddress: string; deliveryLatitude?: number; deliveryLongitude?: number; total: number; createdAt: string; updatedAt: string; etaMinutes?: number; estimatedDeliveryAt?: string; courierName?: string; courierAssigned?: boolean; courierLatitude?: number; courierLongitude?: number; courierLocationUpdatedAt?: string }
const stages = [
  { key: 'PLACED', title: 'Order placed', detail: 'The restaurant has received your order.', icon: '01' },
  { key: 'PREPARING', title: 'Preparing your order', detail: 'The kitchen is preparing your food.', icon: '02' },
  { key: 'READY', title: 'Ready for pickup', detail: 'Your order is packed and waiting for a courier.', icon: '03' },
  { key: 'IN_TRANSIT', title: 'On the way', detail: 'Your delivery partner is travelling to your address.', icon: '04' },
  { key: 'DELIVERED', title: 'Delivered', detail: 'Your order has arrived. Enjoy your meal!', icon: '05' },
]
const statusIndex: Record<string, number> = Object.fromEntries(stages.map((stage, index) => [stage.key, index]))
const onTheWayStatuses = ['PICKED_UP', 'IN_TRANSIT', 'ARRIVED']
const money = (amount: number) => `₹${amount.toFixed(2)}`

function parseServerDateTime(value: string): Date {
  return new Date(/(?:Z|[+-]\d{2}:?\d{2})$/i.test(value) ? value : `${value}Z`)
}

function pointAlongRoute(points: MapPoint[], progress: number): MapPoint | null {
  if (!points.length) return null
  if (points.length === 1) return points[0]

  const segments = points.slice(1).map((point, index) => {
    const previous = points[index]
    const meanLatitude = (point.latitude + previous.latitude) / 2 * Math.PI / 180
    return Math.hypot(
      point.latitude - previous.latitude,
      (point.longitude - previous.longitude) * Math.cos(meanLatitude)
    )
  })
  const totalDistance = segments.reduce((sum, distance) => sum + distance, 0)
  if (totalDistance === 0) return points[points.length - 1]

  let remaining = Math.max(0, Math.min(1, progress)) * totalDistance
  for (let index = 0; index < segments.length; index++) {
    const segmentLength = segments[index]
    if (remaining <= segmentLength || index === segments.length - 1) {
      const fraction = segmentLength === 0 ? 0 : remaining / segmentLength
      const start = points[index]
      const end = points[index + 1]
      return {
        latitude: start.latitude + (end.latitude - start.latitude) * fraction,
        longitude: start.longitude + (end.longitude - start.longitude) * fraction,
      }
    }
    remaining -= segmentLength
  }
  return points[points.length - 1]
}

export default function OrderTracking() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { token } = useAuth()
  const { location } = useLocation()
  const [order, setOrder] = useState<TrackingInfo | null>(null)
  const [live, setLive] = useState<LiveOrder | null>(null)
  const [route, setRoute] = useState<MapPoint[]>([])
  const [error, setError] = useState('')
  const [cancelling, setCancelling] = useState(false)
  const [confirmCancel, setConfirmCancel] = useState(false)
  const [cancelError, setCancelError] = useState('')
  const [refundMessage, setRefundMessage] = useState('')
  const [checkingRefund, setCheckingRefund] = useState(false)
  const [now, setNow] = useState(Date.now())
  const lastRouteRequest = useRef(0)
  const lastRouteKey = useRef('')

  useEffect(() => {
    if (!id) return
    const saved = localStorage.getItem(`food-delivery-order-${id}`)
    setOrder(saved ? JSON.parse(saved) as TrackingInfo : null)
    setLive(null)
    const timer = window.setInterval(() => setNow(Date.now()), 5_000)
    return () => window.clearInterval(timer)
  }, [id])

  useEffect(() => {
    if (!id || !token) return
    let active = true
    const refresh = async () => {
      try {
        const response = await axios.get<LiveOrder>(`/api/v1/orders/${id}/tracking`, { headers: { Authorization: `Bearer ${token}` } })
        if (active) {
          setLive(response.data)
          setOrder(current => current || {
            restaurantId: response.data.restaurantId,
            restaurantName: response.data.restaurantName,
            deliveryAddress: response.data.deliveryAddress,
            total: Number(response.data.total),
            etaMinutes: response.data.etaMinutes ?? 45,
            createdAt: response.data.createdAt,
            deliveryLocation: response.data.deliveryLatitude != null && response.data.deliveryLongitude != null
              ? { latitude: response.data.deliveryLatitude, longitude: response.data.deliveryLongitude }
              : undefined
          })
          setError('')
        }
      } catch (cause) {
        if (active) setError(axios.isAxiosError(cause) && cause.response?.status === 403 ? 'This order belongs to a different account.' : 'Could not refresh delivery status. Please try again shortly.')
      }
    }
    void refresh()
    const timer = window.setInterval(() => { void refresh() }, 5_000)
    return () => { active = false; window.clearInterval(timer) }
  }, [id, token])

  const destination = order?.deliveryLocation || (location ? { latitude: location.latitude, longitude: location.longitude } : null)
  useEffect(() => {
    if (!live || live.restaurantLatitude == null || live.restaurantLongitude == null || !destination) return
    const courierMoving = ['PICKED_UP', 'IN_TRANSIT', 'ARRIVED'].includes(live.status) && live.courierLatitude != null && live.courierLongitude != null
    const from = courierMoving ? { latitude: live.courierLatitude!, longitude: live.courierLongitude! } : { latitude: live.restaurantLatitude, longitude: live.restaurantLongitude }
    const key = `${from.latitude.toFixed(4)},${from.longitude.toFixed(4)}>${destination.latitude.toFixed(4)},${destination.longitude.toFixed(4)}`
    if (key === lastRouteKey.current || Date.now() - lastRouteRequest.current < 15_000) return
    lastRouteRequest.current = Date.now()
    lastRouteKey.current = key
    let active = true
    const url = `https://router.project-osrm.org/route/v1/driving/${from.longitude},${from.latitude};${destination.longitude},${destination.latitude}?overview=full&geometries=geojson&steps=false`
    fetch(url).then(response => response.ok ? response.json() : Promise.reject(new Error('Routing service unavailable'))).then((result: { routes?: Array<{ geometry?: { coordinates?: [number, number][] } }> }) => {
      const coordinates = result.routes?.[0]?.geometry?.coordinates
      if (active && coordinates?.length) setRoute(coordinates.map(([longitude, latitude]) => ({ latitude, longitude })))
    }).catch(cause => console.warn('Road route unavailable; showing direct map line:', cause))
    return () => { active = false }
  }, [live?.status, live?.courierLatitude, live?.courierLongitude, live?.restaurantLatitude, live?.restaurantLongitude, destination?.latitude, destination?.longitude])

  if (!order) return <main className="section-shell py-16"><section className="surface-card mx-auto max-w-xl p-10 text-center"><span className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-orange-100 text-2xl text-[#c83f26]">#</span><h1 className="mt-5 text-2xl font-extrabold">{error ? 'Order tracking unavailable' : 'Loading your order'}</h1><p className="mt-2 text-slate-600">{error || 'Syncing order details from your account…'}</p><Link to="/orders/history" className="btn-primary mt-6">Your orders</Link></section></main>

  const timelineStatus = onTheWayStatuses.includes(live?.status || '')
    ? 'IN_TRANSIT'
    : live?.status === 'ACCEPTED'
      ? 'PLACED'
      : live?.status || 'PLACED'
  const index = statusIndex[timelineStatus] ?? 0
  const createdAt = parseServerDateTime(order.createdAt)
  const etaMinutes = live?.etaMinutes ?? order.etaMinutes
  const etaEnd = live?.estimatedDeliveryAt
    ? parseServerDateTime(live.estimatedDeliveryAt)
    : new Date(createdAt.getTime() + etaMinutes * 60_000)
  const remainingMinutes = Math.max(0, Math.ceil((etaEnd.getTime() - now) / 60_000))
  const etaPassed = Boolean(live) && now >= etaEnd.getTime() && live?.status !== 'DELIVERED'
  const customerPoint = destination || { latitude: 0, longitude: 0 }
  const restaurantPoint = live && live.restaurantLatitude != null && live.restaurantLongitude != null ? { latitude: live.restaurantLatitude, longitude: live.restaurantLongitude, name: live.restaurantName } : null
  const actualCourierPoint = live?.courierLatitude != null && live?.courierLongitude != null
    ? { latitude: live.courierLatitude, longitude: live.courierLongitude }
    : null
  const delivered = live?.status === 'DELIVERED'
  const cancelled = live?.status === 'CANCELLED'
  const courierAssigned = Boolean(live?.courierAssigned || live?.courierName)
  const simulationStatus = ['READY', 'PICKED_UP', 'IN_TRANSIT', 'ARRIVED', 'DELIVERED'].includes(live?.status || '')
  const simulatedCourier = Boolean(courierAssigned && simulationStatus && (!actualCourierPoint || delivered))
  const trackingSimulation = simulatedCourier && !delivered
  const pickupTime = createdAt.getTime() + etaMinutes * 60_000 * 0.48
  const routeProgress = etaEnd.getTime() > pickupTime
    ? Math.max(0, Math.min(1, (now - pickupTime) / (etaEnd.getTime() - pickupTime)))
    : 1
  const simulatedPoint = delivered
    ? customerPoint
    : live?.status === 'READY'
      ? restaurantPoint
      : pointAlongRoute(route.length > 1 ? route : [restaurantPoint, customerPoint].filter((point): point is MapPoint => point !== null), routeProgress)
  const courierPoint = simulatedCourier ? simulatedPoint : actualCourierPoint
  const canCancel = live ? ['PLACED', 'PREPARING', 'READY'].includes(live.status) : false

  async function cancelOrder() {
    if (!id || !token || !canCancel) return
    setCancelling(true)
    setCancelError('')
    try {
      await axios.post(`/api/v1/orders/${id}/cancel`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      })
      setLive(current => current ? { ...current, status: 'CANCELLED' } : current)
      await checkWalletRefund()
    } catch (cause) {
      try {
        const response = await axios.get<LiveOrder>(`/api/v1/orders/${id}/tracking`, {
          headers: { Authorization: `Bearer ${token}` }
        })
        if (response.data.status === 'CANCELLED') {
          setLive(response.data)
          await checkWalletRefund()
          return
        }
        setCancelError(axios.isAxiosError(cause)
          ? cause.response?.data?.message || 'The order could not be cancelled.'
          : 'The order could not be cancelled.')
      } catch {
        setCancelError('Could not confirm whether the order was cancelled. Please refresh the order status.')
      }
    } finally {
      setCancelling(false)
      setConfirmCancel(false)
    }
  }

  async function checkWalletRefund(openWallet = false) {
    if (!id || !token) return
    setCheckingRefund(true)
    setCancelError('')
    setRefundMessage('')
    try {
      const response = await axios.post<RefundReceipt>(
        `/api/v1/payments/order/${id}/refund-to-wallet`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      )
      const amount = Number(response.data.amountRefunded)
      setRefundMessage(amount > 0
        ? `₹${amount.toFixed(2)} has been refunded to your wallet.`
        : 'There was no prepaid amount to refund.')
      if (openWallet) navigate('/profile#wallet')
    } catch {
      setCancelError('Order is cancelled, but the wallet refund could not be confirmed. Retry using “Check wallet refund”.')
    } finally {
      setCheckingRefund(false)
    }
  }

  return <main className="min-h-screen bg-[#f8f6f2] pb-14">
    <div className="section-shell pt-8 sm:pt-10">
      <Link to="/orders/history" className="text-sm font-bold text-slate-600 hover:text-[#c83f26]">← Your orders</Link>
      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_340px]">
        <section className="relative overflow-hidden rounded-[2rem] bg-[#193747] p-7 text-white shadow-xl sm:p-9">
          <div className="absolute -right-12 -top-20 h-64 w-64 rounded-full bg-orange-400/20 blur-2xl" />
          <div className="relative"><p className="text-xs font-bold uppercase tracking-[.16em] text-orange-200">{order.paymentMethod === 'COD' ? 'Cash on delivery' : order.paymentMethod ? `Sandbox payment · ${order.paymentApp || order.paymentMethod}` : 'Order payment'}</p><div className="mt-4 flex flex-wrap items-start justify-between gap-5"><div><h1 className="text-3xl font-extrabold text-white sm:text-4xl">{cancelled ? 'Order cancelled' : delivered ? 'Delivered. Enjoy!' : live ? stages[index].title : 'Order status unavailable'}</h1><p className="mt-2 text-white/75">Order #{id} <span className="px-1 text-orange-200">·</span> {live?.restaurantName || order.restaurantName}</p></div><span className={`rounded-full px-3 py-1.5 text-xs font-extrabold ${cancelled ? 'bg-red-300/20 text-red-100' : delivered ? 'bg-emerald-300/20 text-emerald-100' : live ? 'bg-white/10 text-white' : 'bg-amber-200/20 text-amber-100'}`}>{cancelled ? 'Cancelled' : delivered ? 'Complete' : !live ? 'Status unavailable' : onTheWayStatuses.includes(live.status) ? 'On the way' : live.status.replace(/_/g, ' ')}</span></div>
            <div className="mt-7 flex flex-wrap items-end justify-between gap-4 rounded-2xl border border-white/10 bg-white/10 p-5 backdrop-blur"><div><p className="text-xs font-bold uppercase tracking-wider text-white/60">{delivered ? 'Delivered' : live && etaPassed ? 'Estimated time passed' : 'Estimated delivery'}</p><p className="mt-1 text-3xl font-extrabold text-white">{delivered ? etaEnd.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) : !live ? 'Waiting for status' : etaPassed ? 'Update pending' : `${remainingMinutes} min left`}</p><p className="mt-1 text-sm text-white/70">Expected by {etaEnd.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })} · {etaMinutes} min estimate</p></div><div className="text-right text-sm text-white/65">Live status<br />refreshes every 5 seconds</div></div>
          </div>
        </section>
        <section className="surface-card flex items-center gap-4 p-6"><div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-orange-100 text-xl font-black text-[#c83f26]">{live?.courierName ? live.courierName.charAt(0).toUpperCase() : '✦'}</div><div className="min-w-0"><p className="eyebrow">Delivery partner</p><h2 className="mt-1 truncate text-lg font-extrabold">{live?.courierName || (!live ? 'Waiting for status' : delivered ? 'Partner details unavailable' : 'Being assigned')}</h2><p className="mt-1 text-sm text-slate-500">{!live ? 'Partner details load with the live order status' : delivered ? 'This order is complete' : trackingSimulation ? 'Estimated route · updates every 5 seconds' : courierPoint ? 'Live GPS connected' : 'Partner details appear after pickup'}</p></div></section>
      </div>
      {etaPassed && !delivered && <div role="status" className="mt-5 rounded-2xl border border-amber-200 bg-amber-50 px-5 py-4 text-sm text-amber-900"><strong>Delivery update overdue.</strong> The estimated delivery time has passed, but the restaurant or courier has not updated this order yet. Current recorded status: {stages[index].title}.</div>}
      {error && <AutoScrollAlert message={error} className="mt-4 rounded-2xl border border-red-100 bg-red-50 p-4 text-sm text-red-700" />}

      <section className="surface-card mt-6 p-4 sm:p-5"><div className="mb-4 flex flex-wrap items-end justify-between gap-2 px-1"><div><p className="eyebrow">Your route</p><h2 className="mt-1 text-xl font-extrabold">Live delivery map</h2></div><p className="text-xs text-slate-500">Road routing by OSRM · position refreshes every 5 seconds</p></div>{destination && restaurantPoint ? <OpenStreetMapDeliveryMap restaurant={restaurantPoint} customer={customerPoint} courier={courierPoint} route={route} updatedAt={trackingSimulation ? new Date(now).toISOString() : live?.courierLocationUpdatedAt} simulated={trackingSimulation} completed={delivered} /> : <div className="flex h-64 items-center justify-center rounded-2xl bg-stone-100 text-sm text-slate-500">Waiting for restaurant and delivery coordinates…</div>}</section>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_340px]">
        <section className="surface-card p-6 sm:p-8"><div className="mb-6 flex items-center justify-between"><div><p className="eyebrow">Order timeline</p><h2 className="mt-1 text-xl font-extrabold">Progress</h2></div><span className="text-sm font-semibold text-slate-500">{live ? `${index + 1} of ${stages.length}` : 'Unavailable'}</span></div>{live ? <ol className="space-y-0">{stages.map((stage, stageIndex) => { const done = stageIndex < index; const current = stageIndex === index; return <li key={stage.key} className={`relative flex gap-4 ${stageIndex < stages.length - 1 ? 'pb-7' : ''}`}><span className={`relative z-10 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-xs font-extrabold ${done || current ? 'bg-[#193747] text-white' : 'bg-stone-100 text-slate-400'} ${current ? 'ring-4 ring-orange-100' : ''}`}>{done ? '✓' : stage.icon}</span>{stageIndex < stages.length - 1 && <span className={`absolute left-5 top-10 h-[calc(100%-20px)] w-px ${done ? 'bg-emerald-400' : 'bg-stone-200'}`} />}<div className="pt-0.5"><h3 className={`font-bold ${done || current ? 'text-slate-900' : 'text-slate-400'}`}>{stage.title}{current && <span className="ml-2 rounded-full bg-orange-50 px-2 py-1 text-[10px] font-extrabold uppercase tracking-wide text-[#c83f26]">Current</span>}</h3><p className="mt-1 text-sm text-slate-500">{stage.detail}</p></div></li> })}</ol> : <p className="rounded-xl bg-amber-50 p-5 text-sm leading-6 text-amber-900">The order service has not returned this order’s status yet. The timeline will update once a connection is available.</p>}</section>
        <aside className="space-y-5"><section className="surface-card p-6"><p className="eyebrow">From the kitchen</p><h2 className="mt-1 text-lg font-extrabold">{live?.restaurantName || order.restaurantName}</h2><p className="mt-2 text-sm leading-6 text-slate-600">{live?.restaurantAddress || 'Restaurant address is not available yet.'}</p></section><section className="surface-card p-6"><p className="eyebrow">Drop-off</p><h2 className="mt-1 text-lg font-extrabold">Delivery address</h2><p className="mt-2 text-sm leading-6 text-slate-600">{order.deliveryAddress}</p><div className="mt-5 flex items-center justify-between border-t border-stone-100 pt-4 text-sm"><span className="text-slate-500">{order.paymentMethod === 'COD' ? 'Due on delivery' : order.paymentMethod ? 'Paid total' : 'Order total'}</span><span className="font-extrabold text-slate-900">{money(order.total)}</span></div></section></aside>
      </div>
      {cancelError && <AutoScrollAlert message={cancelError} className="mt-5 rounded-2xl border border-red-100 bg-red-50 p-4 text-sm text-red-700" />}
      {refundMessage && <AutoScrollAlert message={refundMessage} className="mt-5 rounded-2xl border border-emerald-100 bg-emerald-50 p-4 text-sm text-emerald-800" />}
      <div className="mt-6 flex flex-wrap gap-3">
        <Link to="/orders/history" className="btn-primary">Order history</Link>
        <Link to="/restaurants" className="btn-secondary">Order more food</Link>
        {canCancel && <button type="button" disabled={cancelling} onClick={() => setConfirmCancel(true)} className="rounded-xl border border-red-200 bg-white px-5 py-3 font-semibold text-red-700 hover:bg-red-50 disabled:opacity-60">Cancel order</button>}
        {cancelled && <span className="rounded-xl border border-red-200 bg-red-50 px-5 py-3 font-semibold text-red-700">Order cancelled</span>}
        {cancelled && <button type="button" disabled={checkingRefund} onClick={() => void checkWalletRefund(true)} className="rounded-xl border border-emerald-200 bg-white px-5 py-3 font-semibold text-emerald-800 hover:bg-emerald-50 disabled:opacity-60">{checkingRefund ? 'Checking refund…' : 'Check wallet refund'}</button>}
      </div>
    </div>
    {confirmCancel && <ConfirmDialog
      title={`Cancel order #${id}?`}
      message="Are you sure you want to cancel this order? Any successful prepaid amount will be added to your Food Delivery wallet."
      confirmLabel="Cancel order"
      busy={cancelling}
      onConfirm={() => void cancelOrder()}
      onClose={() => setConfirmCancel(false)}
    />}
  </main>
}
