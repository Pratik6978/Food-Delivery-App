import { useEffect, useState } from 'react'
import axios from 'axios'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { useRestaurant } from '../contexts/RestaurantContext'
import { useLocation } from '../contexts/LocationContext'

const heroImage = 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=1400&q=85'
const heroSlides = [
  {
    image: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=1800&q=90',
    alt: 'A colorful fresh meal ready to enjoy',
    eyebrow: 'Good food, right around the corner',
    title: 'Your next favorite meal is',
    highlight: 'closer than you think.',
    description: 'Browse local kitchens, find a dish you love, and follow your order all the way to your door.',
  },
  {
    image: 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=1800&q=90',
    alt: 'A freshly prepared spread of restaurant dishes',
    eyebrow: 'A table full of possibilities',
    title: 'Make tonight',
    highlight: 'a little more delicious.',
    description: 'From comforting classics to new favorites, discover great food made by kitchens near you.',
  },
  {
    image: 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=1800&q=90',
    alt: 'Freshly grilled food served hot',
    eyebrow: 'Fresh from neighborhood kitchens',
    title: 'Big flavor is',
    highlight: 'on its way.',
    description: 'Choose your meal, place your order, and watch every delivery update from checkout to your door.',
  },
]
const PAYMENT_API = '/api/v1/payments'
const foodCategories = [
  { name: 'All', image: 'photo-1546069901-ba9599a7e63c' },
  { name: 'Paratha', image: 'photo-1788538397295-41114c76044d' },
  { name: 'Biryani', image: 'photo-1710091691780-c7eb0dc50cf8' },
  { name: 'Thali', image: 'photo-1546833999-b9f581a1996d' },
  { name: 'Dal Khichdi', image: 'photo-1547592180-85f173990554' },
  { name: 'Burger', image: 'photo-1568901346375-23c9450c58cd' },
  { name: 'Pizza', image: 'photo-1513104890138-7c749659a591' },
  { name: 'Cake', image: 'photo-1578985545062-69928b1d9587' },
  { name: 'Momo', image: 'photo-1563245372-f21724e3856d' },
  { name: 'Aloo Paratha', image: 'photo-1788538397295-41114c76044d' },
]
const deliveryAreas = [
  { id: 'hinjawadi-1', label: 'Hinjawadi Phase 1', latitude: 18.591, longitude: 73.738 },
  { id: 'hinjawadi-2', label: 'Hinjawadi Phase 2', latitude: 18.592, longitude: 73.712 },
  { id: 'wakad', label: 'Wakad', latitude: 18.598, longitude: 73.762 },
  { id: 'baner', label: 'Baner', latitude: 18.559, longitude: 73.786 },
  { id: 'balewadi', label: 'Balewadi', latitude: 18.576, longitude: 73.779 },
]

