import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import toast from 'react-hot-toast'

const CHARACTERS = [
  { id: 'naruto',   avatar: '🍥', name: 'Naruto' },
  { id: 'mikasa',   avatar: '⚔️', name: 'Mikasa' },
  { id: 'goku',     avatar: '🐉', name: 'Goku' },
  { id: 'rem',      avatar: '🌸', name: 'Rem' },
  { id: 'levi',     avatar: '🗡️', name: 'Levi' },
]

export default function Login() {
  const { login, devLogin } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ email: '', password: '' })
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      await login(form)
      toast.success('Bem-vindo de volta, guerreiro! ⚔️')
      navigate('/dashboard')
    } catch (err) {
      const msg = err?.response?.data?.detail || 'Credenciais inválidas'
      toast.error(msg)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex">
      {/* Left panel — decorative */}
      <div className="hidden lg:flex flex-col flex-1 items-center justify-center relative overflow-hidden bg-dark-900">
        {/* Animated background orbs */}
        <div className="absolute top-20 left-20 w-72 h-72 bg-primary-600/20 rounded-full blur-[100px] animate-pulse" />
        <div className="absolute bottom-20 right-10 w-56 h-56 bg-xp-500/15 rounded-full blur-[80px] animate-float" />

        {/* Characters showcase */}
        <div className="relative z-10 text-center px-12">
          <div className="flex justify-center gap-4 mb-8 animate-slide-up">
            {CHARACTERS.map((c, i) => (
              <div
                key={c.id}
                className="character-avatar w-14 h-14 text-2xl"
                style={{ animationDelay: `${i * 0.1}s`, animation: `float ${3 + i * 0.3}s ease-in-out infinite` }}
              >
                {c.avatar}
              </div>
            ))}
          </div>
          <h2 className="font-display text-4xl font-bold text-white mb-3">
            Sua jornada financeira<br />
            <span className="bg-gradient-to-r from-primary-400 to-xp-400 bg-clip-text text-transparent">
              épica começa aqui
            </span>
          </h2>
          <p className="text-white/50 text-lg">
            Gerencie suas finanças como um herói anime. Ganhe XP, evolua de nível e conquiste suas metas.
          </p>

          {/* Stats */}
          <div className="flex justify-center gap-8 mt-10">
            {[
              { label: 'Heróis ativos', value: '1.2k+' },
              { label: 'XP distribuído', value: '48k+' },
              { label: 'Metas concluídas', value: '320+' },
            ].map(stat => (
              <div key={stat.label} className="text-center">
                <p className="font-display text-2xl font-bold text-primary-400">{stat.value}</p>
                <p className="text-xs text-white/40 mt-1">{stat.label}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Right panel — login form */}
      <div className="flex-1 lg:max-w-md flex flex-col justify-center px-8 py-12 bg-dark-800">
        {/* Logo */}
        <div className="flex items-center gap-3 mb-10">
          <div className="w-10 h-10 rounded-xl bg-gradient-primary flex items-center justify-center text-xl shadow-glow-purple">
            ⚡
          </div>
          <div>
            <h1 className="font-display font-bold text-xl text-white">AnimeFinance</h1>
            <p className="text-xs text-white/40">RPG Financeiro</p>
          </div>
        </div>

        <div className="animate-slide-up">
          <h2 className="font-display text-3xl font-bold text-white mb-1">Entrar</h2>
          <p className="text-white/50 mb-8">Continue sua aventura financeira</p>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="input-label">E-mail</label>
              <input
                type="email"
                className="input"
                placeholder="heroi@example.com"
                value={form.email}
                onChange={e => setForm({ ...form, email: e.target.value })}
                required
                autoFocus
              />
            </div>

            <div>
              <label className="input-label">Senha</label>
              <input
                type="password"
                className="input"
                placeholder="••••••••"
                value={form.password}
                onChange={e => setForm({ ...form, password: e.target.value })}
                required
              />
            </div>

            <button
              type="submit"
              className="btn-primary w-full mt-2"
              disabled={loading}
            >
              {loading ? (
                <>
                  <span className="spinner w-4 h-4" />
                  Entrando...
                </>
              ) : (
                <>
                  ⚔️ Entrar na batalha
                </>
              )}
            </button>
          </form>

          <p className="text-center text-white/40 mt-6 text-sm">
            Ainda não tem conta?{' '}
            <Link to="/register" className="text-primary-400 hover:text-primary-300 font-semibold transition-colors">
              Criar personagem
            </Link>
          </p>

          {/* ── DEV BYPASS ── remover antes de produção ── */}
          <div className="mt-6 pt-6 border-t border-white/5">
            <button
              type="button"
              onClick={() => { devLogin(); navigate('/dashboard') }}
              className="w-full py-2.5 px-4 rounded-xl border border-dashed border-yellow-500/40 text-yellow-400/70 text-sm hover:bg-yellow-500/5 hover:border-yellow-500/60 hover:text-yellow-400 transition-all duration-200"
            >
              🛠️ Entrar sem login (modo dev)
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
