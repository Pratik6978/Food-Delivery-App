import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { useCart } from '../contexts/CartContext'

export default function Header() {
  const { user, logout } = useAuth()
  const { cart } = useCart()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const itemCount = cart.reduce((sum, item) => sum + item.quantity, 0)
  const close = () => setOpen(false)

  return <header className="sticky top-0 z-50 border-b border-stone-200/80 bg-[#fffdfa]/95 shadow-sm backdrop-blur-xl">
    <div className="section-shell"><div className="flex h-[72px] items-center justify-between gap-4">
      <Link to="/" onClick={close} aria-label="FoodDelivery home" className="text-2xl font-black tracking-tight text-[#182b39] sm:text-[1.7rem]">Food<span className="text-[#e95735]">Delivery</span></Link>
      <button type="button" aria-expanded={open} aria-label={open ? 'Close navigation' : 'Open navigation'} onClick={() => setOpen(!open)} className="flex h-11 w-11 items-center justify-center rounded-xl border border-stone-200 text-xl text-slate-700 md:hidden">{open ? '×' : '☰'}</button>
      <nav className={`${open ? 'absolute inset-x-0 top-[72px] flex flex-col border-b border-stone-200 bg-[#fffdfa] p-4 shadow-xl' : 'hidden'} items-stretch gap-1 md:static md:flex md:flex-row md:items-center md:gap-2 md:border-0 md:bg-transparent md:p-0 md:shadow-none`} aria-label="Main navigation">
        {(!user || user.role === 'CUSTOMER') && <Link onClick={close} to="/" className="rounded-xl px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-orange-50 hover:text-[#c83f26]">Home</Link>}
        {user?.role === 'CUSTOMER'
          ? <Link onClick={close} to="/orders/history" className="rounded-xl px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-orange-50 hover:text-[#c83f26]">Orders</Link>
          : user && <Link onClick={close} to="/dashboard" className="rounded-xl px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-orange-50 hover:text-[#c83f26]">Dashboard</Link>}
        {user?.role === 'CUSTOMER' && <Link onClick={close} to="/cart" className="rounded-xl px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-orange-50 hover:text-[#c83f26]">Cart{itemCount > 0 && <span className="ml-2 rounded-full bg-[#e95735] px-2 py-0.5 text-xs font-bold text-white">{itemCount}</span>}</Link>}
        {user ? <>
          <Link onClick={close} to="/profile" className="flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-orange-50"><span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#193747] text-sm font-bold text-white">{user.firstName.charAt(0)}</span>{user.firstName}</Link>
          <button onClick={() => { logout(); close(); navigate('/login') }} className="rounded-xl px-4 py-3 text-left text-sm font-bold text-[#c83f26] hover:bg-red-50">Log out</button>
        </> : <div className="flex flex-col gap-2 border-t border-stone-100 pt-3 md:flex-row md:border-0 md:pt-0"><Link onClick={close} to="/login" className="rounded-xl px-4 py-3 text-center text-sm font-semibold text-slate-700 hover:bg-orange-50">Log in</Link><Link onClick={close} to="/register" className="btn-primary px-5 py-2.5 text-sm">Create account</Link></div>}
      </nav>
    </div></div>
  </header>
}
