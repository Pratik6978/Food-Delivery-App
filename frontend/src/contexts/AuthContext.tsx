import { createContext, useContext, useState, useEffect, ReactNode } from 'react'
import axios from 'axios'

type User = {
  id: number
  firstName: string
  lastName: string
  email: string
  phone: string
  role: 'CUSTOMER' | 'RESTAURANT_ADMIN' | 'COURIER'
  address?: string
}

type RegistrationData = Omit<User, 'id' | 'role'> & { password: string }
type OtpChannel = 'EMAIL' | 'MOBILE'
type OtpChallenge = {
  challengeId: string
  message: string
  demoCode?: string
}

type AuthContextType = {
  user: User | null
  token: string | null
  login: (identifier: string, password: string) => Promise<User>
  requestOtp: (identifier: string, channel: OtpChannel) => Promise<OtpChallenge>
  verifyOtp: (challengeId: string, code: string) => Promise<User>
  requestPasswordReset: (identifier: string, channel: OtpChannel) => Promise<OtpChallenge>
  resetPassword: (challengeId: string, code: string, newPassword: string) => Promise<void>
  register: (user: RegistrationData) => Promise<void>
  deleteAccount: (password: string) => Promise<void>
  logout: () => void
  isAuthenticated: boolean
  isAdmin: boolean
  isCourier: boolean
  updateUser: (user: Partial<User>) => Promise<User>
}

const AuthContext = createContext<AuthContextType>({} as AuthContextType)

const API_URL = '/api/v1/auth'
const USERS_API = '/api/v1/users'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [token, setToken] = useState<string | null>(null)

  useEffect(() => {
    const savedToken = localStorage.getItem('token')
    const savedUser = localStorage.getItem('user')
    
    if (savedToken && savedUser) {
      setToken(savedToken)
      setUser(JSON.parse(savedUser))
    }
  }, [])

  async function establishSession(newToken: string) {
    localStorage.setItem('token', newToken)
    setToken(newToken)

    const userResponse = await axios.get<User>(`${API_URL}/me`, {
      headers: { Authorization: `Bearer ${newToken}` }
    })

    localStorage.setItem('user', JSON.stringify(userResponse.data))
    setUser(userResponse.data)
    return userResponse.data
  }

  async function login(identifier: string, password: string) {
    const response = await axios.post<{ token: string }>(`${API_URL}/login`, { identifier, password })
    return establishSession(response.data.token)
  }

  async function requestOtp(identifier: string, channel: OtpChannel) {
    const response = await axios.post<OtpChallenge>(`${API_URL}/otp/request`, { identifier, channel })
    return response.data
  }

  async function verifyOtp(challengeId: string, code: string) {
    const response = await axios.post<{ token: string }>(`${API_URL}/otp/verify`, { challengeId, code })
    return establishSession(response.data.token)
  }

  async function requestPasswordReset(identifier: string, channel: OtpChannel) {
    const response = await axios.post<OtpChallenge>(
      `${API_URL}/password/forgot/request`,
      { identifier, channel }
    )
    return response.data
  }

  async function resetPassword(challengeId: string, code: string, newPassword: string) {
    await axios.post(`${API_URL}/password/forgot/reset`, { challengeId, code, newPassword })
  }

  async function register(newUser: RegistrationData) {
    await axios.post(`${API_URL}/register`, newUser)
    await login(newUser.email, newUser.password)
  }

  async function deleteAccount(password: string) {
    if (!user || !token) throw new Error('You must be signed in to delete your account.')
    await axios.delete(`${USERS_API}/${user.id}`, {
      headers: { Authorization: `Bearer ${token}` },
      data: { password }
    })
    localStorage.removeItem(`saved-addresses-${user.id}`)
    localStorage.removeItem(`saved-addresses-migrated-${user.id}`)
    localStorage.removeItem(`food-delivery-cart-user-${user.id}`)
    logout()
  }

  function logout() {
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    setToken(null)
    setUser(null)
  }

  async function updateUser(updatedUser: Partial<User>) {
    if (!user || !token) throw new Error('You must be signed in to update your profile.')
    const response = await axios.put<{ user: User; token: string }>(`${USERS_API}/${user.id}`, { ...user, ...updatedUser }, {
      headers: { Authorization: `Bearer ${token}` }
    })
    const newUser = response.data.user
    setToken(response.data.token)
    localStorage.setItem('token', response.data.token)
    setUser(newUser)
    localStorage.setItem('user', JSON.stringify(newUser))
    return newUser
  }

  const value = {
    user,
    token,
    login,
    requestOtp,
    verifyOtp,
    requestPasswordReset,
    resetPassword,
    register,
    deleteAccount,
    logout,
    isAuthenticated: !!token,
    isAdmin: user?.role === 'RESTAURANT_ADMIN',
    isCourier: user?.role === 'COURIER',
    updateUser
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  return useContext(AuthContext)
}
