import { useEffect, useState, useCallback } from 'react'
import { useAuth } from '../hooks/useAuth'
import { transactionsAPI, goalsAPI, aiAPI, authAPI } from '../services/api'
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend,
} from 'recharts'
import toast from 'react-hot-toast'

const CATEGORY_COLORS = {
  alimentacao:  '#f59e0b',
  moradia:      '#8b5cf6',
  transporte:   '#3b82f6',
  saude:        '#10b981',
  lazer:        '#ec4899',
  educacao:     '#06b6d4',
  investimento: '#6366f1',
  outros:       '#6b7280',
}

const CATEGORY_LABELS = {
  alimentacao:  '🍔 Alimentação',
  moradia:      '🏠 Moradia',
  transporte:   '🚌 Transporte',
  saude:        '💊 Saúde',
  lazer:        '🎮 Lazer',
  educacao:     '📚 Educação',
  investimento: '📈 Investimento',
  outros:       '📦 Outros',
}

const MONTHS = ['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez']

function formatCurrency(val) {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val ?? 0)
}

function CharacterSpeech({ speech, loading: speechLoading, character }) {
  if (speechLoading) {
    return (
      <div className="card p-5 flex items-center gap-4 animate-pulse">
        <div className="w-14 h-14 rounded-2xl bg-white/5 flex-shrink-0" />
        <div className="flex-1 space-y-2">
          <div className="h-3 bg-white/5 rounded w-3/4" />
          <div className="h-3 bg-white/5 rounded w-1/2" />
        </div>
      </div>
    )
  }
  if (!speech) return null
  return (
    <div className="card p-5 border-primary-500/20 bg-primary-600/5 animate-slide-up">
      <div className="flex items-start gap-4">
        <div className="character-avatar w-14 h-14 text-2xl flex-shrink-0 animate-float">
          {speech.avatar || '🧙'}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-2">
            <span className="font-semibold text-primary-300 capitalize">{character}</span>
            {speech.source === 'claude' && (
              <span className="badge bg-xp-500/20 text-xp-400 border border-xp-500/30 text-[10px]">🤖 IA</span>
            )}
          </div>
          <p className="text-white/80 text-sm leading-relaxed italic">"{speech.speech}"</p>
        </div>
      </div>
    </div>
  )
}

