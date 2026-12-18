import { createSelector, createSlice } from '@reduxjs/toolkit'

const initialState = {
  friends: [{ id: 'you', name: 'You' }],
  groups: [],
  bills: [],
  settlements: [],
}

function splitEvenly(totalAmount, memberIds) {
  const totalCents = Math.round(totalAmount * 100)
  const baseCents = Math.floor(totalCents / memberIds.length)
  let remainder = totalCents - baseCents * memberIds.length
  return memberIds.map((memberId) => {
    const amount = baseCents + (remainder > 0 ? 1 : 0)
    remainder -= remainder > 0 ? 1 : 0
    return { memberId, amount: amount / 100 }
  })
}

function updateGroupSettled(state, groupId) {
  const settled = simplifyDebts(balancesForGroup(state, groupId), groupId).length === 0
  state.bills.forEach((bill) => {
    if (bill.groupId === groupId) bill.settled = settled
  })
}

const splitBillSlice = createSlice({
  name: 'splitBill',
  initialState,
  reducers: {
    addFriend(state, action) {
      const name = action.payload.name.trim()
      if (name && !state.friends.some((friend) => friend.name.toLowerCase() === name.toLowerCase())) {
        state.friends.push({ ...action.payload, name })
      }
    },
    removeFriend(state, action) {
      if (action.payload === 'you') return
      state.friends = state.friends.filter(({ id }) => id !== action.payload)
      state.groups.forEach((group) => {
        group.memberIds = group.memberIds.filter((memberId) => memberId !== action.payload)
      })
    },
    createGroup(state, action) {
      const memberIds = [...new Set(action.payload.memberIds)]
      if (action.payload.name.trim() && memberIds.length >= 2 && memberIds.every((id) => state.friends.some((friend) => friend.id === id))) {
        state.groups.unshift({ ...action.payload, name: action.payload.name.trim(), memberIds })
      }
    },
    addBill(state, action) {
      const group = state.groups.find(({ id }) => id === action.payload.groupId)
      if (!group
        || group.memberIds.length < 2
        || !group.memberIds.includes(action.payload.paidById)
        || !Number.isFinite(action.payload.totalAmount)
        || action.payload.totalAmount <= 0
        || !['equal', 'exact'].includes(action.payload.splitType)) return

      const splits = action.payload.splitType === 'equal'
        ? splitEvenly(action.payload.totalAmount, group.memberIds)
        : action.payload.splits
      if (!Array.isArray(splits) || splits.some(({ amount }) => !Number.isFinite(amount) || amount < 0)) return
      const splitTotal = splits.reduce((total, split) => total + Math.round(split.amount * 100), 0)
      if (splits.length !== group.memberIds.length
        || !group.memberIds.every((memberId) => splits.some((split) => split.memberId === memberId))
        || splitTotal !== Math.round(action.payload.totalAmount * 100)) return

      state.bills.unshift({ ...action.payload, splits, settled: false })
      updateGroupSettled(state, group.id)
    },
    deleteBill(state, action) {
      const bill = state.bills.find(({ id }) => id === action.payload)
      state.bills = state.bills.filter(({ id }) => id !== action.payload)
      if (bill) updateGroupSettled(state, bill.groupId)
    },
    settleUp(state, action) {
      const { groupId, fromId, toId, amount, id, date } = action.payload
      const debt = simplifyDebts(balancesForGroup(state, groupId), groupId)
        .find((entry) => entry.fromId === fromId && entry.toId === toId)
      if (fromId === toId || !Number.isFinite(amount) || amount <= 0 || !debt || amount > debt.amount) return
      state.settlements.unshift({ id, groupId, fromId, toId, amount, date })
      updateGroupSettled(state, groupId)
    },
    resetSplitBills() {
      return initialState
    },
  },
})

const selectSplitState = (state) => state.splitBillReducer
const selectFriends = (state) => state.splitBillReducer.friends
const selectGroups = (state) => state.splitBillReducer.groups
const selectBills = (state) => state.splitBillReducer.bills
const selectRequestedGroupId = (_, groupId) => groupId

