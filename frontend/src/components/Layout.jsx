import { Outlet, NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { useState } from 'react'
import CharacterSprite from './CharacterSprite'

const NAV_ITEMS = [
  { to: '/dashboard',    icon: '⚔️',  label: 'Dashboard' },
  { to: '/transactions', icon: '💰',  label: 'Transações' },
  { to: '/goals',        icon: '🎯',  label: 'Metas' },
]

export default function Layout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [sidebarOpen, setSidebarOpen] = useState(false)

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  const profile = user?.character_profile || {}
  const xpPercent = user?.xp_progress_percent ?? 0
  const xpProgress = user?.xp_progress ?? { current: 0, required: 200 }

  return (
    <div className="flex min-h-screen">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-20 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`
          fixed lg:static inset-y-0 left-0 z-30
          w-72 flex flex-col
          bg-dark-700/80 backdrop-blur-xl
          border-r border-white/5
          transition-transform duration-300
          ${sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
        `}
      >
        {/* Logo */}
        <div className="p-6 border-b border-white/5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-primary flex items-center justify-center text-xl shadow-glow-purple">
              ⚡
            </div>
            <div>
              <h1 className="font-display font-bold text-lg text-white">AnimeFinance</h1>
              <p className="text-xs text-white/40">RPG Financeiro</p>
            </div>
          </div>
        </div>

        {/* Character card */}
        {user && (
          <div className="p-4 mx-4 mt-4 rounded-2xl bg-gradient-card border border-white/5">
            {/* Personagem em destaque */}
            <div className="flex justify-center mb-3">
              <CharacterSprite
                character={user.character}
                size="lg"
                animation="idle"
              />
            </div>
            <div className="flex items-center gap-3">
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-white truncate text-center">{user.username || user.email?.split('@')[0]}</p>
                <p className="text-xs text-white/50 truncate text-center">{profile.name || user.character}</p>
                <div className="flex items-center gap-2 mt-1 justify-center">
                  <span className="badge-level text-[10px]">Lv.{user.level}</span>
                  <span className="badge-xp text-[10px]">{user.xp} XP</span>
                </div>
              </div>
            </div>
            {/* XP Bar */}
            <div className="mt-3">
              <div className="flex justify-between text-[10px] text-white/40 mb-1">
                <span>XP</span>
                <span>{xpProgress.current}/{xpProgress.required}</span>
              </div>
              <div className="xp-bar-track h-2">
                <div
                  className="xp-bar-fill"
                  style={{ width: `${xpPercent}%` }}
                />
              </div>
            </div>
          </div>
        )}

        {/* Navigation */}
        <nav className="flex-1 px-4 pt-4 space-y-1">
          {NAV_ITEMS.map(({ to, icon, label }) => (
            <NavLink
              key={to}
              to={to}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 px-4 py-3 rounded-xl font-medium transition-all duration-200 ${
                  isActive
                    ? 'bg-primary-600/20 text-primary-300 border border-primary-500/20 shadow-glow-purple'
                    : 'text-white/60 hover:text-white hover:bg-white/5'
                }`
              }
            >
              <span className="text-xl">{icon}</span>
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        {/* Logout */}
        <div className="p-4 border-t border-white/5">
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-white/50 hover:text-white hover:bg-white/5 transition-all duration-200 font-medium"
          >
            <span className="text-xl">🚪</span>
            <span>Sair</span>
          </button>
        </div>
      </aside>

      {/* Main content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Mobile header */}
        <header className="lg:hidden flex items-center gap-4 px-4 py-3 border-b border-white/5 bg-dark-700/80 backdrop-blur-xl">
          <button
            onClick={() => setSidebarOpen(true)}
            className="p-2 rounded-lg bg-white/5 hover:bg-white/10 transition-colors"
          >
            <span className="text-xl">☰</span>
          </button>
          <h1 className="font-display font-bold text-lg">AnimeFinance</h1>
        </header>

        {/* Page content */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 animate-fade-in">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
