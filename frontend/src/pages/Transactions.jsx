import { useState, useEffect, useCallback } from 'react'
import { transactionsAPI } from '../services/api'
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

const MONTHS = [
  { v: 1, l: 'Janeiro' }, { v: 2, l: 'Fevereiro' }, { v: 3, l: 'Março' },
  { v: 4, l: 'Abril' }, { v: 5, l: 'Maio' }, { v: 6, l: 'Junho' },
  { v: 7, l: 'Julho' }, { v: 8, l: 'Agosto' }, { v: 9, l: 'Setembro' },
  { v: 10, l: 'Outubro' }, { v: 11, l: 'Novembro' }, { v: 12, l: 'Dezembro' },
]

function formatCurrency(val) {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val ?? 0)
}

const EMPTY_FORM = { type: 'despesa', amount: '', category: 'outros', description: '', date: '' }

function TransactionModal({ onClose, onSaved, editing }) {
  const { refreshUser } = useAuth()
  const [form, setForm] = useState(editing ? {
    type: editing.type,
    amount: editing.amount,
    category: editing.category,
    description: editing.description || '',
    date: editing.date,
  } : { ...EMPTY_FORM, date: new Date().toISOString().split('T')[0] })
  const [saving, setSaving] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form.amount || +form.amount <= 0) {
      toast.error('Informe um valor válido')
      return
    }
    setSaving(true)
    try {
      let res
      if (editing) {
        res = await transactionsAPI.update(editing.id, { ...form, amount: +form.amount })
        toast.success('Transação atualizada!')
      } else {
        res = await transactionsAPI.create({ ...form, amount: +form.amount })
        if (res.data.xp_gained) {
          toast.success(`+${res.data.xp_gained} XP ganhos! ⚡`)
          await refreshUser()
        } else {
          toast.success('Transação registrada!')
        }
      }
      onSaved(res.data)
      onClose()
    } catch (err) {
      const data = err?.response?.data
      const msg = typeof data === 'object' ? Object.values(data).flat().join(', ') : 'Erro ao salvar'
      toast.error(msg)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-fade-in">
      <div className="card w-full max-w-md p-6 animate-slide-up">
        <div className="flex items-center justify-between mb-6">
          <h2 className="font-display text-xl font-bold text-white">
            {editing ? 'Editar transação' : 'Nova transação'}
          </h2>
          <button onClick={onClose} className="btn-icon">✕</button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Type toggle */}
          <div className="grid grid-cols-2 gap-2 p-1 bg-dark-600 rounded-xl">
            {['receita', 'despesa'].map(t => (
              <button
                key={t}
                type="button"
                onClick={() => setForm({ ...form, type: t })}
                className={`py-2.5 rounded-lg font-semibold text-sm transition-all duration-200 ${
                  form.type === t
                    ? t === 'receita'
                      ? 'bg-gradient-income text-white shadow-sm'
                      : 'bg-gradient-expense text-white shadow-sm'
                    : 'text-white/40 hover:text-white/60'
                }`}
              >
                {t === 'receita' ? '💚 Receita' : '❤️ Despesa'}
              </button>
            ))}
          </div>

          {/* Amount */}
          <div>
            <label className="input-label">Valor (R$)</label>
            <input
              type="number"
              step="0.01"
              min="0.01"
              className="input"
              placeholder="0,00"
              value={form.amount}
              onChange={e => setForm({ ...form, amount: e.target.value })}
              required
              autoFocus
            />
          </div>

          {/* Category */}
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

          {/* Description */}
          <div>
            <label className="input-label">Descrição</label>
            <input
              className="input"
              placeholder="Ex: Supermercado, salário..."
              value={form.description}
              onChange={e => setForm({ ...form, description: e.target.value })}
            />
          </div>

          {/* Date */}
          <div>
            <label className="input-label">Data</label>
            <input
              type="date"
              className="input"
              value={form.date}
              onChange={e => setForm({ ...form, date: e.target.value })}
              required
            />
          </div>

          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="btn-secondary flex-1">
              Cancelar
            </button>
            <button type="submit" className="btn-primary flex-1" disabled={saving}>
              {saving ? <><span className="spinner w-4 h-4" /> Salvando...</> : (editing ? '✏️ Salvar' : '+ Adicionar')}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default function Transactions() {
  const now = new Date()
  const [transactions, setTransactions] = useState([])
  const [summary, setSummary]           = useState(null)
  const [loading, setLoading]           = useState(true)
  const [showModal, setShowModal]       = useState(false)
  const [editingTx, setEditingTx]       = useState(null)

  const [filters, setFilters] = useState({
    month: now.getMonth() + 1,
    year:  now.getFullYear(),
    type:  '',
    category: '',
  })

  const fetchData = useCallback(async () => {
    setLoading(true)
    try {
      const params = Object.fromEntries(
        Object.entries(filters).filter(([, v]) => v !== '')
      )
      const [txRes, sumRes] = await Promise.all([
        transactionsAPI.list(params),
        transactionsAPI.summary({ month: filters.month, year: filters.year }),
      ])
      setTransactions(txRes.data.results ?? txRes.data)
      setSummary(sumRes.data)
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
    }
  }, [filters])

  useEffect(() => { fetchData() }, [fetchData])

  const handleDelete = async (id) => {
    if (!confirm('Remover esta transação?')) return
    try {
      await transactionsAPI.remove(id)
      setTransactions(prev => prev.filter(t => t.id !== id))
      toast.success('Transação removida')
    } catch {
      toast.error('Erro ao remover')
    }
  }

  const handleSaved = (data) => {
    if (editingTx) {
      setTransactions(prev => prev.map(t => t.id === data.id ? (data.transaction ?? data) : t))
    } else {
      fetchData()
    }
    setEditingTx(null)
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="page-header mb-0">
          <h1 className="page-title">💰 Transações</h1>
          <p className="page-subtitle">Registre e acompanhe seu fluxo de caixa</p>
        </div>
        <button
          onClick={() => { setEditingTx(null); setShowModal(true) }}
          className="btn-primary self-start sm:self-auto"
        >
          + Nova transação
        </button>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="stat-card">
          <p className="stat-label">Receitas</p>
          <p className="stat-value text-income">{formatCurrency(summary?.total_income)}</p>
        </div>
        <div className="stat-card">
          <p className="stat-label">Despesas</p>
          <p className="stat-value text-expense">{formatCurrency(summary?.total_expense)}</p>
        </div>
        <div className="stat-card">
          <p className="stat-label">Saldo</p>
          <p className={`stat-value ${(summary?.balance ?? 0) >= 0 ? 'text-income' : 'text-expense'}`}>
            {formatCurrency(summary?.balance)}
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="card p-4">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div>
            <label className="input-label text-[11px]">Mês</label>
            <select
              className="input py-2 text-sm bg-dark-600"
              value={filters.month}
              onChange={e => setFilters({ ...filters, month: +e.target.value })}
            >
              {MONTHS.map(m => <option key={m.v} value={m.v}>{m.l}</option>)}
            </select>
          </div>
          <div>
            <label className="input-label text-[11px]">Ano</label>
            <select
              className="input py-2 text-sm bg-dark-600"
              value={filters.year}
              onChange={e => setFilters({ ...filters, year: +e.target.value })}
            >
              {[2023, 2024, 2025, 2026].map(y => <option key={y}>{y}</option>)}
            </select>
          </div>
          <div>
            <label className="input-label text-[11px]">Tipo</label>
            <select
              className="input py-2 text-sm bg-dark-600"
              value={filters.type}
              onChange={e => setFilters({ ...filters, type: e.target.value })}
            >
              <option value="">Todos</option>
              <option value="receita">Receitas</option>
              <option value="despesa">Despesas</option>
            </select>
          </div>
          <div>
            <label className="input-label text-[11px]">Categoria</label>
            <select
              className="input py-2 text-sm bg-dark-600"
              value={filters.category}
              onChange={e => setFilters({ ...filters, category: e.target.value })}
            >
              <option value="">Todas</option>
              {CATEGORIES.map(c => <option key={c.id} value={c.id}>{c.label}</option>)}
            </select>
          </div>
        </div>
      </div>

      {/* Transactions table */}
      <div className="card overflow-hidden">
        {loading ? (
          <div className="py-12 text-center">
            <div className="spinner w-8 h-8 mx-auto mb-3" />
            <p className="text-white/40 text-sm">Carregando...</p>
          </div>
        ) : transactions.length === 0 ? (
          <div className="py-16 text-center">
            <p className="text-4xl mb-3">💸</p>
            <p className="text-white/50 font-medium">Nenhuma transação encontrada</p>
            <p className="text-white/30 text-sm mt-1">Adicione sua primeira transação!</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-white/5">
                  <th className="table-header">Data</th>
                  <th className="table-header">Descrição</th>
                  <th className="table-header">Categoria</th>
                  <th className="table-header">Tipo</th>
                  <th className="table-header text-right">Valor</th>
                  <th className="table-header text-right">Ações</th>
                </tr>
              </thead>
              <tbody>
                {transactions.map(tx => (
                  <tr key={tx.id} className="table-row">
                    <td className="table-cell text-white/50">
                      {new Date(tx.date).toLocaleDateString('pt-BR')}
                    </td>
                    <td className="table-cell text-white font-medium">
                      {tx.description || '—'}
                    </td>
                    <td className="table-cell">
                      <span className="text-white/60 text-xs">
                        {CATEGORIES.find(c => c.id === tx.category)?.label || tx.category}
                      </span>
                    </td>
                    <td className="table-cell">
                      <span className={tx.type === 'receita' ? 'badge-income' : 'badge-expense'}>
                        {tx.type === 'receita' ? '↑ Receita' : '↓ Despesa'}
                      </span>
                    </td>
                    <td className={`table-cell text-right font-semibold ${tx.type === 'receita' ? 'text-income' : 'text-expense'}`}>
                      {tx.type === 'receita' ? '+' : '-'}{formatCurrency(tx.amount)}
                    </td>
                    <td className="table-cell text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => { setEditingTx(tx); setShowModal(true) }}
                          className="btn-icon text-sm"
                          title="Editar"
                        >
                          ✏️
                        </button>
                        <button
                          onClick={() => handleDelete(tx.id)}
                          className="btn-icon text-sm"
                          title="Remover"
                        >
                          🗑️
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal */}
      {showModal && (
        <TransactionModal
          editing={editingTx}
          onClose={() => { setShowModal(false); setEditingTx(null) }}
          onSaved={handleSaved}
        />
      )}
    </div>
  )
}
