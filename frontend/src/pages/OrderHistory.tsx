import { useEffect, useRef, useState } from 'react'
import axios from 'axios'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import ConfirmDialog from '../components/ConfirmDialog'
import AutoScrollAlert from '../components/AutoScrollAlert'

type OrderDateValue = string | number | number[] | null | undefined
type SavedOrder = { restaurantId: number; restaurantName: string; itemCount?: number; total: number; createdAt?: OrderDateValue }
type LiveOrder = { status: string; total: number; restaurantName: string }
type BackendOrder = {
  id: number
  status: string
  total: number
  createdAt?: OrderDateValue
  updatedAt?: OrderDateValue
  restaurant: { id: number; name: string }
  items?: unknown[]
}
type OrderRow = SavedOrder & { id: string; status: string }
type RefundReceipt = { amountRefunded: number; walletBalance: number }
const statusNames: Record<string, string> = { PLACED: 'Order placed', ACCEPTED: 'Order placed', PREPARING: 'Preparing', READY: 'Ready for pickup', PICKED_UP: 'On the way', IN_TRANSIT: 'On the way', ARRIVED: 'On the way', DELIVERED: 'Delivered', CANCELLED: 'Cancelled' }

function parseOrderDate(value: OrderDateValue): Date | null {
  let date: Date
  if (Array.isArray(value) && value.length >= 3) {
    const [year, month, day, hour = 0, minute = 0, second = 0, nanoseconds = 0] = value
    date = new Date(year, month - 1, day, hour, minute, second, Math.floor(nanoseconds / 1_000_000))
  } else if (typeof value === 'string' || typeof value === 'number') {
    date = new Date(value)
  } else {
    return null
  }
  return Number.isNaN(date.getTime()) ? null : date
}

function formatOrderDate(value: OrderDateValue) {
  return parseOrderDate(value)?.toLocaleString() || 'Date unavailable'
}

