import { useState, useEffect, useCallback } from 'react'
import { goalsAPI, aiAPI } from '../services/api'
import { useAuth } from '../hooks/useAuth'
import toast from 'react-hot-toast'

const CATEGORIES = [
  { id: 'alimentacao',  label: '🍔 Alimentação' },
  { id: 'moradia',      label: '🏠 Moradia' },
  { id: 'transporte',   label: '🚌 Transporte' },
  { id: 'saude',        label: '💊 Saúde' },
  { id: 'lazer',        label: '🎮 Lazer' },
  { id: 'educacao',     label: '📚 Educação' },
  { id: 'investimento', label: '📈 Investimento' },
  { id: 'outros',       label: '📦 Outros' },
]

function formatCurrency(val) {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val ?? 0)
}

function GoalModal({ onClose, onSaved }) {
  const [form, setForm] = useState({
    name: '',
    target_amount: '',
    category: 'outros',
    deadline: '',
  })
  const [saving, setSaving] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (+form.target_amount <= 0) {
      toast.error('Informe um valor alvo válido')
      return
    }
    setSaving(true)
    try {
      const res = await goalsAPI.create({
        ...form,
        target_amount: +form.target_amount,
        deadline: form.deadline || null,
      })
      toast.success('Meta criada! 🎯')
      onSaved(res.data)
      onClose()
    } catch (err) {
      const data = err?.response?.data
      const msg = typeof data === 'object' ? Object.values(data).flat().join(', ') : 'Erro ao criar meta'
      toast.error(msg)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-fade-in">
      <div className="card w-full max-w-md p-6 animate-slide-up">
        <div className="flex items-center justify-between mb-6">
          <h2 className="font-display text-xl font-bold text-white">Nova meta</h2>
          <button onClick={onClose} className="btn-icon">✕</button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="input-label">Nome da meta</label>
            <input
              className="input"
              placeholder="Ex: Fundo de emergência, viagem..."
              value={form.name}
              onChange={e => setForm({ ...form, name: e.target.value })}
              required
              autoFocus
            />
          </div>

          <div>
            <label className="input-label">Valor alvo (R$)</label>
            <input
              type="number"
              step="0.01"
              min="0.01"
              className="input"
              placeholder="0,00"
              value={form.target_amount}
              onChange={e => setForm({ ...form, target_amount: e.target.value })}
              required
            />
          </div>

          <div>
            <label className="input-label">Categoria</label>
            <select
              className="input bg-dark-600"
              value={form.category}
              onChange={e => setForm({ ...form, category: e.target.value })}
            >
              {CATEGORIES.map(c => (
                <option key={c.id} value={c.id}>{c.label}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="input-label">Prazo (opcional)</label>
            <input
              type="date"
              className="input"
              value={form.deadline}
              onChange={e => setForm({ ...form, deadline: e.target.value })}
            />
          </div>

          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="btn-secondary flex-1">
              Cancelar
            </button>
            <button type="submit" className="btn-primary flex-1" disabled={saving}>
              {saving ? <><span className="spinner w-4 h-4" /> Criando...</> : '🎯 Criar meta'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

function GoalCard({ goal, onDelete, onComplete }) {
  const pct = goal.target_amount > 0
    ? Math.min((goal.current_amount / goal.target_amount) * 100, 100)
    : 0
  const isOverdue = goal.deadline && !goal.completed && new Date(goal.deadline) < new Date()

  return (
    <div className={`card p-5 space-y-4 transition-all duration-300 ${goal.completed ? 'border-income/20 bg-income/5' : ''}`}>
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="font-display font-semibold text-white truncate">{goal.name}</h3>
            {goal.completed && <span className="badge-income text-[10px]">✅ Concluída</span>}
            {isOverdue && <span className="badge-expense text-[10px]">⚠️ Vencida</span>}
          </div>
          <p className="text-xs text-white/40 mt-0.5">
            {CATEGORIES.find(c => c.id === goal.category)?.label || goal.category}
            {goal.deadline && ` · Prazo: ${new Date(goal.deadline).toLocaleDateString('pt-BR')}`}
          </p>
        </div>
        <div className="flex gap-1 flex-shrink-0">
          {!goal.completed && (
            <button
              onClick={() => onComplete(goal.id)}
              className="btn-icon text-sm"
              title="Concluir meta (+100 XP)"
            >
              ✅
            </button>
          )}
          <button
            onClick={() => onDelete(goal.id)}
            className="btn-icon text-sm"
            title="Remover"
          >
            🗑️
          </button>
        </div>
      </div>

      {/* Progress */}
      <div>
        <div className="flex justify-between text-sm mb-2">
          <span className="text-white/70 font-medium">{formatCurrency(goal.current_amount)}</span>
          <span className="text-white/40">{formatCurrency(goal.target_amount)}</span>
        </div>
        <div className="h-3 rounded-full bg-dark-600 overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-700 ${
              goal.completed ? 'bg-gradient-income' : pct >= 80 ? 'bg-gradient-xp' : 'bg-gradient-primary'
            }`}
            style={{ width: `${pct}%` }}
          />
        </div>
        <div className="flex justify-between text-xs text-white/30 mt-1">
          <span>{pct.toFixed(1)}% alcançado</span>
          <span>Faltam {formatCurrency(Math.max(0, goal.target_amount - goal.current_amount))}</span>
        </div>
      </div>

      {goal.completed_at && (
        <p className="text-xs text-income/70">
          🏆 Concluída em {new Date(goal.completed_at).toLocaleDateString('pt-BR')}
        </p>
      )}
    </div>
  )
}

export default function Goals() {
  const { user, refreshUser } = useAuth()
  const [goals, setGoals]         = useState([])
  const [loading, setLoading]     = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [filter, setFilter]       = useState('all') // all | active | completed

  const profile = user?.character_profile || {}

  const fetchGoals = useCallback(async () => {
    setLoading(true)
    try {
      const res = await goalsAPI.list()
      setGoals(res.data.results ?? res.data)
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { fetchGoals() }, [fetchGoals])

  const handleDelete = async (id) => {
    if (!confirm('Remover esta meta?')) return
    try {
      await goalsAPI.remove(id)
      setGoals(prev => prev.filter(g => g.id !== id))
      toast.success('Meta removida')
    } catch {
      toast.error('Erro ao remover meta')
    }
  }

  const handleComplete = async (id) => {
    try {
      const res = await goalsAPI.complete(id)
      const { xp_gained, level_up, speech, character_name } = res.data

      // Update goal in list
      setGoals(prev => prev.map(g =>
        g.id === id ? { ...g, completed: true, completed_at: new Date().toISOString() } : g
      ))

      await refreshUser()

      if (level_up) {
        toast.success(`🎉 LEVEL UP! Nível ${user?.level + 1} alcançado! +${xp_gained} XP!`)
      } else {
        toast.success(`🏆 Meta concluída! +${xp_gained} XP!`)
      }

      if (speech) {
        toast(`${profile.avatar || '🧙'} "${speech}"`, {
          duration: 6000,
          style: {
            background: 'rgba(139,92,246,0.15)',
            border: '1px solid rgba(139,92,246,0.3)',
          },
        })
      }
    } catch (err) {
      const msg = err?.response?.data?.detail || 'Erro ao concluir meta'
      toast.error(msg)
    }
  }

  const handleSaved = (newGoal) => {
    setGoals(prev => [newGoal, ...prev])
  }

  const filtered = goals.filter(g => {
    if (filter === 'active') return !g.completed
    if (filter === 'completed') return g.completed
    return true
  })

  const activeCount    = goals.filter(g => !g.completed).length
  const completedCount = goals.filter(g => g.completed).length
  const totalTarget    = goals.reduce((s, g) => s + g.target_amount, 0)
  const totalReached   = goals.reduce((s, g) => s + g.current_amount, 0)
  const overallPct     = totalTarget > 0 ? (totalReached / totalTarget) * 100 : 0

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="page-header mb-0">
          <h1 className="page-title">🎯 Metas</h1>
          <p className="page-subtitle">Defina objetivos e conquiste +100 XP ao completar cada um</p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="btn-primary self-start sm:self-auto"
        >
          + Nova meta
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="stat-card">
          <p className="stat-label">Metas ativas</p>
          <p className="stat-value text-primary-400">{activeCount}</p>
        </div>
        <div className="stat-card">
          <p className="stat-label">Concluídas</p>
          <p className="stat-value text-income">{completedCount}</p>
        </div>
        <div className="stat-card">
          <p className="stat-label">Progresso geral</p>
          <p className="stat-value text-xp-400">{overallPct.toFixed(1)}%</p>
          <div className="xp-bar-track h-2 mt-1">
            <div className="xp-bar-fill" style={{ width: `${Math.min(overallPct, 100)}%` }} />
          </div>
        </div>
      </div>

      {/* Filter tabs */}
      <div className="flex gap-2 p-1 bg-dark-600 rounded-xl w-fit">
        {[
          { id: 'all',       label: 'Todas' },
          { id: 'active',    label: 'Ativas' },
          { id: 'completed', label: 'Concluídas' },
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setFilter(tab.id)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${
              filter === tab.id
                ? 'bg-primary-600 text-white shadow-sm'
                : 'text-white/40 hover:text-white/70'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Goals grid */}
      {loading ? (
        <div className="py-12 text-center">
          <div className="spinner w-8 h-8 mx-auto mb-3" />
          <p className="text-white/40 text-sm">Carregando metas...</p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="card py-16 text-center">
          <p className="text-5xl mb-4">🎯</p>
          <p className="text-white/50 font-medium">
            {filter === 'completed' ? 'Nenhuma meta concluída ainda' : 'Nenhuma meta criada'}
          </p>
          <p className="text-white/30 text-sm mt-1">
            {filter !== 'completed' && 'Crie sua primeira meta financeira!'}
          </p>
          {filter !== 'completed' && (
            <button onClick={() => setShowModal(true)} className="btn-primary mt-4">
              + Criar primeira meta
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map(goal => (
            <GoalCard
              key={goal.id}
              goal={goal}
              onDelete={handleDelete}
              onComplete={handleComplete}
            />
          ))}
        </div>
      )}

      {/* Modal */}
      {showModal && (
        <GoalModal
          onClose={() => setShowModal(false)}
          onSaved={handleSaved}
        />
      )}
    </div>
  )
}
