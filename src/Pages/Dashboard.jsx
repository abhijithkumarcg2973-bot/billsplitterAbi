import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import { FaArrowDown, FaArrowUp, FaWallet, FaUsers, FaArrowRight } from 'react-icons/fa'
import Swal from 'sweetalert2'
import { selectBudgetUsagePercentage, selectCategoryExpenseBreakdown, selectCurrentMonthExpenses, selectNetPersonalBalance, selectTotalExpenses, selectTotalIncome, setMonthlyBudget } from '../redux/slices/financeSlice'
import { selectAllBills, selectOwedSummary } from '../redux/slices/splitBillSlice'
import { resetAllData } from '../redux/store'
import { currency, formatDate } from '../utils/formatters'

function Dashboard() {
  const dispatch = useDispatch()
  const transactions = useSelector((state) => state.financeReducer.transactions)
  const budget = useSelector((state) => state.financeReducer.monthlyBudget)
  const totalIncome = useSelector(selectTotalIncome)
  const totalExpenses = useSelector(selectTotalExpenses)
  const monthExpenses = useSelector(selectCurrentMonthExpenses)
  const netBalance = useSelector(selectNetPersonalBalance)
  const budgetUsage = useSelector(selectBudgetUsagePercentage)
  const categories = useSelector(selectCategoryExpenseBreakdown)
  const bills = useSelector(selectAllBills)
  const owed = useSelector(selectOwedSummary)
  const friends = useSelector((state) => state.splitBillReducer.friends)
  const getFriendName = (memberId) => friends.find((friend) => friend.id === memberId)?.name || 'Former member'
  const [editingBudget, setEditingBudget] = useState(false)
  const [budgetValue, setBudgetValue] = useState(String(budget))

  const recentTransactions = [...transactions].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5)
  const recentBills = bills.slice(0, 4)

  const saveBudget = (event) => {
    event.preventDefault()
    const value = Number(budgetValue)
    if (Number.isFinite(value) && value >= 0) {
      dispatch(setMonthlyBudget(value))
      setEditingBudget(false)
    }
  }

  const confirmReset = async () => {
    const result = await Swal.fire({
      title: 'Reset all data?',
      text: 'This will permanently remove your transactions, budget, friends, groups, bills, and settlements.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Reset data',
      confirmButtonColor: '#dc3545',
    })
    if (!result.isConfirmed) return

    try {
      resetAllData()
    } catch (error) {
      await Swal.fire({
        title: 'Data reset, but storage could not be cleared',
        text: `The page has been reset, but saved data could not be cleared. ${error instanceof Error ? error.message : ''}`,
        icon: 'error',
      })
    }
  }

  return (
    <main className="container app-content">
      <section className="page-heading d-flex flex-wrap justify-content-between align-items-end gap-3 mb-4">
        <h1 className="display-6 fw-bold mb-0">Dashboard</h1>
        <button className="btn btn-sm btn-outline-secondary" type="button" onClick={confirmReset}>Reset data</button>
      </section>

      <section className="row g-3 mb-4" aria-label="Financial summary">
        <SummaryCard title="Net personal balance" amount={netBalance} icon={<FaWallet />} hint="Income minus expenses" />
        <SummaryCard title="Total income" amount={totalIncome} icon={<FaArrowDown />} hint="Across all transactions" />
        <SummaryCard title="Total expenses" amount={totalExpenses} icon={<FaArrowUp />} hint="Across all transactions" />
        <div className="col-12 col-md-6 col-xl-3">
          <div className="card h-100">
            <div className="card-body">
              <div className="d-flex justify-content-between align-items-center"><h2 className="h6 text-secondary mb-0">Split bill balance</h2><FaUsers className="text-secondary" /></div>
              <div className="d-flex flex-wrap gap-4 mt-4">
                <div><p className="small text-secondary mb-1">Owed to you</p><p className="h5 mb-0 fw-bold">{currency(owed.owedToYou)}</p></div>
                <div><p className="small text-secondary mb-1">You owe</p><p className="h5 mb-0 fw-bold">{currency(owed.youOwe)}</p></div>
              </div>
              <Link to="/split-bills" className="small mt-3 d-inline-flex align-items-center gap-2">View split bills <FaArrowRight /></Link>
            </div>
          </div>
        </div>
      </section>

      <section className="row g-4 mb-4">
        <div className="col-12 col-lg-7">
          <div className="card h-100 p-3">
            <div className="d-flex justify-content-between align-items-start gap-3">
              <div>
                <h2 className="h5 fw-bold mb-1">Monthly budget</h2>
                <p className="text-secondary small mb-0">Your spending this month</p>
              </div>
              {editingBudget ? (
                <form className="d-flex gap-2" onSubmit={saveBudget}>
                  <div className="input-group input-group-sm budget-input">
                    <span className="input-group-text">$</span>
                    <input aria-label="Monthly budget" type="number" min="0" step="0.01" value={budgetValue} onChange={(event) => setBudgetValue(event.target.value)} className="form-control" required />
                  </div>
                  <button className="btn btn-sm btn-primary" type="submit">Save</button>
                  <button className="btn btn-sm btn-light" type="button" onClick={() => setEditingBudget(false)}>Cancel</button>
                </form>
              ) : (
                <button className="btn btn-sm btn-light" type="button" onClick={() => { setBudgetValue(String(budget)); setEditingBudget(true) }}>Edit budget</button>
              )}
            </div>
            <div className="d-flex justify-content-between align-items-end mt-4 mb-2">
              <strong className="h3 mb-0">{currency(monthExpenses)}</strong>
              <span className="small text-secondary">of {currency(budget)}</span>
            </div>
            <div className="progress" role="progressbar" aria-label="Monthly budget used" aria-valuenow={Math.min(budgetUsage, 100)} aria-valuemin="0" aria-valuemax="100">
              <div className={`progress-bar ${budgetUsage >= 100 ? 'bg-danger' : 'bg-primary'}`} style={{ width: `${Math.min(budgetUsage, 100)}%` }} />
            </div>
            <p className="small text-secondary mt-2 mb-0">{budgetUsage.toFixed(0)}% of your monthly budget used</p>
          </div>
        </div>
        <div className="col-12 col-lg-5">
          <div className="card h-100 p-3">
            <div className="d-flex justify-content-between align-items-start mb-3">
              <div><h2 className="h5 fw-bold mb-1">Spending by category</h2><p className="text-secondary small mb-0">This month</p></div>
              <Link to="/transactions" className="small text-decoration-none">Details <FaArrowRight className="ms-1" /></Link>
            </div>
            {categories.length ? categories.map(({ category, amount }) => {
              const maxAmount = categories[0].amount
              return (
                <div className="mb-3" key={category}>
                  <div className="d-flex justify-content-between small mb-1"><span>{category}</span><span className="fw-semibold">{currency(amount)}</span></div>
                  <div className="progress" role="progressbar" aria-label={`${category} spending`} aria-valuenow={(amount / maxAmount) * 100} aria-valuemin="0" aria-valuemax="100">
                    <div className="progress-bar bg-secondary" style={{ width: `${(amount / maxAmount) * 100}%` }} />
                  </div>
                </div>
              )
            }) : <EmptyState text="Add expenses to see your spending categories." />}
          </div>
        </div>
      </section>

      <section className="row g-4 mb-5">
        <div className="col-12 col-lg-6">
          <div className="card h-100 p-3">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <div><h2 className="h5 fw-bold mb-1">Recent transactions</h2><p className="text-secondary small mb-0">Your latest activity</p></div>
              <Link to="/transactions" className="btn btn-sm btn-light">All transactions <FaArrowRight className="ms-1" /></Link>
            </div>
            {recentTransactions.length ? <div className="activity-list">
              {recentTransactions.map((transaction) => (
                <div className="activity-row" key={transaction.id}>
                  <div className="activity-avatar rounded-circle bg-light text-secondary">{transaction.type === 'income' ? <FaArrowDown /> : <FaArrowUp />}</div>
                  <div className="flex-grow-1 min-w-0"><p className="fw-semibold text-truncate mb-0">{transaction.title}</p><p className="small text-secondary mb-0">{transaction.category} · {formatDate(transaction.date)}</p></div>
                  <strong className={transaction.type === 'income' ? 'text-success' : ''}>{transaction.type === 'income' ? '+' : '-'}{currency(transaction.amount)}</strong>
                </div>
              ))}
            </div> : <EmptyState text="Your transactions will show up here." />}
          </div>
        </div>
        <div className="col-12 col-lg-6">
          <div className="card h-100 p-3">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <div><h2 className="h5 fw-bold mb-1">Recent shared bills</h2><p className="text-secondary small mb-0">Latest group expenses</p></div>
              <Link to="/split-bills" className="btn btn-sm btn-light">Manage bills <FaArrowRight className="ms-1" /></Link>
            </div>
            {recentBills.length ? <div className="activity-list">
              {recentBills.map((bill) => (
                <div className="activity-row" key={bill.id}>
                  <div className="activity-avatar rounded-circle bg-light text-secondary"><FaUsers /></div>
                  <div className="flex-grow-1 min-w-0"><p className="fw-semibold text-truncate mb-0">{bill.title}</p><p className="small text-secondary mb-0">{bill.groupName} · paid by {getFriendName(bill.paidById)}</p></div>
                  <strong>{currency(bill.totalAmount)}</strong>
                </div>
              ))}
            </div> : <EmptyState text="Create a group to start sharing bills." />}
          </div>
        </div>
      </section>
    </main>
  )
}

function SummaryCard({ title, amount, icon, hint }) {
  return (
    <div className="col-12 col-md-6 col-xl-3">
      <div className="card h-100">
        <div className="card-body">
          <div className="d-flex justify-content-between align-items-start"><h2 className="h6 text-secondary mb-0">{title}</h2><span className="text-secondary">{icon}</span></div>
          <p className="h3 fw-bold mt-4 mb-1">{currency(amount)}</p>
          <p className="small text-secondary mb-0">{hint}</p>
        </div>
      </div>
    </div>
  )
}

function EmptyState({ text }) {
  return <p className="text-secondary border rounded p-3 mb-0">{text}</p>
}

export default Dashboard
