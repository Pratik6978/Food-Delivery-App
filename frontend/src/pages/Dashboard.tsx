import { Link } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'

const roleLinks = {
  CUSTOMER: [
    { to: '/restaurants', title: 'Browse restaurants', description: 'Find a nearby kitchen and choose your next meal.', mark: '🍽' },
    { to: '/orders/history', title: 'Your orders', description: 'Check current progress and revisit past orders.', mark: '↗' },
    { to: '/profile', title: 'Profile & addresses', description: 'Keep your contact details and saved drop-offs up to date.', mark: '⌂' },
  ],
  RESTAURANT_ADMIN: [
    { to: '/restaurant', title: 'Kitchen orders', description: 'Review new orders and update preparation progress.', mark: '♨' },
    { to: '/profile', title: 'Profile', description: 'Manage your account details.', mark: '⌂' },
  ],
  COURIER: [
    { to: '/courier', title: 'Delivery queue', description: 'Accept ready orders and update each handoff.', mark: '➜' },
    { to: '/profile', title: 'Profile', description: 'Manage your account details.', mark: '⌂' },
  ],
}

export default function Dashboard() {
  const { user } = useAuth()
  const links = roleLinks[user?.role || 'CUSTOMER'] || roleLinks.CUSTOMER
  return <main className="min-h-screen bg-[#f8f6f2] pb-12"><div className="section-shell pt-8 sm:pt-12"><section className="relative isolate overflow-hidden rounded-[2rem] bg-[#193747] px-6 py-10 text-white sm:px-10 sm:py-12"><div className="absolute -right-12 -top-20 -z-10 h-64 w-64 rounded-full bg-orange-400/25 blur-3xl"/><p className="eyebrow text-orange-200">Your FoodDelivery space</p><h1 className="mt-3 text-3xl font-extrabold text-white sm:text-4xl">Welcome back, {user?.firstName}.</h1><p className="mt-3 max-w-xl text-white/75">Everything you need for your next meal, your saved places, and your current orders.</p></section>
    <section className="mt-7 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{links.map(item => <Link key={item.to} to={item.to} className="card group p-6"><span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-100 text-2xl text-[#c83f26] transition group-hover:bg-[#e95735] group-hover:text-white">{item.mark}</span><h2 className="mt-5 text-xl font-extrabold group-hover:text-[#c83f26]">{item.title}</h2><p className="mt-2 text-sm leading-6 text-slate-600">{item.description}</p><span className="mt-5 inline-block text-sm font-bold text-[#c83f26]">Open section →</span></Link>)}</section>
    <section className="mt-7 grid gap-4 md:grid-cols-3"><article className="surface-card flex items-center gap-4 p-5"><span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-100 text-xl">🥗</span><div><h3 className="font-extrabold">Local kitchens</h3><p className="mt-1 text-sm text-slate-500">Browse around Hinjawadi</p></div></article><article className="surface-card flex items-center gap-4 p-5"><span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-xl">◷</span><div><h3 className="font-extrabold">Order updates</h3><p className="mt-1 text-sm text-slate-500">Progress refreshes automatically</p></div></article><article className="surface-card flex items-center gap-4 p-5"><span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-sky-50 text-xl">⌖</span><div><h3 className="font-extrabold">Delivery details</h3><p className="mt-1 text-sm text-slate-500">Saved addresses in your profile</p></div></article></section>
  </div></main>
}
