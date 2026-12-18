import { configureStore } from '@reduxjs/toolkit'
import financeReducer, { resetFinance } from './slices/financeSlice.js'
import splitBillReducer, { resetSplitBills } from './slices/splitBillSlice.js'

const STORAGE_KEY = 'split-bill-finance-state'

function readPersistedState() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    if (!stored) return undefined
    const parsed = JSON.parse(stored)
    if (!parsed || typeof parsed !== 'object' || !parsed.financeReducer || !parsed.splitBillReducer) return undefined
    return parsed
  } catch (error) {
    console.error('Unable to load saved finance data from localStorage.', error)
    return undefined
  }
}

export const store = configureStore({
  reducer: { financeReducer, splitBillReducer },
  preloadedState: readPersistedState(),
})

store.subscribe(() => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store.getState()))
  } catch (error) {
    console.error('Unable to save finance data to localStorage.', error)
  }
})

export function resetAllData() {
  store.dispatch(resetFinance())
  store.dispatch(resetSplitBills())
  try {
    localStorage.removeItem(STORAGE_KEY)
  } catch (error) {
    console.error('Unable to clear saved finance data from localStorage.', error)
    throw error
  }
}

export default store
