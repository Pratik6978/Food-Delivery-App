import { useEffect, useMemo, useRef, useState } from 'react'
import axios from 'axios'
import { Link, useSearchParams } from 'react-router-dom'
import { useRestaurant } from '../contexts/RestaurantContext'
import { useCart } from '../contexts/CartContext'
import { dishImage } from '../utils/foodImages'
import AutoScrollAlert from '../components/AutoScrollAlert'

const API_URL = '/api/v1'
type RestaurantItem = ReturnType<typeof useRestaurant>['restaurants'][number]
type MenuItem = { id: number; available: boolean }
type DishItem = { id: number; name: string; description: string; image?: string; price: number; available: boolean }

function matchingDishes(dishes: DishItem[] | undefined, query: string) {
  const search = query.trim().toLowerCase()
  const available = dishes || []
  return search
    ? available.filter(dish => `${dish.name} ${dish.description}`.toLowerCase().includes(search))
    : available
}

export default function RestaurantList() {
  const { restaurants, loading, error: restaurantError, fetchRestaurants } = useRestaurant()
  const { cart, addToCart, updateQuantity } = useCart()
  const [searchParams, setSearchParams] = useSearchParams()
  const category = searchParams.get('category')?.trim() || ''
  const searchTerm = searchParams.get('search')?.trim() || ''
  const dishTerm = category || searchTerm
  const [query, setQuery] = useState(searchTerm || category)
  const [cuisine, setCuisine] = useState('All')
  const [categoryRestaurants, setCategoryRestaurants] = useState<typeof restaurants>([])
  const [categoryDishes, setCategoryDishes] = useState<Record<number, DishItem[]>>({})
  const [categoryLoading, setCategoryLoading] = useState(false)
  const [categoryError, setCategoryError] = useState('')
  const [cartError, setCartError] = useState('')
  const dishCarousels = useRef<Record<number, HTMLDivElement | null>>({})

  useEffect(() => {
    setQuery(searchTerm || category)
  }, [searchTerm, category])

  useEffect(() => {
    if (!dishTerm) {
      setCategoryRestaurants([])
      setCategoryDishes({})
      setCategoryError('')
      setCategoryLoading(false)
      return
    }
    let active = true
    setCategoryLoading(true)
    setCategoryError('')
    async function loadCategoryRestaurants() {
      try {
        const response = await axios.get<RestaurantItem[]>(`${API_URL}/restaurants/by-dish`, { params: { category: dishTerm } })
        const results = await Promise.all(response.data.map(async restaurant => {
          const menusResponse = await axios.get<MenuItem[]>(`${API_URL}/menus/restaurant/${restaurant.id}`)
          const availableMenus = menusResponse.data.filter(menu => menu.available)
          const dishResponses = await Promise.all(availableMenus.map(menu =>
            axios.get<DishItem[]>(`${API_URL}/dishes/menu/${menu.id}`)
          ))
          const term = dishTerm.toLowerCase()
          const dishes = dishResponses.flatMap(dishesResponse => dishesResponse.data).filter(dish =>
            dish.available &&
            (`${dish.name} ${dish.description}`).toLowerCase().includes(term)
          )
          return { restaurant, dishes }
        }))
        if (active) {
          const matched = results.filter(result => result.dishes.length > 0)
          setCategoryRestaurants(matched.map(result => result.restaurant))
          setCategoryDishes(Object.fromEntries(matched.map(result => [result.restaurant.id, result.dishes])))
        }
      } catch (error) {
        console.error('Could not find restaurants for food category:', error)
        if (active) setCategoryError('Could not load restaurants for this food category. Please try again.')
      } finally {
        if (active) setCategoryLoading(false)
      }
    }
    void loadCategoryRestaurants()
    return () => { active = false }
  }, [dishTerm])

  const cuisines = useMemo(
    () => ['All', ...Array.from(new Set(restaurants.map(restaurant => restaurant.cuisine).filter(Boolean)))],
    [restaurants]
  )

  const filtered = useMemo(() => {
    const search = query.trim().toLowerCase()
    const matchesName = (restaurant: RestaurantItem) =>
      !search || [restaurant.name, restaurant.cuisine, restaurant.address].some(value =>
        value?.toLowerCase().includes(search)
      )
    const matchesDish = (restaurant: RestaurantItem) => Boolean(matchingDishes(categoryDishes[restaurant.id], query).length)
    const nameMatches = restaurants.filter(matchesName)
    const source = category
      ? categoryRestaurants
      : searchTerm
        ? [...nameMatches, ...categoryRestaurants]
        : restaurants
    const uniqueSource = Array.from(new Map(source.map(restaurant => [restaurant.id, restaurant])).values())
    return uniqueSource.filter(restaurant =>
      (cuisine === 'All' || restaurant.cuisine === cuisine) &&
      (category ? matchesName(restaurant) || matchesDish(restaurant) : searchTerm ? matchesName(restaurant) || matchesDish(restaurant) : matchesName(restaurant))
    )
  }, [restaurants, categoryRestaurants, categoryDishes, category, searchTerm, cuisine, query])

  const showDishResults = Boolean(category || (searchTerm && filtered.some(restaurant =>
    matchingDishes(categoryDishes[restaurant.id], query).length > 0
  )))

  function scrollDishes(restaurantId: number, direction: -1 | 1) {
    dishCarousels.current[restaurantId]?.scrollBy({
      left: direction * Math.max(240, (dishCarousels.current[restaurantId]?.clientWidth || 0) * 0.75),
      behavior: 'smooth',
    })
  }

  function addDish(restaurant: RestaurantItem, dish: DishItem) {
    const added = addToCart({
      id: dish.id,
      name: dish.name,
      price: Number(dish.price),
      restaurantId: restaurant.id,
      restaurantName: restaurant.name,
    })
    setCartError(added ? '' : 'Your cart has items from another restaurant. Clear it before ordering here.')
  }

  if (loading) {
    return <main className="flex min-h-[70vh] items-center justify-center bg-[#f8f6f2] text-slate-600">
      Finding nearby restaurants...
    </main>
  }

  if (restaurantError) {
    return <main className="min-h-[70vh] bg-[#f8f6f2] px-4 py-16">
      <section className="surface-card mx-auto max-w-2xl p-10 text-center">
        <p role="alert" className="text-slate-700">{restaurantError}</p>
        <button type="button" onClick={() => void fetchRestaurants()} className="btn-primary mt-5">Retry</button>
      </section>
    </main>
  }

  return <main className="min-h-screen bg-[#f8f6f2] pb-16">
    <section className="section-shell pt-8 sm:pt-12">
      <div className="relative overflow-hidden rounded-[2rem] bg-[#193747] px-6 py-9 text-white sm:px-10 sm:py-12">
        <div className="absolute -right-20 -top-24 h-72 w-72 rounded-full bg-orange-400/20 blur-3xl" />
        <p className="eyebrow text-orange-200">Nearby kitchens</p>
        <h1 className="mt-3 max-w-2xl text-3xl font-extrabold text-white sm:text-5xl">{category ? `${category} restaurants` : searchTerm ? `Search results for “${searchTerm}”` : 'Choose what sounds good today.'}</h1>
        <p className="mt-3 max-w-xl text-white/75">{category ? `Restaurants with ${category} available on their menu.` : searchTerm ? 'Matches include restaurant names, cuisines, and available dishes.' : 'Explore menus from local restaurants around Hinjawadi.'}</p>
      </div>

      <form
        onSubmit={event => {
          event.preventDefault()
          const search = query.trim()
          setSearchParams(search ? { search } : category ? { category } : {})
        }}
        className="mt-7 flex flex-col gap-3 rounded-2xl border border-stone-200/80 bg-white p-3 shadow-sm sm:flex-row"
      >
        <label className="flex min-w-0 flex-1 items-center gap-3 px-3">
          <span aria-hidden="true" className="text-slate-400">⌕</span>
          <span className="sr-only">Search restaurants or dishes</span>
          <input
            type="search"
            value={query}
            onChange={event => setQuery(event.target.value)}
            placeholder="Search restaurant, dish, cuisine or area"
            className="h-11 w-full bg-transparent text-slate-800 outline-none placeholder:text-slate-400"
          />
        </label>
        <select
          value={cuisine}
          onChange={event => setCuisine(event.target.value)}
          aria-label="Filter by cuisine"
          className="h-11 rounded-xl border border-stone-200 bg-stone-50 px-4 text-sm font-semibold text-slate-700 outline-none focus:border-orange-400"
        >
          {cuisines.map(item => <option key={item} value={item}>{item}</option>)}
        </select>
        <button type="submit" className="btn-primary px-6">Search</button>
      </form>

      <div className="mb-6 mt-8 flex items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Restaurants</p>
          <h2 className="mt-2 text-2xl font-extrabold sm:text-3xl">{filtered.length} place{filtered.length === 1 ? '' : 's'} available</h2>
        </div>
        {(category || searchTerm) && <button type="button" onClick={() => { setQuery(''); setSearchParams({}) }} className="text-sm font-bold text-[#c83f26] hover:underline">Show all restaurants</button>}
      </div>

      {cartError && <AutoScrollAlert message={cartError} className="mb-5 rounded-xl border border-red-100 bg-red-50 p-4 text-sm text-red-700" />}
      {categoryLoading ? <div className="surface-card p-10 text-center text-slate-600">Finding restaurants and dishes for {dishTerm}...</div>
      : categoryError ? <div role="alert" className="rounded-2xl border border-red-100 bg-red-50 p-6 text-sm text-red-700">{categoryError}</div>
      : filtered.length && showDishResults ? <div className="space-y-5">
        {filtered.map(restaurant => {
          const dishes = matchingDishes(categoryDishes[restaurant.id], query)
          return <article key={restaurant.id} className="surface-card p-4 sm:p-5">
          <div className="mb-4 flex items-center gap-3">
            <img src={restaurant.logo} alt="" className="h-12 w-12 rounded-xl object-cover" loading="lazy" />
            <div className="min-w-0 flex-1">
              <Link to={`/restaurants/${restaurant.id}`} className="block truncate text-xl font-black tracking-tight text-[#193747] hover:text-[#c83f26] sm:text-2xl">{restaurant.name}</Link>
              <p className="mt-0.5 truncate text-sm text-slate-500">{restaurant.cuisine}{dishes.length ? ` · ${dishes.length} matching dishes` : ''}</p>
            </div>
            {dishes.length > 0 && <div className="flex shrink-0 gap-2">
              <button type="button" aria-label={`Previous matching dishes at ${restaurant.name}`} onClick={() => scrollDishes(restaurant.id, -1)} className="flex h-10 w-10 items-center justify-center rounded-full border border-stone-200 bg-white text-lg font-bold text-slate-700 hover:bg-orange-50">‹</button>
              <button type="button" aria-label={`Next matching dishes at ${restaurant.name}`} onClick={() => scrollDishes(restaurant.id, 1)} className="flex h-10 w-10 items-center justify-center rounded-full border border-stone-200 bg-white text-lg font-bold text-slate-700 hover:bg-orange-50">›</button>
            </div>}
          </div>
          {dishes.length > 0 ? <div ref={element => { dishCarousels.current[restaurant.id] = element }} className="flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-smooth pb-2">
            {dishes.map(dish => {
              const quantity = cart.find(item => item.id === dish.id)?.quantity ?? 0
              return <article key={dish.id} className="group w-[210px] shrink-0 snap-start overflow-hidden rounded-2xl border border-stone-200 bg-white transition hover:border-orange-200 hover:shadow-md sm:w-[240px]">
                <Link to={`/restaurants/${restaurant.id}`} className="block">
                  <img src={dishImage(dish.name, dish.id, dish.image)} alt={dish.name} className="h-32 w-full object-cover" loading="lazy" />
                  <div className="p-3.5">
                    <h3 className="text-sm font-semibold text-slate-900 group-hover:text-[#c83f26]">{dish.name}</h3>
                    <p className="mt-1 line-clamp-2 min-h-10 text-xs leading-5 text-slate-500">{dish.description}</p>
                    <p className="mt-2 font-extrabold text-slate-900">₹{Number(dish.price).toFixed(2)}</p>
                  </div>
                </Link>
                <div className="px-3.5 pb-3.5">
                  {quantity === 0 ? <button type="button" onClick={() => addDish(restaurant, dish)} className="w-full rounded-xl bg-orange-500 px-3 py-2 text-sm font-bold text-white transition hover:bg-orange-600">Add</button>
                  : <div className="flex items-center justify-between rounded-xl border border-orange-200 p-1">
                    <button type="button" aria-label={`Decrease ${dish.name}`} onClick={() => updateQuantity(dish.id, quantity - 1)} className="h-9 w-9 rounded-lg bg-orange-50 text-xl font-bold text-orange-700 hover:bg-orange-100">−</button>
                    <span className="font-semibold text-slate-800">{quantity}</span>
                    <button type="button" aria-label={`Increase ${dish.name}`} onClick={() => addDish(restaurant, dish)} className="h-9 w-9 rounded-lg bg-orange-500 text-xl font-bold text-white hover:bg-orange-600">+</button>
                  </div>}
                </div>
              </article>
            })}
          </div> : <Link to={`/restaurants/${restaurant.id}`} className="block rounded-xl bg-stone-50 p-4 text-sm font-semibold text-[#c83f26] hover:bg-orange-50">No matching dish found, but this restaurant matches your search. View menu →</Link>}
        </article>
        })}
      </div>
      : filtered.length ? <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map(restaurant => <Link key={restaurant.id} to={`/restaurants/${restaurant.id}`} className="card group block">
          <div className="relative h-52 overflow-hidden bg-orange-100">
            <img src={restaurant.logo} alt={`${restaurant.name} restaurant`} className="h-full w-full object-cover" loading="lazy"
              onError={event => { event.currentTarget.src = 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=900&q=80' }} />
            <span className="absolute bottom-4 left-4 rounded-full bg-white/95 px-3 py-1.5 text-xs font-bold text-slate-800 shadow">{restaurant.cuisine}</span>
          </div>
          <div className="p-5">
            <div className="flex items-start justify-between gap-3">
              <h3 className="text-xl font-bold group-hover:text-[#c83f26]">{restaurant.name}</h3>
              <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-bold ${restaurant.active ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>
                {restaurant.active ? 'Open' : 'Closed'}
              </span>
            </div>
            <p className="mt-2 line-clamp-2 text-sm leading-6 text-slate-600">{restaurant.address}</p>
            <div className="mt-5 flex items-center justify-between border-t border-stone-100 pt-4 text-sm">
              <span className="text-slate-500">{restaurant.openingTime} – {restaurant.closingTime}</span>
              <span className="font-bold text-[#c83f26]">View menu →</span>
            </div>
          </div>
        </Link>)}
      </div> : <div className="surface-card p-10 text-center">
        <p className="text-lg font-bold text-slate-800">{category ? `No restaurants currently have ${category} on the menu.` : searchTerm ? `No restaurants or dishes match “${searchTerm}”.` : 'No restaurants match your search'}</p>
        <button type="button" onClick={() => { setQuery(''); setCuisine('All'); setSearchParams({}) }} className="btn-secondary mt-5">Clear filters</button>
      </div>}
    </section>
  </main>
}
