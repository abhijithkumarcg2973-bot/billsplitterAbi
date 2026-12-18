import { useState } from 'react'
import { useSelector } from 'react-redux'
import { Link, NavLink } from 'react-router-dom'
import { selectOwedSummary } from '../redux/slices/splitBillSlice'
import { currency } from '../utils/formatters'

function Header() {
  const balances = useSelector(selectOwedSummary)
  const [expanded, setExpanded] = useState(false)

  return (
    <header className="sticky-top bg-white border-bottom">
      <nav className="navbar navbar-expand-lg container py-3" aria-label="Main navigation">
        <Link to="/" className="navbar-brand fw-semibold">Split &amp; Track</Link>
        <button className="navbar-toggler" type="button" aria-controls="main-navigation" aria-expanded={expanded} aria-label="Toggle navigation" onClick={() => setExpanded((open) => !open)}>
          <span className="navbar-toggler-icon" />
        </button>
        <div className={`collapse navbar-collapse${expanded ? ' show' : ''}`} id="main-navigation">
          <div className="navbar-nav mx-lg-auto gap-lg-2">
            <NavLink to="/" end onClick={() => setExpanded(false)} className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>Dashboard</NavLink>
            <NavLink to="/transactions" onClick={() => setExpanded(false)} className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>Transactions</NavLink>
            <NavLink to="/split-bills" onClick={() => setExpanded(false)} className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>Split Bills</NavLink>
          </div>
          <div className="d-flex align-items-center gap-2 mt-3 mt-lg-0">
            <Link to="/split-bills" className="badge text-bg-light border text-success text-decoration-none">Owed to you: {currency(balances.owedToYou)}</Link>
            <Link to="/split-bills" className="badge text-bg-light border text-secondary text-decoration-none">You owe: {currency(balances.youOwe)}</Link>
          </div>
        </div>
      </nav>
    </header>
  )
}

export default Header
