import { createSelector, createSlice } from '@reduxjs/toolkit'
import { getCurrentMonthLocal } from '../../utils/formatters.js'

const initialState = {
  transactions: [],
  monthlyBudget: 0,
  filters: { search: '', type: 'all', category: 'all', month: '' },
}

const financeSlice = createSlice({
  name: 'finance',
  initialState,
  reducers: {
    addTransaction(state, action) {
      state.transactions.unshift(action.payload)
    },
    updateTransaction(state, action) {
      const index = state.transactions.findIndex(({ id }) => id === action.payload.id)
      if (index !== -1) state.transactions[index] = action.payload
    },
    deleteTransaction(state, action) {
      state.transactions = state.transactions.filter(({ id }) => id !== action.payload)
    },
    setMonthlyBudget(state, action) {
      if (Number.isFinite(action.payload) && action.payload >= 0) state.monthlyBudget = action.payload
    },
    setFilters(state, action) {
      state.filters = { ...state.filters, ...action.payload }
    },
    resetFilters(state) {
      state.filters = initialState.filters
    },
    resetFinance() {
      return initialState
    },
  },
})

const selectTransactions = (state) => state.financeReducer.transactions
const selectFilters = (state) => state.financeReducer.filters
const selectBudget = (state) => state.financeReducer.monthlyBudget

export const selectFilteredTransactions = createSelector(
  [selectTransactions, selectFilters],
  (transactions, filters) => transactions.filter((transaction) => {
    const matchesSearch = transaction.title.toLowerCase().includes(filters.search.trim().toLowerCase())
    const matchesType = filters.type === 'all' || transaction.type === filters.type
    const matchesCategory = filters.category === 'all' || transaction.category === filters.category
    const matchesMonth = !filters.month || transaction.date.startsWith(filters.month)
    return matchesSearch && matchesType && matchesCategory && matchesMonth
  }),
)

export const selectTotalIncome = createSelector(
  [selectTransactions],
  (transactions) => transactions.reduce((total, transaction) => total + (transaction.type === 'income' ? transaction.amount : 0), 0),
)

export const selectTotalExpenses = createSelector(
  [selectTransactions],
  (transactions) => transactions.reduce((total, transaction) => total + (transaction.type === 'expense' ? transaction.amount : 0), 0),
)

export const selectNetPersonalBalance = createSelector(
  [selectTotalIncome, selectTotalExpenses],
  (income, expenses) => income - expenses,
)

export const selectCurrentMonthExpenses = createSelector(
  [selectTransactions],
  (transactions) => {
    const month = getCurrentMonthLocal()
    return transactions.reduce(
      (total, transaction) => total + (transaction.type === 'expense' && transaction.date.startsWith(month) ? transaction.amount : 0),
      0,
    )
  },
)

export const selectBudgetUsagePercentage = createSelector(
  [selectCurrentMonthExpenses, selectBudget],
  (expenses, budget) => {
    if (budget <= 0) return expenses > 0 ? 100 : 0
    return (expenses / budget) * 100
  },
)

export const selectCategoryExpenseBreakdown = createSelector(
  [selectTransactions],
  (transactions) => {
    const month = getCurrentMonthLocal()
    const categories = transactions.reduce((totals, transaction) => {
      if (transaction.type === 'expense' && transaction.date.startsWith(month)) {
        totals[transaction.category] = (totals[transaction.category] || 0) + transaction.amount
      }
      return totals
    }, {})
    return Object.entries(categories)
      .map(([category, amount]) => ({ category, amount }))
      .sort((a, b) => b.amount - a.amount)
  },
)

export const {
  addTransaction,
  updateTransaction,
  deleteTransaction,
  setMonthlyBudget,
  setFilters,
  resetFilters,
  resetFinance,
} = financeSlice.actions

export default financeSlice.reducer
