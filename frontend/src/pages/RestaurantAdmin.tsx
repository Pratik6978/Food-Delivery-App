import { useCallback, useEffect, useState } from 'react'
import axios from 'axios'
import { useAuth } from '../contexts/AuthContext'
import AutoScrollAlert from '../components/AutoScrollAlert'

type Order = { id: number; status: string; restaurantName: string; restaurantAddress: string; deliveryAddress: string; total: number; createdAt: string }
const API = '/api/v1/orders'

export default function RestaurantAdmin() {
  const { user, token } = useAuth()
  const [orders, setOrders] = useState<Order[]>([])
  const [error, setError] = useState('')
  const [working, setWorking] = useState<number | null>(null)
  const isRestaurantAdmin = user?.role === 'RESTAURANT_ADMIN'

  const loadOrders = useCallback(async () => {
    if (!token || !isRestaurantAdmin) return
    try {
      const response = await axios.get<Order[]>(`${API}/restaurant/active`, { headers: { Authorization: `Bearer ${token}` } })
      setOrders(response.data)
      setError('')
    } catch {
      setError('Could not load orders for this restaurant account.')
    }
  }, [token, isRestaurantAdmin])

  useEffect(() => {
    void loadOrders()
    if (!token || !isRestaurantAdmin) return
    const timer = window.setInterval(() => { void loadOrders() }, 5_000)
    return () => window.clearInterval(timer)
  }, [loadOrders, token, isRestaurantAdmin])

  async function setStatus(order: Order, status: 'PREPARING' | 'READY') {
    if (!token) return
    setWorking(order.id)
    try {
      await axios.patch(`${API}/${order.id}/status`, { status }, { headers: { Authorization: `Bearer ${token}` } })
      await loadOrders()
    } catch {
      setError('The order status could not be updated. Refresh and try again.')
    } finally {
      setWorking(null)
    }
  }

  return <main className="min-h-screen bg-gray-50"><header className="bg-white shadow-sm"><div className="container mx-auto px-6 py-6"><h1 className="text-3xl font-bold text-gray-900">Restaurant orders</h1><p className="mt-1 text-gray-600">Update kitchen progress; customers receive changes automatically.</p></div></header><div className="container mx-auto max-w-5xl px-6 py-8">
    {!user && <p className="rounded-xl bg-amber-50 p-4 text-amber-800">Sign in with a restaurant account to continue.</p>}
    {user && !isRestaurantAdmin && <p className="rounded-xl bg-amber-50 p-4 text-amber-800">This account does not have the restaurant admin role.</p>}
    {error && <AutoScrollAlert message={error} className="mb-5 rounded-xl bg-red-50 p-4 text-red-700" />}
    {isRestaurantAdmin && (orders.length === 0 ? <div className="rounded-2xl bg-white p-8 text-center text-gray-600 shadow-sm">No active kitchen orders.</div> : <div className="space-y-4">{orders.map(order => <article key={order.id} className="rounded-2xl bg-white p-6 shadow-sm"><div className="flex flex-wrap items-start justify-between gap-4"><div><p className="text-sm font-semibold text-orange-600">Order #{order.id} · {order.status.replace(/_/g, ' ')}</p><p className="mt-2 text-sm text-gray-600">Delivery to {order.deliveryAddress}</p><p className="mt-2 font-semibold text-gray-900">₹{Number(order.total).toFixed(2)}</p></div><button disabled={working === order.id} onClick={() => void setStatus(order, order.status === 'PLACED' ? 'PREPARING' : 'READY')} className="rounded-xl bg-orange-500 px-5 py-3 font-semibold text-white disabled:opacity-60">{working === order.id ? 'Updating…' : order.status === 'PLACED' ? 'Start preparing' : 'Ready for pickup'}</button></div></article>)}</div>)}
  </div></main>
}
