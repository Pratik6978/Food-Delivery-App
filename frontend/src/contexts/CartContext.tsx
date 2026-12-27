import { createContext, useContext, useEffect, useState, ReactNode } from 'react'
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
}

const CartContext = createContext<CartContextType>({} as CartContextType)

function readCart(storageKey: string): CartItem[] {
  try {
    const savedCart = localStorage.getItem(storageKey)
    return savedCart ? JSON.parse(savedCart) as CartItem[] : []
  } catch {
    return []
  }
}

export function CartProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  const storageKey = user ? `food-delivery-cart-user-${user.id}` : 'food-delivery-cart-guest'
  const [cartState, setCartState] = useState(() => ({ key: storageKey, items: readCart(storageKey) }))
  const cart = cartState.key === storageKey ? cartState.items : []

  useEffect(() => {
    try { localStorage.removeItem('cart') } catch { /* Ignore storage restrictions. */ }
  }, [])

  useEffect(() => {
    setCartState({ key: storageKey, items: readCart(storageKey) })
  }, [storageKey])

  function saveCart(nextCart: CartItem[]) {
    setCartState({ key: storageKey, items: nextCart })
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
    <CartContext.Provider value={{ cart, addToCart, removeFromCart, updateQuantity, clearCart, total }}>
      {children}
    </CartContext.Provider>
  )
}

export function useCart() {
  return useContext(CartContext)
}
