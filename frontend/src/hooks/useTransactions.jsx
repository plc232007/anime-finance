import { useState, useCallback } from 'react'
import { transactionsAPI } from '../services/api'

export function useTransactions() {
  const [transactions, setTransactions] = useState([])
  const [summary, setSummary]           = useState(null)
  const [loading, setLoading]           = useState(false)
  const [error, setError]               = useState(null)

  const fetchTransactions = useCallback(async (params = {}) => {
    setLoading(true)
    setError(null)
    try {
      const { data } = await transactionsAPI.list(params)
      setTransactions(data.results ?? data)
    } catch (e) {
      setError(e)
    } finally {
      setLoading(false)
    }
  }, [])

  const fetchSummary = useCallback(async (params = {}) => {
    try {
      const { data } = await transactionsAPI.summary(params)
      setSummary(data)
    } catch (e) {
      setError(e)
    }
  }, [])

  const createTransaction = async (data) => {
    const res = await transactionsAPI.create(data)
    return res.data
  }

  const updateTransaction = async (id, data) => {
    const res = await transactionsAPI.update(id, data)
    return res.data
  }

  const deleteTransaction = async (id) => {
    await transactionsAPI.remove(id)
    setTransactions((prev) => prev.filter((t) => t.id !== id))
  }

  return {
    transactions, summary, loading, error,
    fetchTransactions, fetchSummary,
    createTransaction, updateTransaction, deleteTransaction,
  }
}
