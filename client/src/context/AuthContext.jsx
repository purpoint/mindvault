import { useState } from 'react'
import { AuthContext } from './auth-context'

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try { return localStorage.getItem('token') ? JSON.parse(localStorage.getItem('user')) : null }
    catch { return null }
  })
  const [token, setToken] = useState(() => localStorage.getItem('token'))
  const login = (userData, userToken) => {
    setUser(userData); setToken(userToken)
    localStorage.setItem('token', userToken)
    localStorage.setItem('user', JSON.stringify(userData))
  }
  const logout = () => {
    setUser(null); setToken(null)
    localStorage.removeItem('token'); localStorage.removeItem('user')
  }
  return <AuthContext.Provider value={{ user, token, login, logout, loading:false }}>{children}</AuthContext.Provider>
}
