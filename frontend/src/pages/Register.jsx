import { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { authAPI } from '../services/api'
import { useAuth } from '../hooks/useAuth'
import toast from 'react-hot-toast'
import CharacterSprite from '../components/CharacterSprite'

const CHARACTER_DETAILS = {
  naruto: { desc: 'Nunca desiste. Transforma obstáculos em combustível para crescer.', style: 'Agitado e motivado' },
  goku:   { desc: 'Sempre buscando o próximo nível. Cada meta é um novo desafio.', style: 'Entusiasmado e simples' },
  levi:   { desc: 'Eficiência acima de tudo. Zero tolerância para desperdício.', style: 'Seco e assertivo' },
  luffy:  { desc: 'Despreocupado e alegre. Vai ser o Rei dos Piratas das finanças.', style: 'Descontraído e animado' },
  light:  { desc: 'Gênio estrategista. Cada centavo tem um plano calculado.', style: 'Intelectual e calculista' },
}

export default function Register() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const [step, setStep] = useState(1) // 1 = dados, 2 = personagem
  const [form, setForm] = useState({ email: '', password: '', password2: '', username: '', character: '' })
  const [loading, setLoading] = useState(false)
  const [characters, setCharacters] = useState([])

  useEffect(() => {
    authAPI.characters()
      .then(res => setCharacters(res.data))
      .catch(() => {})
  }, [])

  const handleNext = (e) => {
    e.preventDefault()
    if (form.password !== form.password2) {
      toast.error('As senhas não conferem!')
      return
    }
    if (form.password.length < 8) {
      toast.error('A senha precisa ter pelo menos 8 caracteres')
      return
    }
    setStep(2)
  }

  const handleSubmit = async () => {
    if (!form.character) {
      toast.error('Escolha seu personagem!')
      return
    }
    setLoading(true)
    try {
      await authAPI.register({
        email: form.email,
        password: form.password,
        password_confirm: form.password2,
        username: form.username,
        character: form.character,
      })
      await login({ email: form.email, password: form.password })
      toast.success(`${CHARACTER_DETAILS[form.character]?.avatar} Personagem criado! Sua jornada começa agora!`)
      navigate('/dashboard')
    } catch (err) {
      const data = err?.response?.data
      const msg = typeof data === 'object'
        ? Object.values(data).flat().join(', ')
        : 'Erro ao criar personagem'
      toast.error(msg)
      setStep(1)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-dark-800">
      {/* Background orbs */}
      <div className="fixed top-0 right-0 w-96 h-96 bg-primary-700/10 rounded-full blur-[120px] pointer-events-none" />
      <div className="fixed bottom-0 left-0 w-72 h-72 bg-xp-500/10 rounded-full blur-[100px] pointer-events-none" />

      <div className="w-full max-w-lg animate-slide-up relative z-10">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="w-14 h-14 rounded-2xl bg-gradient-primary flex items-center justify-center text-3xl shadow-glow-purple mx-auto mb-4">
            ⚡
          </div>
          <h1 className="font-display text-3xl font-bold text-white">Criar Personagem</h1>
          <p className="text-white/50 mt-1">Passo {step} de 2</p>
        </div>

        {/* Progress bar */}
        <div className="h-1.5 rounded-full bg-dark-600 mb-8 overflow-hidden">
          <div
            className="h-full bg-gradient-primary rounded-full transition-all duration-500"
            style={{ width: step === 1 ? '50%' : '100%' }}
          />
        </div>

        <div className="card p-8">
          {step === 1 ? (
            <form onSubmit={handleNext} className="space-y-5">
              <h2 className="font-display text-xl font-bold text-white mb-4">Suas informações</h2>

              <div>
                <label className="input-label">Nome de guerra</label>
                <input
                  className="input"
                  placeholder="Como você quer ser chamado?"
                  value={form.username}
                  onChange={e => setForm({ ...form, username: e.target.value })}
                  required
                />
              </div>

              <div>
                <label className="input-label">E-mail</label>
                <input
                  type="email"
                  className="input"
                  placeholder="heroi@example.com"
                  value={form.email}
                  onChange={e => setForm({ ...form, email: e.target.value })}
                  required
                />
              </div>

              <div>
                <label className="input-label">Senha</label>
                <input
                  type="password"
                  className="input"
                  placeholder="Mínimo 8 caracteres"
                  value={form.password}
                  onChange={e => setForm({ ...form, password: e.target.value })}
                  required
                />
              </div>

              <div>
                <label className="input-label">Confirmar senha</label>
                <input
                  type="password"
                  className="input"
                  placeholder="Repita a senha"
                  value={form.password2}
                  onChange={e => setForm({ ...form, password2: e.target.value })}
                  required
                />
              </div>

              <button type="submit" className="btn-primary w-full">
                Próximo → Escolher personagem
              </button>
            </form>
          ) : (
            <div>
              <h2 className="font-display text-xl font-bold text-white mb-2">Escolha seu personagem</h2>
              <p className="text-white/40 text-sm mb-6">Seu guia nessa jornada financeira épica</p>

              {/* Preview do personagem selecionado */}
              {form.character && (
                <div className="flex flex-col items-center mb-6 animate-character-enter">
                  <CharacterSprite
                    character={form.character}
                    size="xl"
                    animation="idle"
                    className="animate-character-glow rounded-2xl"
                  />
                  <p className="text-white/50 text-xs mt-2 text-center max-w-xs">
                    {CHARACTER_DETAILS[form.character]?.desc}
                  </p>
                </div>
              )}

              {/* Grid de seleção */}
              <div className="grid grid-cols-5 gap-2 mb-6">
                {Object.entries(CHARACTER_DETAILS).map(([id]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setForm({ ...form, character: id })}
                    className={`
                      flex flex-col items-center gap-1 p-2 rounded-xl border transition-all duration-200
                      ${form.character === id
                        ? 'border-primary-500/60 bg-primary-600/15 shadow-glow-purple scale-105'
                        : 'border-white/5 bg-white/[0.02] hover:bg-white/5 hover:border-white/15'
                      }
                    `}
                  >
                    <CharacterSprite
                      character={id}
                      size="sm"
                      animation="none"
                    />
                    <span className="text-[10px] text-white/60 capitalize font-medium">{id}</span>
                    {form.character === id && (
                      <span className="text-[9px] text-primary-400">✓</span>
                    )}
                  </button>
                ))}
              </div>

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="btn-secondary flex-1"
                >
                  ← Voltar
                </button>
                <button
                  type="button"
                  onClick={handleSubmit}
                  className="btn-primary flex-1"
                  disabled={!form.character || loading}
                >
                  {loading ? <><span className="spinner w-4 h-4" /> Criando...</> : '🚀 Começar aventura'}
                </button>
              </div>
            </div>
          )}
        </div>

        <p className="text-center text-white/40 mt-6 text-sm">
          Já tem conta?{' '}
          <Link to="/login" className="text-primary-400 hover:text-primary-300 font-semibold transition-colors">
            Entrar
          </Link>
        </p>
      </div>
    </div>
  )
}
