import { Route, Routes } from 'react-router-dom'
import './App.css'
import Dashboard from './Pages/Dashboard'
import Transactions from './Pages/Transactions'
import SplitBills from './Pages/SplitBills'
import PageNotFound from './Pages/PageNotFound'
import Footer from './Components/Footer'
import Header from './Components/Header'

function App() {
  return (
    <>
      <Header />
      <Routes>
        <Route path="/" element={<Dashboard />} />
        <Route path="/transactions" element={<Transactions />} />
        <Route path="/split-bills" element={<SplitBills />} />
        <Route path="/*" element={<PageNotFound />} />
      </Routes>
      <Footer />
    </>
  )
}

export default App
