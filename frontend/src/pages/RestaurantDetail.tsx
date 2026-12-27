import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useRestaurant } from '../contexts/RestaurantContext'
import { useCart } from '../contexts/CartContext'
import { dishImage } from '../utils/foodImages'
import AutoScrollAlert from '../components/AutoScrollAlert'

type Dish = {
  id: number
  name: string
  description: string
  image?: string
  price: number
  available: boolean
}

type MenuWithDishes = {
  id: number
  name: string
  description?: string
  available: boolean
  dishes: Dish[]
}

const money = (amount: number) => `₹${amount.toFixed(2)}`

export default function RestaurantDetail() {
  const { id } = useParams()
  const { fetchRestaurantById, fetchMenus, fetchDishes } = useRestaurant()
  const { cart, addToCart, updateQuantity, total } = useCart()
  const [restaurant, setRestaurant] = useState<any>(null)
  const [menus, setMenus] = useState<MenuWithDishes[]>([])
  const [loading, setLoading] = useState(true)
  const [cartError, setCartError] = useState('')
  const [dishQuery, setDishQuery] = useState('')

  useEffect(() => {
    let active = true
    async function loadRestaurant() {
      if (!id) return
      setLoading(true)
      try {
        const restaurantId = Number(id)
        const [restaurantData, menuData] = await Promise.all([
          fetchRestaurantById(restaurantId),
          fetchMenus(restaurantId)
        ])
        const menuResults = await Promise.all(menuData.map(async menu => ({
          ...menu,
          dishes: await fetchDishes(menu.id)
        })))
        if (active) {
          setRestaurant(restaurantData)
          setMenus(menuResults)
        }
      } catch (error) {
        console.error('Error loading restaurant menu:', error)
      } finally {
        if (active) setLoading(false)
      }
    }
    loadRestaurant()
    return () => { active = false }
  }, [id])

  if (loading) return <div className="flex items-center justify-center min-h-screen">Loading restaurant menu...</div>
  if (!restaurant) return <div className="text-center py-12">Restaurant not found</div>

  const restaurantCart = cart.filter(item => item.restaurantId === restaurant.id)
  const itemCount = restaurantCart.reduce((sum, item) => sum + item.quantity, 0)
  const normalizedDishQuery = dishQuery.trim().toLowerCase()
  const visibleMenus = menus
    .map(menu => ({
      ...menu,
      dishes: menu.dishes.filter(dish => dish.available && (
        !normalizedDishQuery || `${dish.name} ${dish.description}`.toLowerCase().includes(normalizedDishQuery)
      )),
    }))
    .filter(menu => !normalizedDishQuery || menu.dishes.length > 0)

  function quantityFor(dishId: number) {
    return cart.find(item => item.id === dishId)?.quantity ?? 0
  }

  function addDish(dish: Dish) {
    const added = addToCart({
      id: dish.id,
      name: dish.name,
      price: Number(dish.price),
      restaurantId: restaurant.id,
      restaurantName: restaurant.name
    })
    setCartError(added ? '' : 'Your cart has items from another restaurant. Clear it before ordering here.')
  }

  return (
    <div className="min-h-screen bg-gray-50 pb-28">
      <div className="bg-white shadow-sm">
        <div className="container mx-auto px-4 py-4">
          <Link to="/restaurants" className="text-gray-600 hover:text-orange-600">← Back to Restaurants</Link>
        </div>
      </div>

      <section className="relative isolate min-h-[280px] overflow-hidden bg-[#193747]">
        <img src={restaurant.logo} alt={`${restaurant.name} restaurant`} className="absolute inset-0 -z-20 h-full w-full object-cover" onError={event => { event.currentTarget.style.display = 'none' }} />
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-[#142735]/95 via-[#142735]/65 to-[#142735]/15" />
        <div className="section-shell flex min-h-[280px] flex-col justify-end py-9 sm:py-12">
          <p className="eyebrow text-orange-200">{restaurant.cuisine}</p>
          <h1 className="mt-2 text-4xl font-extrabold text-white sm:text-5xl">{restaurant.name}</h1>
          <p className="mt-3 max-w-2xl text-white/80">{restaurant.description}</p>
          <p className="mt-2 text-sm text-white/70">{restaurant.address} · {restaurant.openingTime}–{restaurant.closingTime}</p>
        </div>
      </section>

      <main className="section-shell py-10">
        <h2 className="text-3xl font-bold text-gray-900 mb-2">Menu</h2>
        {cartError && <AutoScrollAlert message={cartError} className="mb-6 rounded-lg bg-red-50 p-4 text-red-700" />}
        {menus.length > 0 && <label className="mb-7 flex max-w-2xl items-center gap-3 rounded-2xl border border-stone-200 bg-white px-4 shadow-sm">
          <span aria-hidden="true" className="text-xl text-slate-400">⌕</span>
          <span className="sr-only">Search dishes in this restaurant</span>
          <input
            type="search"
            value={dishQuery}
            onChange={event => setDishQuery(event.target.value)}
            placeholder={`Search dishes at ${restaurant.name}`}
            className="h-12 w-full bg-transparent text-slate-800 outline-none placeholder:text-slate-400"
          />
        </label>}

        {menus.length === 0 ? (
          <div className="rounded-xl bg-white p-8 text-gray-600">This restaurant has no menus yet.</div>
        ) : visibleMenus.length === 0 ? (
          <div className="rounded-xl bg-white p-8 text-gray-600">No dishes match “{dishQuery.trim()}”. Try another search.</div>
        ) : visibleMenus.map(menu => (
          <section key={menu.id} className="surface-card mb-6 p-5 sm:p-7">
            <h3 className="text-2xl font-bold text-gray-900">{menu.name}</h3>
            {menu.description && <p className="mt-1 text-gray-600">{menu.description}</p>}
            <div className="mt-5 divide-y">
              {menu.dishes.map(dish => {
                const quantity = quantityFor(dish.id)
                return (
                  <article key={dish.id} className="flex flex-col gap-4 py-5 sm:flex-row sm:items-center sm:justify-between">
                    <img src={dishImage(dish.name, dish.id, dish.image)} alt={dish.name} className="h-28 w-full rounded-xl object-cover sm:w-36" loading="lazy" />
                    <div className="flex-1">
                      <h4 className="text-lg font-semibold text-gray-900">{dish.name}</h4>
                      {dish.description && <p className="mt-1 text-gray-600">{dish.description}</p>}
                      <p className="mt-2 font-bold text-orange-600">{money(Number(dish.price))}</p>
                    </div>
                    {quantity === 0 ? (
                      <button onClick={() => addDish(dish)} className="rounded-lg bg-orange-500 px-5 py-2 font-semibold text-white hover:bg-orange-600">Add</button>
                    ) : (
                      <div className="flex items-center gap-3 rounded-lg border border-orange-200 p-1">
                        <button aria-label={`Decrease ${dish.name}`} onClick={() => updateQuantity(dish.id, quantity - 1)} className="h-9 w-9 rounded-md bg-orange-50 text-xl font-bold text-orange-700 hover:bg-orange-100">−</button>
                        <span className="min-w-6 text-center font-semibold">{quantity}</span>
                        <button aria-label={`Increase ${dish.name}`} onClick={() => addDish(dish)} className="h-9 w-9 rounded-md bg-orange-500 text-xl font-bold text-white hover:bg-orange-600">+</button>
                      </div>
                    )}
                  </article>
                )
              })}
              {menu.dishes.length === 0 && <p className="py-5 text-gray-500">No available dishes in this menu.</p>}
            </div>
          </section>
        ))}
      </main>

      {itemCount > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t bg-white p-4 shadow-lg">
          <div className="container mx-auto flex items-center justify-between gap-4">
            <div><p className="font-bold text-gray-900">{itemCount} item{itemCount === 1 ? '' : 's'} · {money(total)}</p><p className="text-sm text-gray-500">Taxes and delivery are calculated in your cart.</p></div>
            <Link to="/cart" className="rounded-lg bg-orange-500 px-6 py-3 font-semibold text-white hover:bg-orange-600">Go to cart</Link>
          </div>
        </div>
      )}
    </div>
  )
}
