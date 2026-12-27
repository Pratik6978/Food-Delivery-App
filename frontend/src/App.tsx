import { useEffect } from 'react'
import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom'
import { AuthProvider } from './contexts/AuthContext'
import { RestaurantProvider } from './contexts/RestaurantContext'
import { CartProvider } from './contexts/CartContext'
import Home from './pages/Home'
import Login from './pages/Login'
import Register from './pages/Register'
import Dashboard from './pages/Dashboard'
import RestaurantList from './pages/RestaurantList'
import RestaurantDetail from './pages/RestaurantDetail'
import MenuDetail from './pages/MenuDetail'
import Cart from './pages/Cart'
import OrderTracking from './pages/OrderTracking'
import OrderSuccess from './pages/OrderSuccess'
import OrderHistory from './pages/OrderHistory'
import CourierDashboard from './pages/CourierDashboard'
import RestaurantAdmin from './pages/RestaurantAdmin'
import Profile from './pages/Profile'
import PaymentMethods from './pages/PaymentMethods'
import Header from './components/Header'

function ScrollToTop() {
  const { pathname, search, hash } = useLocation()

  useEffect(() => {
    const target = hash ? document.getElementById(decodeURIComponent(hash.slice(1))) : null
    if (target) {
      target.scrollIntoView()
      return
    }
    window.scrollTo(0, 0)
  }, [pathname, search, hash])

  return null
}

function App() {
  return (
    <AuthProvider>
      <RestaurantProvider>
        <CartProvider>
          <BrowserRouter>
            <ScrollToTop />
            <Header />
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/restaurants" element={<RestaurantList />} />
              <Route path="/restaurants/:id" element={<RestaurantDetail />} />
              <Route path="/restaurants/:id/menus/:menuId" element={<MenuDetail />} />
              <Route path="/cart" element={<Cart />} />
              <Route path="/orders/:id/tracking" element={<OrderTracking />} />
              <Route path="/orders/:id/success" element={<OrderSuccess />} />
              <Route path="/orders/history" element={<OrderHistory />} />
              <Route path="/courier" element={<CourierDashboard />} />
              <Route path="/restaurant" element={<RestaurantAdmin />} />
              <Route path="/profile" element={<Profile />} />
              <Route path="/addresses" element={<Profile addressBookOnly />} />
              <Route path="/payment-methods" element={<PaymentMethods />} />
            </Routes>
          </BrowserRouter>
        </CartProvider>
      </RestaurantProvider>
    </AuthProvider>
  )
}

export default App
