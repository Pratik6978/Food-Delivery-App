import axios from 'axios'
import { createContext, useContext, useEffect, useRef, useState, ReactNode } from 'react'
import { useAuth } from './AuthContext'

type CartItem = {
  id: number
  name: string
  price: number
  quantity: number
  restaurantId: number
  restaurantName: string
}

type CartContextType = {
  cart: CartItem[]
  addToCart: (item: Omit<CartItem, 'quantity'>) => boolean
  removeFromCart: (id: number) => void
  updateQuantity: (id: number, quantity: number) => void
  clearCart: () => void
  total: number
  syncError: string
  syncing: boolean
}

const CartContext = createContext<CartContextType>({} as CartContextType)

type StoredCart = { key: string; items: CartItem[]; ready: boolean }

function readCart(storageKey: string): CartItem[] {
  try {
    const savedCart = localStorage.getItem(storageKey)
    return savedCart ? JSON.parse(savedCart) as CartItem[] : []
  } catch {
    return []
  }
}

function mergeCarts(serverCart: CartItem[], localCart: CartItem[]): CartItem[] {
  if (!serverCart.length) return localCart
  if (!localCart.length || serverCart[0].restaurantId !== localCart[0].restaurantId) return serverCart

  const merged = [...serverCart]
  for (const localItem of localCart) {
    const existing = merged.find(item => item.id === localItem.id)
    if (existing) {
      existing.quantity = Math.max(existing.quantity, localItem.quantity)
    } else {
      merged.push(localItem)
    }
  }
  return merged
}

export function CartProvider({ children }: { children: ReactNode }) {
  const { user, token } = useAuth()
  const storageKey = user ? `food-delivery-cart-user-${user.id}` : 'food-delivery-cart-guest'
  const [cartState, setCartState] = useState<StoredCart>(() => ({
    key: storageKey,
    items: readCart(storageKey),
    ready: !user || !token
  }))
  const [syncError, setSyncError] = useState('')
  const saveQueue = useRef<Promise<void>>(Promise.resolve())
  const lastLocalEdit = useRef(0)
  const localEditVersion = useRef(0)
  const cart = cartState.key === storageKey ? cartState.items : []
  const syncing = Boolean(user && token && (cartState.key !== storageKey || !cartState.ready))

  useEffect(() => {
    try { localStorage.removeItem('cart') } catch { /* Ignore storage restrictions. */ }
  }, [])

  useEffect(() => {
    let active = true
    const localCart = readCart(storageKey)
    if (!user || !token) {
      setCartState({ key: storageKey, items: localCart, ready: true })
      setSyncError('')
      return () => { active = false }
    }

    setCartState({ key: storageKey, items: localCart, ready: false })
    const startingEditVersion = localEditVersion.current
    axios.get<CartItem[]>('/api/v1/cart', {
      headers: { Authorization: `Bearer ${token}` }
    }).then(async response => {
      let items = response.data
      const migrationKey = `food-delivery-cart-migrated-${user.id}`
      const migrationNeeded = localStorage.getItem(migrationKey) !== 'true'
      const editedDuringLoad = localEditVersion.current !== startingEditVersion
      if (migrationNeeded || editedDuringLoad) {
        const latestLocalCart = editedDuringLoad ? readCart(storageKey) : localCart
        const migratedItems = mergeCarts(items, latestLocalCart)
        if (JSON.stringify(migratedItems) !== JSON.stringify(items)) {
          const migrated = await axios.put<CartItem[]>('/api/v1/cart', migratedItems, {
            headers: { Authorization: `Bearer ${token}` }
          })
          items = migrated.data
        }
        if (migrationNeeded) localStorage.setItem(migrationKey, 'true')
      }
      if (active) {
        localStorage.setItem(storageKey, JSON.stringify(items))
        setCartState({ key: storageKey, items, ready: true })
        setSyncError('')
      }
    }).catch(() => {
      if (active) {
        setCartState({ key: storageKey, items: localCart, ready: true })
        setSyncError('Your cart could not sync across devices. Check your connection and try again.')
      }
    })

    return () => { active = false }
  }, [storageKey, token, user?.id])

  useEffect(() => {
    if (!user || !token || cartState.key !== storageKey || !cartState.ready) return
    let active = true
    const timer = window.setTimeout(() => {
      saveQueue.current = saveQueue.current
        .catch(() => undefined)
        .then(() => axios.put('/api/v1/cart', cartState.items, {
          headers: { Authorization: `Bearer ${token}` }
        }).then(() => undefined))
        .then(() => { if (active) setSyncError('') })
        .catch(() => {
          if (active) setSyncError('Your cart could not sync across devices. Check your connection and try again.')
        })
    }, 300)
    return () => {
      active = false
      window.clearTimeout(timer)
    }
  }, [cartState, storageKey, token, user?.id])

  useEffect(() => {
    if (!user || !token || cartState.key !== storageKey || !cartState.ready) return
    let active = true
    const refresh = async () => {
      if (Date.now() - lastLocalEdit.current < 5_000) return
      try {
        const response = await axios.get<CartItem[]>('/api/v1/cart', {
          headers: { Authorization: `Bearer ${token}` }
        })
        if (!active) return
        if (JSON.stringify(response.data) !== JSON.stringify(cartState.items)) {
          localStorage.setItem(storageKey, JSON.stringify(response.data))
          setCartState({ key: storageKey, items: response.data, ready: true })
        }
        setSyncError('')
      } catch {
        if (active) setSyncError('Your cart could not sync across devices. Check your connection and try again.')
      }
    }
    const onFocus = () => { void refresh() }
    const timer = window.setInterval(() => { void refresh() }, 15_000)
    window.addEventListener('focus', onFocus)
    return () => {
      active = false
      window.clearInterval(timer)
      window.removeEventListener('focus', onFocus)
    }
  }, [cartState, storageKey, token, user?.id])

  function saveCart(nextCart: CartItem[]) {
    lastLocalEdit.current = Date.now()
    localEditVersion.current += 1
    setCartState({
      key: storageKey,
      items: nextCart,
      ready: cartState.key === storageKey && cartState.ready
    })
    localStorage.setItem(storageKey, JSON.stringify(nextCart))
  }

  function addToCart(item: Omit<CartItem, 'quantity'>) {
    if (cart.length > 0 && cart[0].restaurantId !== item.restaurantId) return false

    const existing = cart.find(i => i.id === item.id)
    const nextCart = existing
      ? cart.map(i => i.id === item.id ? { ...i, quantity: i.quantity + 1 } : i)
      : [...cart, { ...item, quantity: 1 }]
    saveCart(nextCart)
    return true
  }

  function removeFromCart(id: number) {
    saveCart(cart.filter(i => i.id !== id))
  }

  function updateQuantity(id: number, quantity: number) {
    if (quantity <= 0) {
      removeFromCart(id)
      return
    }
    saveCart(cart.map(i => i.id === id ? { ...i, quantity } : i))
  }

  function clearCart() {
    saveCart([])
  }

  const total = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0)

  return (
    <CartContext.Provider value={{ cart, addToCart, removeFromCart, updateQuantity, clearCart, total, syncError, syncing }}>
      {children}
    </CartContext.Provider>
  )
}

export function useCart() {
  return useContext(CartContext)
}
