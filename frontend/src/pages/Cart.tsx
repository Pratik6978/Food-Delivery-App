import { useEffect, useState } from 'react'
import axios from 'axios'
import { Link, useNavigate } from 'react-router-dom'
import { useCart } from '../contexts/CartContext'
import { useAuth } from '../contexts/AuthContext'
import { useLocation } from '../contexts/LocationContext'
import { dishImage } from '../utils/foodImages'
import AutoScrollAlert from '../components/AutoScrollAlert'
import { loadSavedAddresses, readSavedAddressCache, type SavedAddress } from '../api/savedAddresses'

const money = (amount: number) => `₹${amount.toFixed(2)}`
const PAYMENT_API = '/api/v1/payments'
const ORDER_API = '/api/v1/orders/checkout'

type OrderReceipt = { id: number; total: number; etaMinutes: number; createdAt: string }

type Payment = {
  id: number
  amount: number
  status: 'PENDING' | 'SUCCEEDED' | 'FAILED' | 'CANCELLED' | 'REFUNDED'
  providerReference?: string
}
type WalletSummary = { balance: number }
const savedAddressText = (a: SavedAddress) => [a.line1, a.line2, a.area, a.city, a.state, a.postalCode].filter(Boolean).join(', ')
export default function Cart() {
  const navigate = useNavigate()
  const { cart, updateQuantity, removeFromCart, clearCart, total, syncError, syncing: cartSyncing } = useCart()
  const { user, token } = useAuth()
  const { location } = useLocation()
  const [payment, setPayment] = useState<Payment | null>(null)
  const [createdOrder, setCreatedOrder] = useState<OrderReceipt | null>(null)
  const [deliveryAddress, setDeliveryAddress] = useState('')
  const [savedDeliveryAddress, setSavedDeliveryAddress] = useState('')
  const [savedAddresses, setSavedAddresses] = useState<SavedAddress[]>([])
  const [addressError, setAddressError] = useState('')
  const [paymentMethod, setPaymentMethod] = useState<'CARD' | 'UPI' | 'COD' | 'WALLET'>('CARD')
  const [walletBalance, setWalletBalance] = useState(0)
  const [walletError, setWalletError] = useState('')
  const [cardDetails, setCardDetails] = useState({ number: '', name: '', expiry: '', cvv: '' })
  const [upiApp, setUpiApp] = useState('Google Pay')
  const [paymentError, setPaymentError] = useState('')
  const [processing, setProcessing] = useState(false)
  const gst = Math.round(total * 0.05 * 100) / 100
  const deliveryFee = total === 0 || total >= 500 ? 0 : 30
  const platformFee = total === 0 ? 0 : 5
  const grandTotal = total + gst + deliveryFee + platformFee

  useEffect(() => {
    if (!user || !token) return
    let active = true
    const refresh = () => loadSavedAddresses(user.id, token)
      .then(entries => {
        if (!active) return
        setSavedAddresses(entries)
        setAddressError('')
        const preferred = entries.find(item => item.isDefault) || entries[0]
        const preferredText = preferred ? savedAddressText(preferred) : ''
        setSavedDeliveryAddress(current => entries.some(item => savedAddressText(item) === current) ? current : preferredText)
        setDeliveryAddress(current => entries.some(item => savedAddressText(item) === current) ? current : preferredText)
      })
      .catch(() => {
        if (active) {
          setSavedAddresses(readSavedAddressCache(user.id))
          setAddressError('Saved addresses could not sync. Manage or retry them from your address book.')
        }
      })
    const onFocus = () => { void refresh() }
    void refresh()
    const timer = window.setInterval(() => { void refresh() }, 15_000)
    window.addEventListener('focus', onFocus)
    return () => {
      active = false
      window.clearInterval(timer)
      window.removeEventListener('focus', onFocus)
    }
  }, [user?.id, token])

  useEffect(() => {
    if (!user || !token) return
    let active = true
    const refresh = () => axios.get<WalletSummary>(`${PAYMENT_API}/wallet/${user.id}`, {
      headers: { Authorization: `Bearer ${token}` }
    }).then(response => {
      if (active) {
        setWalletBalance(Number(response.data.balance))
        setWalletError('')
      }
    }).catch(() => {
      if (active) setWalletError('Wallet balance is temporarily unavailable.')
    })
    const onFocus = () => { void refresh() }
    void refresh()
    const timer = window.setInterval(() => { void refresh() }, 15_000)
    window.addEventListener('focus', onFocus)
    return () => {
      active = false
      window.clearInterval(timer)
      window.removeEventListener('focus', onFocus)
    }
  }, [user?.id, token])

  async function startDemoPayment() {
    if (!user) return
    if (!location) { setPaymentError('Location access is required to place an order.'); return }
    const selected = savedAddresses.find(item => savedAddressText(item) === deliveryAddress)
    if (!selected || !selected.line1.trim() || !selected.line2.trim() || !selected.area.trim() || !selected.city.trim() || !selected.state.trim() || !/^\d{6}$/.test(selected.postalCode)) {
      setPaymentError('Choose a complete saved delivery address. Add or update one in your address book first.')
      return
    }
    if (paymentMethod === 'CARD' && (!/^\d{16}$/.test(cardDetails.number.replace(/\s/g, '')) || !cardDetails.name.trim() || !/^\d{2}\/\d{2}$/.test(cardDetails.expiry) || !/^\d{3,4}$/.test(cardDetails.cvv))) {
      setPaymentError('Enter the sandbox card number, name, expiry and CVV to continue.')
      return
    }
    setProcessing(true)
    setPaymentError('')
    try {
      let order = createdOrder
      if (!order) {
        const orderResponse = await axios.post<OrderReceipt>(ORDER_API, {
          customerId: user.id,
          restaurantId: cart[0].restaurantId,
          deliveryAddress: savedAddressText(selected),
          deliveryLatitude: selected.latitude ?? location.latitude,
          deliveryLongitude: selected.longitude ?? location.longitude,
          items: cart.map(item => ({ dishId: item.id, quantity: item.quantity }))
        }, { headers: { Authorization: `Bearer ${token}` } })
        order = orderResponse.data
        setCreatedOrder(order)
      }
      const response = await axios.post<Payment>(PAYMENT_API, {
        orderId: order.id,
        customerId: user.id,
        amount: Number(order.total),
        currency: 'INR',
        method: paymentMethod
      }, { headers: { Authorization: `Bearer ${token}` } })
      setPayment(response.data)
      if (paymentMethod === 'COD' || response.data.status === 'SUCCEEDED') {
        const trackingInfo = { restaurantId: cart[0].restaurantId, restaurantName: cart[0].restaurantName, itemCount: cart.reduce((sum, item) => sum + item.quantity, 0), deliveryAddress: savedAddressText(selected), total: Number(order.total), paymentMethod, etaMinutes: order.etaMinutes, createdAt: order.createdAt, deliveryLocation: selected.latitude != null && selected.longitude != null ? { latitude: selected.latitude, longitude: selected.longitude } : { latitude: location.latitude, longitude: location.longitude } }
        localStorage.setItem(`food-delivery-order-${order.id}`, JSON.stringify(trackingInfo))
        clearCart()
        navigate(`/orders/${order.id}/tracking`)
      }
    } catch (error) {
      console.error('Could not create sandbox payment:', error)
      setPaymentError(axios.isAxiosError<{ message?: string }>(error) && error.response?.data?.message
        ? error.response.data.message
        : 'Could not prepare the order or reach the payment service. Please try again.')
    } finally {
      setProcessing(false)
    }
  }

  async function completeDemoPayment() {
    if (!payment) return
    if (!location) { setPaymentError('Location access is required to complete this order.'); return }
    setProcessing(true)
    setPaymentError('')
    try {
      const response = await axios.post<Payment>(`${PAYMENT_API}/${payment.id}/complete-demo`)
      setPayment(response.data)
      if (createdOrder) {
        const selectedAddress = savedAddresses.find(item => savedAddressText(item) === deliveryAddress)
        const trackingInfo = {
          restaurantId: cart[0].restaurantId,
          restaurantName: cart[0].restaurantName,
          itemCount: cart.reduce((sum, item) => sum + item.quantity, 0),
          deliveryAddress,
          total: Number(response.data.amount),
          paymentMethod,
          paymentApp: paymentMethod === 'UPI' ? upiApp : undefined,
          etaMinutes: createdOrder.etaMinutes,
          createdAt: createdOrder.createdAt,
          deliveryLocation: selectedAddress?.latitude != null && selectedAddress.longitude != null
            ? { latitude: selectedAddress.latitude, longitude: selectedAddress.longitude }
            : { latitude: location.latitude, longitude: location.longitude },
        }
        localStorage.setItem(`food-delivery-order-${createdOrder.id}`, JSON.stringify(trackingInfo))
        navigate(`/orders/${createdOrder.id}/tracking`)
      }
      clearCart()
    } catch (error) {
      console.error('Could not complete sandbox payment:', error)
      setPaymentError('The sandbox payment could not be completed. Please retry.')
    } finally {
      setProcessing(false)
    }
  }

  if (payment?.status === 'SUCCEEDED') {
    return <main className="min-h-[70vh] bg-gray-50 px-4 py-16"><div className="mx-auto max-w-xl rounded-2xl bg-white p-10 text-center shadow-sm"><div className="mb-4 text-6xl">✓</div><h1 className="text-3xl font-bold text-gray-900">Sandbox payment successful</h1><p className="mt-3 text-gray-600">No real money was charged. Payment reference: {payment.providerReference}</p><Link to="/restaurants" className="mt-7 inline-block rounded-lg bg-orange-500 px-6 py-3 font-semibold text-white hover:bg-orange-600">Back to restaurants</Link></div></main>
  }

  if (cart.length === 0) {
    return <main className="section-shell flex min-h-[70vh] items-center justify-center py-14"><div className="surface-card w-full max-w-2xl p-8 text-center sm:p-12"><div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-orange-100 text-3xl text-[#c83f26]">🛍</div><p className="eyebrow">Ready when you are</p><h1 className="mt-2 text-3xl font-extrabold">{cartSyncing ? 'Syncing your cart' : 'Your cart is empty'}</h1><p className="mt-3 text-slate-600">{cartSyncing ? 'Checking for items saved to your account on another device…' : 'Add a few dishes from a restaurant and your order total will show up here.'}</p>{syncError && <AutoScrollAlert message={syncError} className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700" />}<Link to="/restaurants" className="btn-primary mt-7">Explore restaurants</Link></div></main>
  }

  return (
    <main className="min-h-screen bg-[#f8f6f2] px-4 py-10">
      <div className="mx-auto max-w-5xl">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div><Link to="/restaurants" className="text-sm font-medium text-orange-600">← Keep shopping</Link><h1 className="mt-2 text-3xl font-bold text-gray-900">Your cart</h1><p className="mt-1 text-gray-600">From {cart[0].restaurantName}</p></div>
          <button disabled={!!createdOrder || !!payment || processing} onClick={clearCart} className="text-sm font-semibold text-red-600 hover:text-red-700 disabled:opacity-50">Clear cart</button>
        </div>

        <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
          {(syncError || addressError) && <div className="lg:col-span-2 space-y-2">
            {syncError && <AutoScrollAlert message={syncError} className="rounded-lg bg-red-50 p-3 text-sm text-red-700" />}
            {addressError && <AutoScrollAlert message={addressError} className="rounded-lg bg-red-50 p-3 text-sm text-red-700" />}
          </div>}
          {walletError && <div className="lg:col-span-2"><AutoScrollAlert message={walletError} className="rounded-lg bg-red-50 p-3 text-sm text-red-700" /></div>}
          <section className="surface-card px-5 sm:px-6">
            {cart.map(item => (
              <article key={item.id} className="flex flex-wrap items-center gap-4 border-b border-stone-100 py-5 last:border-b-0">
                <img src={dishImage(item.name, item.id)} alt={item.name} className="h-20 w-20 rounded-2xl object-cover" loading="lazy" />
                <div className="min-w-40 flex-1"><h2 className="font-bold text-slate-900">{item.name}</h2><p className="mt-1 text-sm text-slate-500">{money(item.price)} each</p></div>
                <div className="flex items-center gap-3 rounded-xl border border-stone-200 bg-white p-1"><button disabled={!!createdOrder || !!payment || processing} aria-label={`Decrease ${item.name}`} onClick={() => updateQuantity(item.id, item.quantity - 1)} className="h-9 w-9 rounded-lg text-xl text-slate-700 hover:bg-orange-50 disabled:opacity-50">−</button><span className="w-5 text-center font-bold">{item.quantity}</span><button disabled={!!createdOrder || !!payment || processing} aria-label={`Increase ${item.name}`} onClick={() => updateQuantity(item.id, item.quantity + 1)} className="h-9 w-9 rounded-lg bg-[#e95735] text-xl text-white hover:bg-[#c83f26] disabled:opacity-50">+</button></div>
                <div className="w-24 text-right font-semibold">{money(item.price * item.quantity)}</div>
                <button disabled={!!createdOrder || !!payment || processing} onClick={() => removeFromCart(item.id)} className="text-sm text-red-600 hover:text-red-700 disabled:opacity-50">Remove</button>
              </article>
            ))}
          </section>

          <aside className="surface-card h-fit p-6">
            <h2 className="mb-5 text-xl font-bold text-gray-900">Price breakdown</h2>
            <section className="mb-6 rounded-xl border p-4">
              <h3 className="font-semibold text-gray-900">Delivery address</h3>
              {savedAddresses.length > 0 ? <>
                <label className="mt-3 block text-xs font-medium text-gray-600">Choose a saved address
                  <select required disabled={!!createdOrder || !!payment || processing} value={savedAddresses.find(item => savedAddressText(item) === deliveryAddress)?.id || ''} onChange={event => { const item = savedAddresses.find(entry => entry.id === event.target.value); if (item) { const text = savedAddressText(item); setDeliveryAddress(text); setSavedDeliveryAddress(text) } }} className="mt-1 w-full rounded-lg border bg-white p-2 text-sm text-gray-900">
                    <option value="">Select address</option>{savedAddresses.map(item => <option key={item.id} value={item.id}>{item.label} · {item.area}, {item.city}</option>)}
                  </select>
                </label>
                {savedDeliveryAddress && <p className="mt-3 rounded-lg bg-gray-50 p-3 text-sm leading-6 text-gray-700">{savedDeliveryAddress}</p>}
              </> : <p className="mt-2 text-sm text-gray-600">Add a complete address with apartment, area and PIN code in your address book before checkout.</p>}
              <Link to="/addresses" className="mt-3 inline-block text-sm font-semibold text-orange-600">Manage saved addresses</Link>
            </section>            <div className="space-y-3 text-sm">
              <div className="flex justify-between"><span className="text-gray-600">Item subtotal</span><span>{money(total)}</span></div>
              <div className="flex justify-between"><span className="text-gray-600">Estimated GST (5%)</span><span>{money(gst)}</span></div>
              <div className="flex justify-between"><span className="text-gray-600">Delivery fee{total >= 500 ? ' (free over ₹500)' : ''}</span><span>{deliveryFee === 0 ? 'Free' : money(deliveryFee)}</span></div>
              <div className="flex justify-between"><span className="text-gray-600">Platform fee</span><span>{money(platformFee)}</span></div>
            </div>
            <div className="my-5 border-t" />
            <div className="flex justify-between text-lg font-bold"><span>Total</span><span className="text-orange-600">{money(grandTotal)}</span></div>
            <p className="mt-4 text-xs leading-5 text-gray-500">Taxes and delivery fees are estimates and may be adjusted at checkout.</p>
            <section className="mt-6 border-t pt-5">
              <h3 className="mb-3 font-semibold text-gray-900">Payment method</h3>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {([{ id: 'CARD', label: 'Card' }, { id: 'UPI', label: 'UPI apps' }, { id: 'COD', label: 'Pay on delivery' }, { id: 'WALLET', label: `Wallet · ${money(walletBalance)}` }] as const).map(option => <button key={option.id} type="button" disabled={!!payment || processing} onClick={() => setPaymentMethod(option.id)} className={`rounded-lg border p-3 text-sm font-semibold disabled:opacity-50 ${paymentMethod === option.id ? 'border-orange-500 bg-orange-50 text-orange-700' : 'text-gray-700'}`}>{option.label}</button>)}
              </div>
              {paymentMethod === 'WALLET' && <p className="mt-3 rounded-lg bg-orange-50 p-3 text-sm text-orange-900">Wallet balance: <strong>{money(walletBalance)}</strong>. Refunds for cancelled prepaid orders are added here.</p>}
              {paymentMethod === 'CARD' && <div className="mt-4 space-y-3 rounded-xl bg-gray-50 p-4"><p className="text-sm font-semibold text-gray-800">Sandbox card details</p><p className="text-xs text-gray-500">Use test values only. Card details are checked in this page and never stored or sent to the sandbox service.</p><input aria-label="Test card number" inputMode="numeric" autoComplete="off" maxLength={19} placeholder="4242 4242 4242 4242" value={cardDetails.number} onChange={event => setCardDetails({ ...cardDetails, number: event.target.value.replace(/\D/g, '').slice(0, 16) })} className="input-field" /><input aria-label="Cardholder name" autoComplete="off" placeholder="Name on card" value={cardDetails.name} onChange={event => setCardDetails({ ...cardDetails, name: event.target.value })} className="input-field" /><div className="grid grid-cols-2 gap-3"><input aria-label="Card expiry" autoComplete="off" maxLength={5} placeholder="MM/YY" value={cardDetails.expiry} onChange={event => { const raw = event.target.value.replace(/\D/g, '').slice(0, 4); setCardDetails({ ...cardDetails, expiry: raw.length > 2 ? `${raw.slice(0, 2)}/${raw.slice(2)}` : raw }) }} className="input-field" /><input aria-label="Card security code" type="password" inputMode="numeric" autoComplete="off" maxLength={4} placeholder="CVV" value={cardDetails.cvv} onChange={event => setCardDetails({ ...cardDetails, cvv: event.target.value.replace(/\D/g, '').slice(0, 4) })} className="input-field" /></div></div>}
              {paymentMethod === 'UPI' && <div className="mt-4"><p className="mb-2 text-sm font-medium text-gray-700">Choose a UPI app</p><div className="grid grid-cols-3 gap-2">{[{ name: 'Google Pay', mark: 'G', color: 'text-blue-700 bg-blue-50' }, { name: 'PhonePe', mark: 'पे', color: 'text-purple-700 bg-purple-50' }, { name: 'Paytm', mark: '₹', color: 'text-sky-700 bg-sky-50' }].map(app => <button key={app.name} type="button" disabled={!!payment || processing} onClick={() => setUpiApp(app.name)} className={`rounded-xl border p-3 text-center ${upiApp === app.name ? 'border-orange-500 ring-1 ring-orange-300' : 'border-gray-200'}`}><span className={`mx-auto mb-2 flex h-9 w-9 items-center justify-center rounded-full text-lg font-extrabold ${app.color}`}>{app.mark}</span><span className="text-xs font-semibold text-gray-800">{app.name}</span></button>)}</div></div>}
              {paymentMethod === 'COD' && <p className="mt-3 rounded-lg bg-green-50 p-3 text-sm text-green-800">Pay {money(grandTotal)} in cash to your delivery partner when the order arrives.</p>}
              <p className="mt-3 text-xs text-gray-500">Card and UPI checkout use the local payment sandbox. No real payment is processed. Pay on delivery remains due until handoff.</p>
            </section>
            {paymentError && <AutoScrollAlert message={paymentError} className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700" />}
            {payment?.status === 'PENDING' ? (
              <div className="mt-6 rounded-xl border border-orange-200 bg-orange-50 p-4">
                <p className="font-semibold text-gray-900">Sandbox payment #{payment.id} is ready</p>
                <p className="mt-1 text-sm text-gray-600">This demo step does not charge money.</p>
                <button disabled={processing} onClick={completeDemoPayment} className="mt-4 w-full rounded-lg bg-orange-500 px-4 py-3 font-semibold text-white hover:bg-orange-600 disabled:opacity-60">{processing ? 'Processing…' : `Complete demo payment · ${money(Number(payment.amount))}`}</button>
              </div>
            ) : user ? (
              <button disabled={processing} onClick={startDemoPayment} className="mt-6 w-full rounded-lg bg-orange-500 px-4 py-3 font-semibold text-white hover:bg-orange-600 disabled:opacity-60">{processing ? 'Connecting…' : paymentMethod === 'COD' ? `Place order · Pay ${money(grandTotal)} on delivery` : createdOrder ? `Retry payment for order #${createdOrder.id}` : `Continue to sandbox payment · ${money(grandTotal)}`}</button>
            ) : (
              <Link to="/login" className="mt-6 block w-full rounded-lg bg-orange-500 px-4 py-3 text-center font-semibold text-white hover:bg-orange-600">Log in to continue</Link>
            )}
          </aside>
        </div>
      </div>
    </main>
  )
}