export default function OrderHistory() {
  const { user, token } = useAuth()
  const navigate = useNavigate()
  const [filter, setFilter] = useState('all')
  const [orderQuery, setOrderQuery] = useState('')
  const [orders, setOrders] = useState<OrderRow[]>([])
  const [loading, setLoading] = useState(true)
  const [cancellingId, setCancellingId] = useState<string | null>(null)
  const [confirmOrderId, setConfirmOrderId] = useState<string | null>(null)
  const [confirmClearHistory, setConfirmClearHistory] = useState(false)
  const [clearingHistory, setClearingHistory] = useState(false)
  const [actionError, setActionError] = useState('')
  const [actionMessage, setActionMessage] = useState('')
  const [refundCheckingId, setRefundCheckingId] = useState<string | null>(null)
  const historyRevision = useRef(0)

  async function cancelOrder(orderId: string) {
    if (!token) return
    setCancellingId(orderId)
    setActionError('')
    setActionMessage('')
    try {
      await axios.post(`/api/v1/orders/${orderId}/cancel`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      })
      setOrders(current => current.map(order =>
        order.id === orderId ? { ...order, status: 'CANCELLED' } : order
      ))
      await checkWalletRefund(orderId)
    } catch (cause) {
      try {
        const response = await axios.get<LiveOrder>(`/api/v1/orders/${orderId}/tracking`, {
          headers: { Authorization: `Bearer ${token}` }
        })
        if (response.data.status === 'CANCELLED') {
          setOrders(current => current.map(order =>
            order.id === orderId ? { ...order, status: 'CANCELLED' } : order
          ))
          await checkWalletRefund(orderId)
        } else {
          setActionError(axios.isAxiosError(cause)
            ? 'This order can no longer be cancelled.'
            : 'Could not cancel the order.')
        }
      } catch {
        setActionError('Could not confirm whether the order was cancelled. Please refresh your order history.')
      }
    } finally {
      setCancellingId(null)
      setConfirmOrderId(null)
    }
  }

  async function checkWalletRefund(orderId: string, openWallet = false) {
    if (!token) return
    setRefundCheckingId(orderId)
    setActionError('')
    try {
      const response = await axios.post<RefundReceipt>(
        `/api/v1/payments/order/${orderId}/refund-to-wallet`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      )
      const amount = Number(response.data.amountRefunded)
      setActionMessage(amount > 0
        ? `₹${amount.toFixed(2)} has been refunded to your wallet.`
        : 'Order cancelled. There was no prepaid amount to refund.')
      if (openWallet) navigate('/profile#wallet')
    } catch {
      setActionError('Order is cancelled, but the wallet refund could not be confirmed. Use “Check wallet refund” to retry.')
    } finally {
      setRefundCheckingId(null)
    }
  }

  async function clearHistory() {
    if (!token) return
    setClearingHistory(true)
    setActionError('')
    try {
      const response = await axios.post<string[]>(
        '/api/v1/orders/customer/history/clear',
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      )
      historyRevision.current += 1
      const hiddenIds = new Set([...response.data.map(String), ...orders.map(order => order.id)])
      for (const orderId of hiddenIds) localStorage.removeItem(`food-delivery-order-${orderId}`)
      setOrders([])
    } catch {
      setActionError('Could not clear your order history. Please try again.')
    } finally {
      setClearingHistory(false)
      setConfirmClearHistory(false)
    }
  }

  useEffect(() => {
    if (!token || !user) {
      setLoading(false)
      return
    }
    let active = true
    const refresh = async () => {
      const requestRevision = historyRevision.current
      const localById = new Map<string, OrderRow>()
      for (const key of Object.keys(localStorage)) {
        if (!key.startsWith('food-delivery-order-')) continue
        try {
          const saved = JSON.parse(localStorage.getItem(key) || '') as SavedOrder
          const id = key.slice('food-delivery-order-'.length)
          localById.set(id, { ...saved, id, status: 'PLACED' })
        } catch { /* Ignore malformed local order snapshots. */ }
      }

      const backendRows: OrderRow[] = []
      let loadedFromBackend = false
      try {
        const response = await axios.get<BackendOrder[]>(`/api/v1/orders/customer/${user.id}`, {
          headers: { Authorization: `Bearer ${token}` }
        })
        loadedFromBackend = true
        for (const order of response.data) {
          const local = localById.get(String(order.id))
          backendRows.push({
            id: String(order.id),
            status: order.status,
            total: Number(order.total),
            createdAt: parseOrderDate(order.createdAt)
              ? order.createdAt
              : parseOrderDate(order.updatedAt)
                ? order.updatedAt
                : local?.createdAt,
            restaurantId: local?.restaurantId ?? order.restaurant.id,
            restaurantName: local?.restaurantName || order.restaurant.name,
            itemCount: local?.itemCount ?? order.items?.length ?? 0,
          })
          localById.delete(String(order.id))
        }
      } catch (error) {
        console.error('Could not load order history from the order service:', error)
      }

      const localRows = loadedFromBackend ? [] : await Promise.all(Array.from(localById.values()).map(async order => {
        try {
          const response = await axios.get<LiveOrder>(`/api/v1/orders/${order.id}/tracking`, { headers: { Authorization: `Bearer ${token}` } })
          return { ...order, total: Number(response.data.total), restaurantName: response.data.restaurantName, status: response.data.status }
        } catch { return order }
      }))
      const rows = [...backendRows, ...localRows]
      if (active && requestRevision === historyRevision.current) {
        setOrders(rows.sort((a, b) =>
          (parseOrderDate(b.createdAt)?.getTime() ?? 0) - (parseOrderDate(a.createdAt)?.getTime() ?? 0)
        ))
        setLoading(false)
      }
    }
    void refresh()
    const timer = window.setInterval(() => { void refresh() }, 5_000)
    return () => { active = false; window.clearInterval(timer) }
  }, [token, user?.id])

  const filters = [
    { id: 'all', label: 'All Orders' },
    { id: 'progress', label: 'In progress' },
    { id: 'cancelled', label: 'Cancelled' },
  ]
  const inProgressStatuses = ['PLACED', 'PREPARING', 'READY', 'PICKED_UP', 'IN_TRANSIT', 'ARRIVED']
  const statusFiltered = filter === 'all'
    ? orders
    : filter === 'progress'
      ? orders.filter(order => inProgressStatuses.includes(order.status))
      : orders.filter(order => order.status === 'CANCELLED')
  const search = orderQuery.trim().toLowerCase()
  const filtered = statusFiltered.filter(order => !search || [
    order.id,
    order.restaurantName,
    order.status,
    statusNames[order.status],
    String(order.itemCount ?? 0),
    Number(order.total).toFixed(2),
    formatOrderDate(order.createdAt),
  ].some(value => value?.toLowerCase().includes(search)))

  if (!user || !token) {
    return <main className="min-h-[calc(100vh-72px)] overflow-hidden bg-[#f8f6f2]">
      <section className="section-shell py-8 sm:py-12">
        <div className="relative isolate overflow-hidden rounded-[2rem] bg-[#193747] px-6 py-12 text-white shadow-xl sm:px-12 sm:py-16 lg:px-16">
          <div className="absolute -right-20 -top-24 -z-10 h-80 w-80 rounded-full bg-orange-400/25 blur-3xl" />
          <div className="absolute -bottom-40 right-1/4 -z-10 h-80 w-80 rounded-full bg-teal-300/10 blur-3xl" />
          <div className="max-w-2xl">
            <p className="eyebrow text-orange-200">Good food is just around the corner</p>
            <h1 className="mt-4 text-4xl font-extrabold leading-tight text-white sm:text-6xl">Your next favorite meal is waiting.</h1>
            <p className="mt-5 max-w-xl text-base leading-7 text-white/75 sm:text-lg">
              Sign in to follow your orders, or explore local restaurants and find something delicious.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/restaurants" className="btn-primary px-6">Explore restaurants</Link>
              <Link to="/login" className="btn-secondary border-white/20 bg-white/10 px-6 text-white hover:bg-white/20">Sign in to your account</Link>
            </div>
          </div>
        </div>
        <div className="mt-6 grid gap-4 sm:grid-cols-3">
          <article className="surface-card p-5">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-orange-100 text-lg text-[#c83f26]">01</span>
            <h2 className="mt-4 font-extrabold">Discover local kitchens</h2>
            <p className="mt-1 text-sm leading-6 text-slate-600">Browse nearby restaurants and menus.</p>
          </article>
          <article className="surface-card p-5">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-lg text-emerald-700">02</span>
            <h2 className="mt-4 font-extrabold">Order with ease</h2>
            <p className="mt-1 text-sm leading-6 text-slate-600">Build your cart and choose a payment method.</p>
          </article>
          <article className="surface-card p-5">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-sky-50 text-lg text-sky-700">03</span>
            <h2 className="mt-4 font-extrabold">Track every update</h2>
            <p className="mt-1 text-sm leading-6 text-slate-600">Your order history and live progress are available after sign-in.</p>
          </article>
        </div>
      </section>
    </main>
  }

  return <main className="min-h-screen bg-gray-50">
    <header className="bg-white shadow-sm"><div className="section-shell py-6"><h1 className="text-4xl font-bold text-gray-900">Order history</h1><p className="mt-2 text-gray-600">Statuses refresh from the order service every 5 seconds.</p></div></header>
    <div className="section-shell py-8">
      <label className="mb-5 flex max-w-2xl items-center gap-3 rounded-2xl border border-stone-200 bg-white px-4 shadow-sm">
        <span aria-hidden="true" className="text-xl text-slate-400">⌕</span>
        <span className="sr-only">Search order history</span>
        <input
          type="search"
          value={orderQuery}
          onChange={event => setOrderQuery(event.target.value)}
          placeholder="Search by order number, restaurant, status, or date"
          className="h-12 w-full bg-transparent text-slate-800 outline-none placeholder:text-slate-400"
        />
      </label>
      <div className="mb-7 flex flex-wrap items-center gap-3">{filters.map(option => <button key={option.id} onClick={() => setFilter(option.id)} className={`rounded-xl px-5 py-3 text-sm font-semibold ${filter === option.id ? 'bg-orange-500 text-white shadow-md' : 'bg-white text-gray-700 shadow-sm hover:bg-orange-50'}`}>{option.label}</button>)}{user?.role === 'CUSTOMER' && orders.length > 0 && <button type="button" onClick={() => setConfirmClearHistory(true)} className="ml-auto rounded-xl border border-red-200 bg-white px-5 py-3 text-sm font-semibold text-red-700 transition hover:bg-red-50">Clear history</button>}</div>
      {actionError && <AutoScrollAlert message={actionError} className="mb-5 rounded-xl border border-red-100 bg-red-50 p-4 text-sm text-red-700" />}
      {actionMessage && <AutoScrollAlert message={actionMessage} className="mb-5 rounded-xl border border-emerald-100 bg-emerald-50 p-4 text-sm text-emerald-800" />}
      {loading ? <div className="rounded-2xl bg-white py-14 text-center text-gray-600 shadow-sm">Loading your orders...</div> : filtered.length === 0 ? <div className="rounded-2xl bg-white py-14 text-center shadow-sm"><div className="mb-4 text-6xl">📦</div><p className="text-xl font-semibold text-gray-800">{orders.length === 0 ? 'No orders here yet' : orderQuery.trim() ? `No orders match “${orderQuery.trim()}”` : 'No orders in this status'}</p><p className="mt-2 text-gray-600">{orders.length === 0 ? 'Your completed checkouts will appear here.' : 'Try another search or status filter.'}</p>{orders.length === 0 && <Link to="/restaurants" className="mt-6 inline-block rounded-lg bg-orange-500 px-5 py-3 font-semibold text-white">Browse restaurants</Link>}</div> : <div className="space-y-4">{filtered.map(order => {
        const canCancel = ['PLACED', 'PREPARING', 'READY'].includes(order.status)
        return <article key={order.id} className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-white p-6 shadow-sm">
          <div><p className="text-sm text-gray-500">Order #{order.id} · {formatOrderDate(order.createdAt)}</p><h2 className="mt-1 text-xl font-bold text-gray-900">{order.restaurantName}</h2><p className="mt-1 text-sm text-gray-600">{order.itemCount ?? 0} items</p></div>
          <div className="flex flex-wrap items-center justify-end gap-3">
            <div className="text-right"><p className="font-bold text-orange-600">₹{Number(order.total).toFixed(2)}</p><p className="mt-1 text-sm text-gray-600">{statusNames[order.status] || order.status}</p></div>
            {canCancel && <button type="button" disabled={cancellingId === order.id} onClick={() => setConfirmOrderId(order.id)} className="rounded-lg border border-red-200 px-4 py-2 font-semibold text-red-700 hover:bg-red-50 disabled:opacity-60">Cancel</button>}
            {order.status === 'CANCELLED' && <button type="button" disabled={refundCheckingId === order.id} onClick={() => void checkWalletRefund(order.id, true)} className="rounded-lg border border-emerald-200 px-4 py-2 font-semibold text-emerald-800 hover:bg-emerald-50 disabled:opacity-60">{refundCheckingId === order.id ? 'Checking…' : 'Check wallet refund'}</button>}
            <Link to={`/orders/${order.id}/tracking`} className="rounded-lg border border-orange-500 px-4 py-2 font-semibold text-orange-600 hover:bg-orange-50">Track order</Link>
          </div>
        </article>
      })}</div>}
    </div>
    {confirmOrderId && <ConfirmDialog
      title={`Cancel order #${confirmOrderId}?`}
      message="Are you sure you want to cancel this order? Any successful prepaid amount will be added to your Food Delivery wallet."
      confirmLabel="Cancel order"
      busy={cancellingId === confirmOrderId}
      onConfirm={() => void cancelOrder(confirmOrderId)}
      onClose={() => setConfirmOrderId(null)}
    />}
    {confirmClearHistory && <ConfirmDialog
      title="Clear your order history?"
      message="Orders will be removed from this account's history. Order and payment records are retained, and this cannot be undone in the app."
      confirmLabel="Clear history"
      closeLabel="Keep history"
      busyLabel="Clearing..."
      busy={clearingHistory}
      onConfirm={() => void clearHistory()}
      onClose={() => setConfirmClearHistory(false)}
    />}
  </main>
}
