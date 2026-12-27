import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useRestaurant } from '../contexts/RestaurantContext'
import { useCart } from '../contexts/CartContext'
import AutoScrollAlert from '../components/AutoScrollAlert'
import { dishImage } from '../utils/foodImages'

export default function MenuDetail() {
  const { id: restaurantId, menuId } = useParams()
  const { dishes, fetchDishes } = useRestaurant()
  const { cart, addToCart, updateQuantity } = useCart()
  const [error, setError] = useState('')

  useEffect(() => {
    if (menuId) void fetchDishes(Number(menuId))
  }, [menuId])

  function addDish(dish: typeof dishes[number]) {
    const result = addToCart({
      id: dish.id,
      name: dish.name,
      price: Number(dish.price),
      restaurantId: Number(restaurantId),
      restaurantName: 'Restaurant'
    })
    setError(result ? '' : 'Your cart has items from another restaurant. Clear it before ordering here.')
  }

  return (
    <main className="min-h-screen bg-gray-50 pb-24">
      <div className="bg-white shadow-sm"><div className="container mx-auto px-6 py-5"><Link to={`/restaurants/${restaurantId}`} className="text-orange-600">← Back to restaurant</Link></div></div>
      <div className="container mx-auto px-6 py-8">
        <h1 className="mb-6 text-3xl font-bold text-gray-900">Menu Items</h1>
        {error && <AutoScrollAlert message={error} className="mb-5 rounded-lg bg-red-50 p-4 text-red-700" />}
        {dishes.length === 0 ? <p className="rounded-xl bg-white p-6 text-gray-600">No dishes are available in this menu yet.</p> : (
          <div className="divide-y rounded-2xl bg-white px-6 shadow-sm">
            {dishes.filter(dish => dish.available).map(dish => {
              const quantity = cart.find(item => item.id === dish.id)?.quantity ?? 0
              return <article key={dish.id} className="flex flex-col gap-4 py-5 sm:flex-row sm:items-center sm:justify-between">
                <img src={dishImage(dish.name, dish.id, dish.image)} alt={dish.name} className="h-28 w-full rounded-xl object-cover sm:w-36" loading="lazy" />
                <div className="flex-1"><h2 className="text-lg font-semibold">{dish.name}</h2>{dish.description && <p className="mt-1 text-gray-600">{dish.description}</p>}<p className="mt-2 font-bold text-orange-600">₹{Number(dish.price).toFixed(2)}</p></div>
                {quantity === 0 ? <button onClick={() => addDish(dish)} className="rounded-lg bg-orange-500 px-5 py-2 font-semibold text-white">Add</button> : <div className="flex items-center gap-3"><button aria-label={`Decrease ${dish.name}`} onClick={() => updateQuantity(dish.id, quantity - 1)} className="h-9 w-9 rounded bg-orange-50 text-xl text-orange-700">−</button><span>{quantity}</span><button aria-label={`Increase ${dish.name}`} onClick={() => addDish(dish)} className="h-9 w-9 rounded bg-orange-500 text-xl text-white">+</button></div>}
              </article>
            })}
          </div>
        )}
      </div>
      {cart.length > 0 && <Link to="/cart" className="fixed bottom-5 right-5 rounded-full bg-orange-500 px-6 py-4 font-bold text-white shadow-lg">Go to cart · {cart.reduce((sum, item) => sum + item.quantity, 0)} items</Link>}
    </main>
  )
}