function balancesForGroup(splitState, groupId) {
  const group = splitState.groups.find(({ id }) => id === groupId)
  if (!group) return []

  const memberIds = new Set(group.memberIds)
  splitState.bills.filter((bill) => bill.groupId === groupId).forEach((bill) => {
    bill.splits.forEach(({ memberId }) => memberIds.add(memberId))
    memberIds.add(bill.paidById)
  })
  splitState.settlements.filter((settlement) => settlement.groupId === groupId).forEach((settlement) => {
    memberIds.add(settlement.fromId)
    memberIds.add(settlement.toId)
  })

  const balances = new Map([...memberIds].map((id) => [id, 0]))
  splitState.bills.filter((bill) => bill.groupId === groupId).forEach((bill) => {
    balances.set(bill.paidById, (balances.get(bill.paidById) || 0) + bill.totalAmount)
    bill.splits.forEach(({ memberId, amount }) => {
      balances.set(memberId, (balances.get(memberId) || 0) - amount)
    })
  })
  splitState.settlements.filter((settlement) => settlement.groupId === groupId).forEach(({ fromId, toId, amount }) => {
    balances.set(fromId, (balances.get(fromId) || 0) + amount)
    balances.set(toId, (balances.get(toId) || 0) - amount)
  })
  return [...balances].map(([memberId, balance]) => ({ memberId, balance: Math.round(balance * 100) / 100 }))
}

function simplifyDebts(balances, groupId = null) {
  const debtors = balances.filter(({ balance }) => balance < -0.005).map(({ memberId, balance }) => ({ memberId, amount: Math.round(-balance * 100) }))
  const creditors = balances.filter(({ balance }) => balance > 0.005).map(({ memberId, balance }) => ({ memberId, amount: Math.round(balance * 100) }))
  const debts = []
  let debtorIndex = 0
  let creditorIndex = 0

  while (debtorIndex < debtors.length && creditorIndex < creditors.length) {
    const amount = Math.min(debtors[debtorIndex].amount, creditors[creditorIndex].amount)
    if (amount > 0) {
      debts.push({ fromId: debtors[debtorIndex].memberId, toId: creditors[creditorIndex].memberId, amount: amount / 100, groupId })
    }
    debtors[debtorIndex].amount -= amount
    creditors[creditorIndex].amount -= amount
    if (debtors[debtorIndex].amount === 0) debtorIndex += 1
    if (creditors[creditorIndex].amount === 0) creditorIndex += 1
  }
  return debts
}

export const selectGroupBalances = createSelector(
  [selectSplitState, selectRequestedGroupId],
  balancesForGroup,
)

export const selectGroupDebts = createSelector(
  [selectSplitState, selectRequestedGroupId],
  (splitState, groupId) => simplifyDebts(balancesForGroup(splitState, groupId), groupId),
)

export const selectGroupDebtsByGroupId = createSelector(
  [selectSplitState],
  (splitState) => Object.fromEntries(splitState.groups.map(({ id }) => (
    [id, simplifyDebts(balancesForGroup(splitState, id), id)]
  ))),
)

export const selectOverallBalances = createSelector(
  [selectSplitState],
  (splitState) => {
    const groupIds = new Set([
      ...splitState.groups.map(({ id }) => id),
      ...splitState.bills.map(({ groupId }) => groupId),
      ...splitState.settlements.map(({ groupId }) => groupId),
    ])
    const balances = new Map()
    groupIds.forEach((groupId) => {
      balancesForGroup(splitState, groupId).forEach(({ memberId, balance }) => {
        balances.set(memberId, (balances.get(memberId) || 0) + balance)
      })
    })
    return [...balances].map(([memberId, balance]) => ({ memberId, balance: Math.round(balance * 100) / 100 }))
  },
)

export const selectOverallDebts = createSelector(
  [selectOverallBalances],
  (balances) => simplifyDebts(balances),
)

export const selectOwedSummary = createSelector(
  [selectGroupDebtsByGroupId],
  (debtsByGroup) => {
    const amountsInCents = Object.values(debtsByGroup).flat().reduce((summary, debt) => ({
      owedToYou: summary.owedToYou + (debt.toId === 'you' ? Math.round(debt.amount * 100) : 0),
      youOwe: summary.youOwe + (debt.fromId === 'you' ? Math.round(debt.amount * 100) : 0),
    }), { owedToYou: 0, youOwe: 0 })
    return {
      owedToYou: amountsInCents.owedToYou / 100,
      youOwe: amountsInCents.youOwe / 100,
    }
  },
)

export const selectFriendName = (state, memberId) => selectFriends(state).find(({ id }) => id === memberId)?.name || 'Former member'
export const selectAllBills = createSelector([selectBills, selectGroups], (bills, groups) => (
  bills.map((bill) => ({ ...bill, groupName: groups.find(({ id }) => id === bill.groupId)?.name || 'Archived group' }))
))
export const selectSplitStateData = selectSplitState

export const {
  addFriend,
  removeFriend,
  createGroup,
  addBill,
  deleteBill,
  settleUp,
  resetSplitBills,
} = splitBillSlice.actions

export default splitBillSlice.reducer
