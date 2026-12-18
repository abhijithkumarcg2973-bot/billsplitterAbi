import { useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import Swal from 'sweetalert2'
import { addTransaction, deleteTransaction, resetFilters, selectFilteredTransactions, setFilters, updateTransaction } from '../redux/slices/financeSlice'
import { createId, currency, formatDate, getTodayLocal } from '../utils/formatters'

const categories = ['Food', 'Housing', 'Transport', 'Health', 'Shopping', 'Utilities', 'Entertainment', 'Salary', 'Freelance', 'Other']
const blankForm = { title: '', amount: '', type: 'expense', category: 'Food', date: getTodayLocal(), notes: '' }

function Transactions() {
  const dispatch = useDispatch()
  const transactions = useSelector(selectFilteredTransactions)
  const filters = useSelector((state) => state.financeReducer.filters)
  const allTransactions = useSelector((state) => state.financeReducer.transactions)
  const [form, setForm] = useState(blankForm)
  const [editingId, setEditingId] = useState(null)
  const [formError, setFormError] = useState('')
  const categoryOptions = [...new Set([...categories, ...allTransactions.map((transaction) => transaction.category)])].sort()

  const submitTransaction = (event) => {
    event.preventDefault()
    const amount = Number(form.amount)
    if (!form.title.trim() || !Number.isFinite(amount) || amount <= 0 || !form.date || !form.category) {
      setFormError('Enter a title, valid amount, category, and date.')
      return
    }
    const transaction = { ...form, id: editingId || createId(), title: form.title.trim(), amount }
    dispatch(editingId ? updateTransaction(transaction) : addTransaction(transaction))
    setForm(blankForm)
    setEditingId(null)
    setFormError('')
  }

  const editTransaction = (transaction) => {
    setForm({ ...transaction, amount: String(transaction.amount) })
    setEditingId(transaction.id)
    setFormError('')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const confirmDelete = async (transaction) => {
    const result = await Swal.fire({
      title: 'Delete this transaction?',
      text: `${transaction.title} · ${currency(transaction.amount)}`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Delete transaction',
      confirmButtonColor: '#dc3545',
    })
    if (result.isConfirmed) {
      dispatch(deleteTransaction(transaction.id))
      if (transaction.id === editingId) {
        setEditingId(null)
        setForm(blankForm)
        setFormError('')
      }
    }
  }

  const updateForm = (field, value) => setForm((current) => ({ ...current, [field]: value }))

  return (
    <main className="container app-content">
      <div className="page-heading mb-4">
        <h1 className="display-6 fw-bold mb-1">Transactions</h1>
      </div>

      <section className="card p-3 mb-4">
        <h2 className="h5 fw-bold mb-3">{editingId ? 'Edit transaction' : 'Add a transaction'}</h2>
        <form onSubmit={submitTransaction} noValidate>
          <div className="row g-3">
            <div className="col-12 col-md-6"><label className="form-label" htmlFor="transaction-title">Title</label><input id="transaction-title" className="form-control" value={form.title} onChange={(event) => updateForm('title', event.target.value)} placeholder="e.g. Grocery shopping" required /></div>
            <div className="col-6 col-md-3"><label className="form-label" htmlFor="transaction-amount">Amount</label><div className="input-group"><span className="input-group-text">$</span><input id="transaction-amount" className="form-control" type="number" min="0.01" step="0.01" value={form.amount} onChange={(event) => updateForm('amount', event.target.value)} placeholder="0.00" required /></div></div>
            <div className="col-6 col-md-3"><label className="form-label" htmlFor="transaction-type">Type</label><select id="transaction-type" className="form-select" value={form.type} onChange={(event) => updateForm('type', event.target.value)}><option value="expense">Expense</option><option value="income">Income</option></select></div>
            <div className="col-6 col-md-4"><label className="form-label" htmlFor="transaction-category">Category</label><select id="transaction-category" className="form-select" value={form.category} onChange={(event) => updateForm('category', event.target.value)}>{categoryOptions.map((category) => <option key={category}>{category}</option>)}</select></div>
            <div className="col-6 col-md-4"><label className="form-label" htmlFor="transaction-date">Date</label><input id="transaction-date" className="form-control" type="date" value={form.date} onChange={(event) => updateForm('date', event.target.value)} required /></div>
            <div className="col-12 col-md-4"><label className="form-label" htmlFor="transaction-notes">Notes <span className="text-secondary">(optional)</span></label><input id="transaction-notes" className="form-control" value={form.notes} onChange={(event) => updateForm('notes', event.target.value)} placeholder="Add a note" /></div>
          </div>
          {formError && <p className="text-danger small mt-3 mb-0" role="alert">{formError}</p>}
          <div className="d-flex gap-2 mt-3">
            <button type="submit" className="btn btn-primary">{editingId ? 'Save changes' : 'Add transaction'}</button>
            {editingId && <button type="button" className="btn btn-light" onClick={() => { setForm(blankForm); setEditingId(null); setFormError('') }}>Cancel edit</button>}
          </div>
        </form>
      </section>

      <section className="card p-3">
        <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
          <div><h2 className="h5 fw-bold mb-1">Transactions</h2><p className="text-secondary small mb-0">{transactions.length} transaction{transactions.length === 1 ? '' : 's'}</p></div>
          <button type="button" className="btn btn-sm btn-outline-secondary" onClick={() => dispatch(resetFilters())}>Clear filters</button>
        </div>
        <div className="row g-2 mb-3">
          <div className="col-12 col-md-5"><label className="visually-hidden" htmlFor="filter-search">Search transactions</label><input id="filter-search" className="form-control" value={filters.search} onChange={(event) => dispatch(setFilters({ search: event.target.value }))} placeholder="Search by title" /></div>
          <div className="col-6 col-md-2"><label className="visually-hidden" htmlFor="filter-type">Type</label><select id="filter-type" className="form-select" value={filters.type} onChange={(event) => dispatch(setFilters({ type: event.target.value }))}><option value="all">All types</option><option value="income">Income</option><option value="expense">Expense</option></select></div>
          <div className="col-6 col-md-2"><label className="visually-hidden" htmlFor="filter-category">Category</label><select id="filter-category" className="form-select" value={filters.category} onChange={(event) => dispatch(setFilters({ category: event.target.value }))}><option value="all">All categories</option>{categoryOptions.map((category) => <option key={category}>{category}</option>)}</select></div>
          <div className="col-12 col-md-3"><label className="visually-hidden" htmlFor="filter-month">Month</label><input id="filter-month" className="form-control" type="month" value={filters.month} onChange={(event) => dispatch(setFilters({ month: event.target.value }))} /></div>
        </div>
        {transactions.length ? <div className="table-responsive">
          <table className="table align-middle mb-0">
            <thead><tr><th>Transaction</th><th>Category</th><th>Date</th><th>Type</th><th className="text-end">Amount</th><th><span className="visually-hidden">Actions</span></th></tr></thead>
            <tbody>{transactions.map((transaction) => (
              <tr key={transaction.id}>
                <td><span className="fw-semibold d-block">{transaction.title}</span>{transaction.notes && <span className="small text-secondary">{transaction.notes}</span>}</td>
                <td>{transaction.category}</td><td>{formatDate(transaction.date)}</td>
                <td><span className={`badge ${transaction.type === 'income' ? 'text-bg-success-subtle text-success' : 'text-bg-warning-subtle text-warning-emphasis'}`}>{transaction.type}</span></td>
                <td className={`text-end fw-semibold ${transaction.type === 'income' ? 'text-success' : ''}`}>{transaction.type === 'income' ? '+' : '-'}{currency(transaction.amount)}</td>
                <td><div className="d-flex justify-content-end gap-2"><button type="button" className="btn btn-sm btn-light" onClick={() => editTransaction(transaction)}>Edit</button><button type="button" className="btn btn-sm btn-outline-danger" onClick={() => confirmDelete(transaction)}>Delete</button></div></td>
              </tr>
            ))}</tbody>
          </table>
        </div> : <div className="text-center text-secondary py-5"><h3 className="h6 fw-bold text-dark">No matching transactions</h3><p className="mb-0">Try adjusting your filters or add a transaction.</p></div>}
      </section>
    </main>
  )
}

export default Transactions
