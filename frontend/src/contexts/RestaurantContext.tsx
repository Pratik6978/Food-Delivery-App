import { createContext, useContext, useState, useEffect, ReactNode } from 'react'
import axios from 'axios'

type Restaurant = {
  id: number
  name: string
  description: string
  cuisine: string
  address: string
  phone: string
  email: string
  logo: string
  latitude?: number
  longitude?: number
  openingTime: string
  closingTime: string
  active: boolean
}

type Menu = {
  id: number
  name: string
  description: string
  itemType: string
  available: boolean
  price: number
  restaurantId: number
}

type Dish = {
  id: number
  name: string
  description: string
  image: string
  price: number
  available: boolean
  menuId: number
}

type RestaurantContextType = {
  restaurants: Restaurant[]
  menus: Menu[]
  dishes: Dish[]
  loading: boolean
  error: string
  fetchRestaurants: () => Promise<void>
  fetchMenus: (restaurantId: number) => Promise<Menu[]>
  fetchDishes: (menuId: number) => Promise<Dish[]>
  fetchRestaurantById: (id: number) => Promise<Restaurant | undefined>
}

const RestaurantContext = createContext<RestaurantContextType>({} as RestaurantContextType)

const API_URL = '/api/v1'

export function RestaurantProvider({ children }: { children: ReactNode }) {
  const [restaurants, setRestaurants] = useState<Restaurant[]>([])
  const [menus, setMenus] = useState<Menu[]>([])
  const [dishes, setDishes] = useState<Dish[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  async function fetchRestaurants() {
    setLoading(true)
    setError('')
    try {
      const response = await axios.get(`${API_URL}/restaurants`)
      setRestaurants(response.data)
    } catch (error) {
      console.error('Error fetching restaurants:', error)
      setError('Could not load restaurants. Check your connection and try again.')
    } finally {
      setLoading(false)
    }
  }

  async function fetchMenus(restaurantId: number): Promise<Menu[]> {
    try {
      const response = await axios.get(`${API_URL}/menus/restaurant/${restaurantId}`)
      setMenus(response.data)
      return response.data
    } catch (error) {
      console.error('Error fetching menus:', error)
      return []
    }
  }

  async function fetchDishes(menuId: number): Promise<Dish[]> {
    try {
      const response = await axios.get(`${API_URL}/dishes/menu/${menuId}`)
      setDishes(response.data)
      return response.data
    } catch (error) {
      console.error('Error fetching dishes:', error)
      return []
    }
  }

  async function fetchRestaurantById(id: number) {
    try {
      const response = await axios.get(`${API_URL}/restaurants/${id}`)
      return response.data
    } catch (error) {
      console.error('Error fetching restaurant:', error)
    }
  }

  useEffect(() => {
    fetchRestaurants()
  }, [])

  const value = {
    restaurants,
    menus,
    dishes,
    loading,
    error,
    fetchRestaurants,
    fetchMenus,
    fetchDishes,
    fetchRestaurantById
  }

  return <RestaurantContext.Provider value={value}>{children}</RestaurantContext.Provider>
}

export function useRestaurant() {
  return useContext(RestaurantContext)
}