export default function Dashboard() {
  const { user, refreshUser } = useAuth()
  const [summary, setSummary]         = useState(null)
  const [recentTx, setRecentTx]       = useState([])
  const [goals, setGoals]             = useState([])
  const [speech, setSpeech]           = useState(null)
  const [speechLoading, setSpeechLoading] = useState(false)
  const [loadingBonus, setLoadingBonus]   = useState(false)
  const [chartData, setChartData]     = useState([])
  const [loadingData, setLoadingData] = useState(true)

  const now = new Date()
  const currentMonth = now.getMonth() + 1
  const currentYear  = now.getFullYear()

  const profile = user?.character_profile || {}

  const fetchDashboard = useCallback(async () => {
    setLoadingData(true)
    try {
      const [sumRes, txRes, goalsRes] = await Promise.all([
        transactionsAPI.summary({ month: currentMonth, year: currentYear }),
        transactionsAPI.list({ month: currentMonth, year: currentYear }),
        goalsAPI.list(),
      ])
      setSummary(sumRes.data)
      setRecentTx((txRes.data.results ?? txRes.data).slice(0, 5))
      setGoals(goalsRes.data.results ?? goalsRes.data)

      // Build last 6 months chart data
      const months = []
      for (let i = 5; i >= 0; i--) {
        const d = new Date(currentYear, currentMonth - 1 - i)
        months.push({ month: d.getMonth() + 1, year: d.getFullYear(), label: MONTHS[d.getMonth()] })
      }
      const chartPoints = await Promise.all(
        months.map(async (m) => {
          try {
            const r = await transactionsAPI.summary({ month: m.month, year: m.year })
            return { name: m.label, receitas: r.data.total_income, despesas: r.data.total_expense }
          } catch {
            return { name: m.label, receitas: 0, despesas: 0 }
          }
        })
      )
      setChartData(chartPoints)
    } catch (e) {
      console.error(e)
    } finally {
      setLoadingData(false)
    }
  }, [currentMonth, currentYear])

  const fetchSpeech = useCallback(async () => {
    if (!user) return
    setSpeechLoading(true)
    try {
      const bal = summary?.balance ?? 0
      const situation = bal > 0 ? 'positive' : bal < 0 ? 'negative' : 'neutral'
      const res = await aiAPI.fala({
        situation,
        balance: bal,
        income: summary?.total_income ?? 0,
        expense: summary?.total_expense ?? 0,
        level: user.level,
        xp: user.xp,
      })
      setSpeech({ ...res.data, avatar: profile.avatar })
    } catch {
      /* silently ignore */
    } finally {
      setSpeechLoading(false)
    }
  }, [user, summary, profile.avatar])

  useEffect(() => { fetchDashboard() }, [fetchDashboard])

  useEffect(() => {
    if (!loadingData && summary !== null) fetchSpeech()
  }, [loadingData]) // eslint-disable-line react-hooks/exhaustive-deps

  const handleLoginBonus = async () => {
    setLoadingBonus(true)
    try {
      const res = await authAPI.loginBonus()
      await refreshUser()
      toast.success(`+${res.data.xp_gained} XP de bônus diário! ${profile.avatar || '⚡'}`)
    } catch (err) {
      const msg = err?.response?.data?.detail || 'Bônus já coletado hoje!'
      toast(msg, { icon: '⏳' })
    } finally {
      setLoadingBonus(false)
    }
  }

  // Pie chart data from categories
  const pieData = summary?.by_category
    ? Object.entries(summary.by_category).map(([cat, val]) => ({
        name: CATEGORY_LABELS[cat] || cat,
        value: Math.abs(val),
        color: CATEGORY_COLORS[cat] || '#6b7280',
      })).filter(d => d.value > 0)
    : []

  const xpPercent = user?.xp_progress_percent ?? 0
  const xpProgress = user?.xp_progress ?? { current: 0, required: 200 }

  if (loadingData) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="text-center space-y-4">
          <div className="spinner w-12 h-12 mx-auto" />
          <p className="text-white/40">Carregando sua aventura...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="page-title">
            Olá, {user?.name || user?.email?.split('@')[0]}! {profile.avatar}
          </h1>
          <p className="page-subtitle">
            {MONTHS[currentMonth - 1]} {currentYear} · Lv.{user?.level} {profile.name}
          </p>
        </div>
        <button
          onClick={handleLoginBonus}
          disabled={loadingBonus}
          className="btn-secondary gap-2 self-start sm:self-auto"
        >
          {loadingBonus ? <span className="spinner w-4 h-4" /> : '🎁'}
          Bônus diário
        </button>
      </div>

      {/* XP Bar — full width */}
      <div className="card p-4">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <span className="badge-level">Nível {user?.level}</span>
            <span className="text-white/50 text-sm">{xpProgress.current}/{xpProgress.required} XP</span>
          </div>
          <span className="text-white/40 text-xs">{xpPercent.toFixed(0)}%</span>
        </div>
        <div className="xp-bar-track">
          <div className="xp-bar-fill" style={{ width: `${xpPercent}%` }} />
        </div>
      </div>

      {/* Character speech */}
      <CharacterSpeech
        speech={speech}
        loading={speechLoading}
        character={user?.character}
      />

      {/* Stats grid */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="stat-card">
          <p className="stat-label">Receitas</p>
          <p className="stat-value text-income">{formatCurrency(summary?.total_income)}</p>
          <p className="text-xs text-white/40">este mês</p>
        </div>
        <div className="stat-card">
          <p className="stat-label">Despesas</p>
          <p className="stat-value text-expense">{formatCurrency(summary?.total_expense)}</p>
          <p className="text-xs text-white/40">este mês</p>
        </div>
        <div className="stat-card">
          <p className="stat-label">Saldo</p>
          <p className={`stat-value ${(summary?.balance ?? 0) >= 0 ? 'text-income' : 'text-expense'}`}>
            {formatCurrency(summary?.balance)}
          </p>
          <p className="text-xs text-white/40">este mês</p>
        </div>
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Area chart */}
        <div className="card p-6">
          <h3 className="font-display font-semibold text-white mb-4">Evolução — últimos 6 meses</h3>
          <ResponsiveContainer width="100%" height={220}>
            <AreaChart data={chartData} margin={{ top: 5, right: 5, bottom: 0, left: -20 }}>
              <defs>
                <linearGradient id="colorIncome" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%"  stopColor="#10b981" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="colorExpense" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%"  stopColor="#ef4444" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#ef4444" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
              <XAxis dataKey="name" tick={{ fill: 'rgba(255,255,255,0.4)', fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: 'rgba(255,255,255,0.4)', fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={v => `R$${v}`} />
              <Tooltip
                contentStyle={{ background: 'rgba(10,10,18,0.95)', border: '1px solid rgba(139,92,246,0.2)', borderRadius: 12 }}
                labelStyle={{ color: 'rgba(255,255,255,0.7)' }}
                formatter={(val, name) => [formatCurrency(val), name === 'receitas' ? '💚 Receitas' : '❤️ Despesas']}
              />
              <Area type="monotone" dataKey="receitas" stroke="#10b981" strokeWidth={2} fill="url(#colorIncome)" />
              <Area type="monotone" dataKey="despesas" stroke="#ef4444" strokeWidth={2} fill="url(#colorExpense)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Pie chart */}
        <div className="card p-6">
          <h3 className="font-display font-semibold text-white mb-4">Despesas por categoria</h3>
          {pieData.length > 0 ? (
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie
                  data={pieData}
                  cx="40%"
                  cy="50%"
                  innerRadius={55}
                  outerRadius={80}
                  paddingAngle={3}
                  dataKey="value"
                >
                  {pieData.map((entry, i) => (
                    <Cell key={i} fill={entry.color} />
                  ))}
                </Pie>
                <Legend
                  layout="vertical"
                  align="right"
                  verticalAlign="middle"
                  iconType="circle"
                  formatter={(val) => <span style={{ color: 'rgba(255,255,255,0.6)', fontSize: 11 }}>{val}</span>}
                />
                <Tooltip
                  contentStyle={{ background: 'rgba(10,10,18,0.95)', border: '1px solid rgba(139,92,246,0.2)', borderRadius: 12 }}
                  formatter={(val) => [formatCurrency(val)]}
                />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[220px] flex items-center justify-center">
              <p className="text-white/30 text-sm">Sem despesas este mês</p>
            </div>
          )}
        </div>
      </div>

      {/* Bottom row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent transactions */}
        <div className="card p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-display font-semibold text-white">Transações recentes</h3>
            <a href="/transactions" className="text-primary-400 hover:text-primary-300 text-sm transition-colors">Ver todas →</a>
          </div>
          {recentTx.length === 0 ? (
            <p className="text-white/30 text-sm text-center py-6">Nenhuma transação este mês</p>
          ) : (
            <div className="space-y-2">
              {recentTx.map(tx => (
                <div key={tx.id} className="flex items-center justify-between py-2 border-b border-white/5 last:border-0">
                  <div className="flex items-center gap-3">
                    <span className="text-lg">{CATEGORY_LABELS[tx.category]?.split(' ')[0] || '💰'}</span>
                    <div>
                      <p className="text-sm text-white font-medium">{tx.description || CATEGORY_LABELS[tx.category]}</p>
                      <p className="text-xs text-white/40">{new Date(tx.date).toLocaleDateString('pt-BR')}</p>
                    </div>
                  </div>
                  <span className={`font-semibold text-sm ${tx.type === 'receita' ? 'text-income' : 'text-expense'}`}>
                    {tx.type === 'receita' ? '+' : '-'}{formatCurrency(tx.amount)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Goals */}
        <div className="card p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-display font-semibold text-white">Metas</h3>
            <a href="/goals" className="text-primary-400 hover:text-primary-300 text-sm transition-colors">Ver todas →</a>
          </div>
          {goals.length === 0 ? (
            <p className="text-white/30 text-sm text-center py-6">Nenhuma meta criada</p>
          ) : (
            <div className="space-y-4">
              {goals.slice(0, 4).map(goal => {
                const pct = Math.min((goal.current_amount / goal.target_amount) * 100, 100)
                return (
                  <div key={goal.id}>
                    <div className="flex justify-between text-sm mb-1">
                      <span className="text-white font-medium">{goal.name}</span>
                      <span className={goal.completed ? 'text-income' : 'text-white/50'}>
                        {goal.completed ? '✅ Concluída' : `${pct.toFixed(0)}%`}
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-dark-600 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-700 ${goal.completed ? 'bg-gradient-income' : 'bg-gradient-primary'}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <div className="flex justify-between text-xs text-white/30 mt-1">
                      <span>{formatCurrency(goal.current_amount)}</span>
                      <span>{formatCurrency(goal.target_amount)}</span>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
