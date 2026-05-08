import { useState, useEffect, useCallback, createContext, useContext } from 'react'
import { authAPI } from '../services/api'

const AuthContext = createContext(null)

// ── DEV BYPASS ────────────────────────────────────────────────────────────────
// Usuário fictício para testes sem backend. Remover antes de ir para produção.
const DEV_MOCK_USER = {
  id: 0,
  email: 'dev@teste.com',
  username: 'DevTester',
  character: 'naruto',
  xp: 420,
  level: 3,
  xp_progress: 20,
  xp_progress_percent: 10,
  xp_for_next_level: 200,
  character_profile: {
    name: 'Naruto Uzumaki',
    description: 'Modo desenvolvedor ativado.',
    style: 'Debug',
    avatar: '🍥',
  },
  last_login_bonus: null,
  date_joined: new Date().toISOString(),
}
// ─────────────────────────────────────────────────────────────────────────────

export function AuthProvider({ children }) {
  const [user, setUser]       = useState(null)
  const [loading, setLoading] = useState(true)

  const fetchMe = useCallback(async () => {
    // DEV BYPASS: se tiver flag de mock no localStorage, usa usuário fictício
    if (localStorage.getItem('dev_mock_login') === 'true') {
      setUser(DEV_MOCK_USER)
      setLoading(false)
      return
    }

    const token = localStorage.getItem('access_token')
    if (!token) { setLoading(false); return }
    try {
      const { data } = await authAPI.me()
      setUser(data)
    } catch {
      localStorage.clear()
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { fetchMe() }, [fetchMe])

  const login = async (credentials) => {
    const { data } = await authAPI.login(credentials)
    localStorage.setItem('access_token',  data.access)
    localStorage.setItem('refresh_token', data.refresh)
    await fetchMe()
    return data
  }

  const logout = () => {
    localStorage.clear()
    setUser(null)
  }

  // DEV BYPASS: entra sem backend
  const devLogin = () => {
    localStorage.setItem('dev_mock_login', 'true')
    setUser(DEV_MOCK_USER)
  }

  const refreshUser = () => fetchMe()

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, devLogin, refreshUser }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}