export default function Home() {
  const navigate = useNavigate()
  const { isAuthenticated, user, token } = useAuth()
  const { restaurants, loading, error: restaurantError, fetchRestaurants } = useRestaurant()
  const { location, locationLabel, status, error, retry, selectDeliveryArea } = useLocation()
  const [walletBalance, setWalletBalance] = useState<number | null>(null)
  const [activeHeroSlide, setActiveHeroSlide] = useState(0)
  const [heroPaused, setHeroPaused] = useState(false)
  const [reducedMotion, setReducedMotion] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const activeSlide = heroSlides[activeHeroSlide]
  const selectedArea = deliveryAreas.find(area => area.label === locationLabel)?.id
    || (locationLabel === 'Current location' ? 'current' : '')

  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
    const updatePreference = () => setReducedMotion(mediaQuery.matches)
    updatePreference()
    mediaQuery.addEventListener('change', updatePreference)
    return () => mediaQuery.removeEventListener('change', updatePreference)
  }, [])

  useEffect(() => {
    if (heroPaused || reducedMotion) return
    const timer = window.setInterval(() => {
      setActiveHeroSlide(current => (current + 1) % heroSlides.length)
    }, 6500)
    return () => window.clearInterval(timer)
  }, [heroPaused, reducedMotion])

  useEffect(() => {
    if (user?.role !== 'CUSTOMER' || !token) {
      setWalletBalance(null)
      return
    }
    let active = true
    axios.get<{ balance: number }>(`${PAYMENT_API}/wallet/${user.id}`, {
      headers: { Authorization: `Bearer ${token}` }
    }).then(response => {
      if (active) setWalletBalance(Number(response.data.balance))
    }).catch(error => {
      console.error('Could not load wallet balance on the landing page:', error)
      if (active) setWalletBalance(null)
    })
    return () => { active = false }
  }, [user?.id, user?.role, token])

  if (loading) return <div className="flex min-h-[70vh] items-center justify-center bg-orange-50 text-slate-700">Finding something delicious…</div>

  return <main className="bg-[#f8f6f2]">
    <section className="section-shell py-4 sm:py-6">
      <div role="region" aria-roledescription="carousel" aria-label="Featured meals" className="home-hero relative isolate overflow-hidden rounded-[2rem] bg-[#182b39] shadow-2xl shadow-slate-900/10" onMouseEnter={() => setHeroPaused(true)} onMouseLeave={() => setHeroPaused(false)}>
        <img key={activeSlide.image} src={activeSlide.image} alt={activeSlide.alt} className="home-hero-image absolute inset-0 -z-20 h-full w-full object-cover object-center" fetchPriority={activeHeroSlide === 0 ? 'high' : 'auto'} />
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-[#142735]/95 via-[#142735]/75 to-[#142735]/10" />
        <div className="relative grid items-center gap-5 px-5 py-7 sm:px-9 sm:py-9 lg:min-h-[410px] lg:grid-cols-[1.1fr_.9fr] lg:gap-10 lg:px-14">
          <div>
            <span key={`eyebrow-${activeHeroSlide}`} className="home-hero-copy eyebrow inline-flex w-fit items-center gap-2 rounded-full bg-white/10 px-4 py-2 text-orange-100 ring-1 ring-white/20">{activeSlide.eyebrow}</span>
            <h1 key={`title-${activeHeroSlide}`} aria-live="polite" className="home-hero-copy mt-4 max-w-3xl text-4xl font-extrabold leading-[1.08] text-white sm:text-5xl xl:text-6xl">{activeSlide.title} <span className="text-[#ffb477]">{activeSlide.highlight}</span></h1>
            <p key={`description-${activeHeroSlide}`} className="home-hero-description mt-4 max-w-xl text-sm leading-6 text-white/80 sm:text-base">{activeSlide.description}</p>
            <div className="mt-5 flex flex-wrap gap-3">
              <Link to={isAuthenticated ? '/restaurants' : '/register'} className="btn-primary px-6 py-3">{isAuthenticated ? 'Explore restaurants' : 'Start ordering'}</Link>
              {!isAuthenticated && <Link to="/login" className="btn-secondary border-white/20 bg-white/10 px-6 py-3 text-white hover:bg-white/20">Sign in</Link>}
            </div>
            <div className="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-xs font-medium text-white/75 sm:text-sm"><span>Freshly prepared</span><span>Live order updates</span><span>Easy checkout</span></div>
            <div role="group" aria-label="Featured food slideshow controls" className="hero-slide-controls mt-5 flex items-center gap-2">
              <button type="button" aria-label="Previous slide" onClick={() => setActiveHeroSlide(current => (current + heroSlides.length - 1) % heroSlides.length)} className="flex h-9 w-9 items-center justify-center rounded-full border border-white/25 bg-white/10 text-white hover:bg-white/20">‹</button>
              {heroSlides.map((slide, index) => <button key={slide.image} type="button" aria-label={`Show slide ${index + 1}`} aria-pressed={activeHeroSlide === index} onClick={() => setActiveHeroSlide(index)} className="hero-slide-dot h-2 w-2 rounded-full bg-white/50 hover:bg-white/80" />)}
              <button type="button" aria-label="Next slide" onClick={() => setActiveHeroSlide(current => (current + 1) % heroSlides.length)} className="flex h-9 w-9 items-center justify-center rounded-full border border-white/25 bg-white/10 text-white hover:bg-white/20">›</button>
              <span className="ml-2 text-xs font-semibold tabular-nums text-white/65">{String(activeHeroSlide + 1).padStart(2, '0')} / {String(heroSlides.length).padStart(2, '0')}</span>
            </div>
          </div>
          <div className="max-w-xl rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-sm lg:ml-auto">
            <label htmlFor="delivery-area" className="block text-sm font-bold text-white">Choose your delivery area</label>
            <div className="mt-2 flex flex-col gap-2 sm:flex-row">
              <select
                id="delivery-area"
                value={selectedArea}
                onChange={event => {
                  const area = deliveryAreas.find(option => option.id === event.target.value)
                  if (area) selectDeliveryArea({ latitude: area.latitude, longitude: area.longitude }, area.label)
                }}
                className="h-12 min-w-0 flex-1 rounded-xl border border-white/20 bg-white px-4 text-sm font-semibold text-slate-800 outline-none focus:ring-4 focus:ring-orange-300/40"
              >
                <option value="">Select an area near you</option>
                {locationLabel === 'Current location' && <option value="current">Current location</option>}
                {deliveryAreas.map(area => <option key={area.id} value={area.id}>{area.label}</option>)}
              </select>
              <button
                type="button"
                onClick={retry}
                disabled={status === 'requesting'}
                className="inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-xl border border-white/25 bg-white/10 px-4 text-sm font-bold text-white transition hover:bg-white/20 disabled:cursor-wait disabled:opacity-60"
              >
                <span aria-hidden="true">⌖</span>
                {status === 'requesting' ? 'Finding you...' : 'Use current location'}
              </button>
            </div>
            {location && <p className="mt-2 text-xs text-white/70">Delivering to: {locationLabel || 'Selected area'}</p>}
            {error && <p role="alert" className="mt-2 text-sm text-orange-100">{error}</p>}
          </div>
        </div>
      </div>
    </section>

    <section aria-label="Popular food categories" className="bg-[#17181d] py-5 sm:py-7">
      <div className="section-shell">
        <div className="flex snap-x snap-mandatory gap-5 overflow-x-auto pb-2 sm:gap-7">
          {foodCategories.map((category, index) => <Link
            key={category.name}
            to={category.name === 'All' ? '/restaurants' : `/restaurants?category=${encodeURIComponent(category.name)}`}
            className="group flex w-[104px] shrink-0 snap-start flex-col items-center text-center sm:w-[128px]"
          >
            <span className={`relative block h-[88px] w-[104px] overflow-hidden rounded-2xl bg-[#27282f] sm:h-[108px] sm:w-[128px] ${index === 0 ? 'ring-2 ring-[#e94856] ring-offset-2 ring-offset-[#17181d]' : ''}`}>
              <img
                src={`https://images.unsplash.com/${category.image}?auto=format&fit=crop&w=320&h=260&q=80`}
                alt=""
                loading="lazy"
                onError={event => { event.currentTarget.src = heroImage }}
                className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
              />
            </span>
            <span className="mt-2.5 text-sm font-semibold text-white transition group-hover:text-orange-200 sm:text-base">{category.name}</span>
          </Link>)}
        </div>
      </div>
    </section>

    <section className="section-shell pt-6">
      <form
        onSubmit={event => {
          event.preventDefault()
          const search = searchQuery.trim()
          if (search) navigate(`/restaurants?search=${encodeURIComponent(search)}`)
        }}
        className="flex flex-col gap-3 rounded-2xl border border-stone-200 bg-white p-3 shadow-sm sm:flex-row"
      >
        <label htmlFor="home-search" className="flex min-w-0 flex-1 items-center gap-3 px-3">
          <span aria-hidden="true" className="text-xl text-slate-400">⌕</span>
          <span className="sr-only">Search restaurants or dishes</span>
          <input
            id="home-search"
            type="search"
            value={searchQuery}
            onChange={event => setSearchQuery(event.target.value)}
            placeholder="Search restaurants, dishes, or cuisine"
            className="h-12 w-full bg-transparent text-slate-800 outline-none placeholder:text-slate-400"
          />
        </label>
        <button type="submit" className="btn-primary px-7">Search</button>
      </form>
    </section>

    {(!user || user.role === 'CUSTOMER') && <section className="section-shell pb-4">
      <div className="flex flex-col gap-5 rounded-3xl border border-orange-100 bg-gradient-to-r from-orange-50 via-white to-amber-50 p-6 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:p-8">
        <div>
          <p className="eyebrow">Wallet & refunds</p>
          <h2 className="mt-1 text-2xl font-extrabold text-slate-900">
            {user?.role === 'CUSTOMER'
              ? walletBalance === null ? 'Your Food Delivery wallet' : `₹${walletBalance.toFixed(2)} available`
              : 'Refunds, ready for your next order'}
          </h2>
          <p className="mt-2 max-w-xl text-sm leading-6 text-slate-600">
            Cancelled prepaid orders are refunded to your wallet, which you can choose at checkout.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          {user?.role === 'CUSTOMER' ? <>
            <Link to="/profile#wallet" className="btn-secondary">View wallet</Link>
            <Link to="/cart" className="btn-primary">Use wallet at checkout</Link>
          </> : <Link to="/login" className="btn-primary">Sign in to view wallet</Link>}
        </div>
      </div>
    </section>}

    <section className="section-shell py-10 sm:py-16">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4"><div><p className="eyebrow">Picked for you</p><h2 className="mt-2 text-3xl font-extrabold sm:text-4xl">Restaurants near you</h2><p className="mt-2 text-slate-600">Local restaurants and their menus, ready to explore.</p></div><Link to="/restaurants" className="inline-flex items-center gap-2 rounded-xl bg-[#193747] px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#244b5e]">See all restaurants <span aria-hidden="true">→</span></Link></div>
      {restaurants.length ? <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{restaurants.slice(0, 6).map(restaurant => <Link key={restaurant.id} to={`/restaurants/${restaurant.id}`} className="card group block">
        <div className="relative h-56 overflow-hidden bg-orange-100"><img src={restaurant.logo} alt={`${restaurant.name} food and restaurant`} className="h-full w-full object-cover transition duration-500 group-hover:scale-105" loading="lazy" onError={event => { event.currentTarget.src = heroImage }} /><span className="absolute bottom-4 left-4 rounded-full bg-white/95 px-3 py-1.5 text-xs font-bold text-slate-800 shadow">{restaurant.cuisine}</span></div>
        <div className="p-5"><div className="flex items-start justify-between gap-3"><h3 className="text-xl font-bold group-hover:text-[#c83f26]">{restaurant.name}</h3><span className={`shrink-0 rounded-full px-3 py-1 text-xs font-bold ${restaurant.active ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>{restaurant.active ? 'Open' : 'Closed'}</span></div><p className="mt-2 line-clamp-2 text-sm leading-6 text-slate-600">{restaurant.address}</p><div className="mt-5 flex items-center justify-between border-t border-stone-100 pt-4 text-sm"><span className="text-slate-500">{restaurant.openingTime} – {restaurant.closingTime}</span><span className="font-bold text-[#c83f26]">View menu <span aria-hidden="true">→</span></span></div></div>
      </Link>)}</div> : <div className="surface-card p-10 text-center text-slate-600">
        <p role={restaurantError ? 'alert' : undefined}>{restaurantError || 'No restaurants are available right now.'}</p>
        {restaurantError && <button type="button" onClick={() => void fetchRestaurants()} className="btn-secondary mt-5">Retry</button>}
      </div>}
    </section>

    <section className="border-y border-stone-200 bg-white py-12 sm:py-16"><div className="section-shell grid gap-5 sm:grid-cols-3">{[
      { icon: '01', title: 'Find your place', text: 'Explore nearby restaurants and browse their available dishes.' },
      { icon: '02', title: 'Make it yours', text: 'Choose portions, add your address and select a payment method.' },
      { icon: '03', title: 'Follow every step', text: 'See your order progress and delivery details in one place.' },
    ].map(item => <article key={item.icon} className="rounded-2xl bg-[#faf8f5] p-6"><span className="flex h-11 w-11 items-center justify-center rounded-xl bg-orange-100 font-extrabold text-[#c83f26]">{item.icon}</span><h3 className="mt-5 text-lg font-bold">{item.title}</h3><p className="mt-2 text-sm leading-6 text-slate-600">{item.text}</p></article>)}</div></section>
  </main>
}
