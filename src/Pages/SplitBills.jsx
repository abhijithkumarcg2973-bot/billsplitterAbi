import { useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import Swal from 'sweetalert2'
import { addBill, addFriend, createGroup, deleteBill, removeFriend, selectAllBills, selectGroupDebtsByGroupId, settleUp } from '../redux/slices/splitBillSlice'
import { createId, currency, formatDate, getTodayLocal } from '../utils/formatters'

function SettlementCards({ group, friends, debts }) {
  const dispatch = useDispatch()
  const friendName = (id) => friends.find((friend) => friend.id === id)?.name || 'Former member'

  const confirmSettle = async (debt) => {
    const fromName = friendName(debt.fromId)
    const toName = friendName(debt.toId)
    const result = await Swal.fire({
      title: 'Record this payment?',
      text: `${fromName} pays ${toName} ${currency(debt.amount)}.`,
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: 'Settle up',
      confirmButtonColor: '#0d6efd',
    })
    if (result.isConfirmed) {
      dispatch(settleUp({ ...debt, id: createId(), date: getTodayLocal() }))
    }
  }

  return (
    <div className="settlement-group">
      <div className="d-flex justify-content-between align-items-center mb-2"><h3 className="h6 fw-bold mb-0">{group.name}</h3><span className="small text-secondary">{group.memberIds.length} members</span></div>
      {debts.length ? debts.map((debt) => (
        <div className="settlement-row" key={`${debt.fromId}-${debt.toId}`}>
          <div className="settlement-people"><strong>{friendName(debt.fromId)}</strong><span className="text-secondary">owes</span><strong>{friendName(debt.toId)}</strong></div>
          <div className="d-flex align-items-center gap-2"><strong>{currency(debt.amount)}</strong><button className="btn btn-sm btn-primary" type="button" onClick={() => confirmSettle(debt)}>Settle up</button></div>
        </div>
      )) : <p className="text-secondary small mb-0 py-2">All settled up in this group.</p>}
    </div>
  )
}

function SplitBills() {
  const dispatch = useDispatch()
  const friends = useSelector((state) => state.splitBillReducer.friends)
  const groups = useSelector((state) => state.splitBillReducer.groups)
  const bills = useSelector(selectAllBills)
  const debtsByGroup = useSelector(selectGroupDebtsByGroupId)
  const billFriendName = (memberId) => friends.find((friend) => friend.id === memberId)?.name || 'Former member'

  const [friendNameInput, setFriendNameInput] = useState('')
  const [friendError, setFriendError] = useState('')
  const [groupName, setGroupName] = useState('')
  const [groupMembers, setGroupMembers] = useState([])
  const [groupError, setGroupError] = useState('')
  const [selectedGroupId, setSelectedGroupId] = useState(groups[0]?.id || '')
  const [billForm, setBillForm] = useState({ title: '', totalAmount: '', paidById: 'you', splitType: 'equal', date: getTodayLocal() })
  const [exactAmounts, setExactAmounts] = useState({})
  const [billError, setBillError] = useState('')

  const billableGroups = groups.filter((group) => group.memberIds.length >= 2)
  const activeGroup = billableGroups.find(({ id }) => id === selectedGroupId) || billableGroups[0]
  const groupFriends = activeGroup ? activeGroup.memberIds.map((id) => friends.find((friend) => friend.id === id) || { id, name: 'Former member' }) : []
  const totalAmount = Number(billForm.totalAmount)
  const exactSplits = groupFriends.map(({ id }) => {
    const rawAmount = exactAmounts[id] ?? ''
    return { memberId: id, amount: rawAmount === '' ? 0 : Number(rawAmount) }
  })
  const exactSplitsValid = exactSplits.every(({ amount }) => Number.isFinite(amount) && amount >= 0)
  const exactTotal = exactSplits.reduce((total, split) => (
    total + (Number.isFinite(split.amount) ? Math.round(split.amount * 100) : 0)
  ), 0)
  const targetCents = Math.round((Number(billForm.totalAmount) || 0) * 100)

  const submitFriend = (event) => {
    event.preventDefault()
    const name = friendNameInput.trim()
    if (!name || friends.some((friend) => friend.name.toLowerCase() === name.toLowerCase())) {
      setFriendError(name ? 'A friend with this name already exists.' : 'Enter a friend name.')
      return
    }
    dispatch(addFriend({ id: createId(), name }))
    setFriendNameInput('')
    setFriendError('')
  }

  const submitGroup = (event) => {
    event.preventDefault()
    const name = groupName.trim()
    const memberIds = ['you', ...groupMembers]
    if (!name || memberIds.length < 2) {
      setGroupError('Enter a group name and select at least one friend.')
      return
    }
    const id = createId()
    dispatch(createGroup({ id, name, memberIds }))
    setSelectedGroupId(id)
    setGroupName('')
    setGroupMembers([])
    setGroupError('')
  }

  const toggleGroupMember = (id) => {
    setGroupMembers((members) => members.includes(id) ? members.filter((memberId) => memberId !== id) : [...members, id])
  }

  const submitBill = (event) => {
    event.preventDefault()
    const amount = Number(billForm.totalAmount)
    if (!activeGroup || !billForm.title.trim() || !Number.isFinite(amount) || amount <= 0 || !billForm.date || !groupFriends.some(({ id }) => id === billForm.paidById)) {
      setBillError('Choose a group and payer, then enter a description, valid amount, and date.')
      return
    }
    let splits
    if (billForm.splitType === 'exact') {
      if (!exactSplitsValid) {
        setBillError('Each split amount must be a valid number greater than or equal to zero.')
        return
      }
      if (exactTotal !== targetCents) {
        setBillError('Exact member amounts must add up to the total bill amount.')
        return
      }
      splits = exactSplits.map((split) => ({ ...split, amount: Math.round(split.amount * 100) / 100 }))
    }
    dispatch(addBill({
      id: createId(),
      groupId: activeGroup.id,
      title: billForm.title.trim(),
      totalAmount: Math.round(amount * 100) / 100,
      paidById: billForm.paidById,
      splitType: billForm.splitType,
      splits,
      date: billForm.date,
    }))
    setBillForm((current) => ({ ...current, title: '', totalAmount: '' }))
    setExactAmounts({})
    setBillError('')
  }

  const confirmDeleteBill = async (bill) => {
    const result = await Swal.fire({
      title: 'Delete this shared bill?',
      text: `${bill.title} · ${currency(bill.totalAmount)}`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Delete bill',
      confirmButtonColor: '#dc3545',
    })
    if (result.isConfirmed) dispatch(deleteBill(bill.id))
  }

  const confirmRemoveFriend = async (friend) => {
    const result = await Swal.fire({
      title: `Remove ${friend.name}?`,
      text: 'They will be removed from active groups. Existing bill history will be kept.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Remove friend',
      confirmButtonColor: '#dc3545',
    })
    if (result.isConfirmed) dispatch(removeFriend(friend.id))
  }

  return (
    <main className="container app-content">
      <div className="page-heading mb-4">
        <h1 className="display-6 fw-bold mb-1">Split Bills</h1>
      </div>

      <section className="row g-4 mb-4">
        <div className="col-12 col-lg-5">
          <div className="card h-100 p-3">
            <h2 className="h5 fw-bold mb-3">Friends</h2>
            <form className="d-flex gap-2 mb-3" onSubmit={submitFriend}>
              <label className="visually-hidden" htmlFor="friend-name">Friend name</label>
              <input id="friend-name" className="form-control" value={friendNameInput} onChange={(event) => setFriendNameInput(event.target.value)} placeholder="Add a friend" />
              <button className="btn btn-primary flex-shrink-0" type="submit">Add friend</button>
            </form>
            {friendError && <p className="text-danger small mt-n2" role="alert">{friendError}</p>}
            <div className="friend-list">{friends.map((friend) => (
              <div className="friend-row" key={friend.id}>
                <span className="friend-avatar rounded-circle bg-light text-secondary">{friend.name.slice(0, 1).toUpperCase()}</span>
                <span className="fw-semibold flex-grow-1">{friend.name}{friend.id === 'you' && <span className="badge text-bg-light ms-2">You</span>}</span>
                {friend.id !== 'you' && <button className="btn btn-sm btn-link text-danger text-decoration-none" type="button" onClick={() => confirmRemoveFriend(friend)}>Remove</button>}
              </div>
            ))}</div>
          </div>
        </div>

        <div className="col-12 col-lg-7">
          <div className="card h-100 p-3">
            <h2 className="h5 fw-bold mb-3">Create a group</h2>
            <form onSubmit={submitGroup}>
              <label className="form-label" htmlFor="group-name">Group name</label>
              <input id="group-name" className="form-control mb-3" value={groupName} onChange={(event) => setGroupName(event.target.value)} placeholder="e.g. Apartment or Summer trip" />
              <p className="form-label mb-2">Choose members <span className="text-secondary">(You are included)</span></p>
              {friends.filter(({ id }) => id !== 'you').length ? <div className="d-flex flex-wrap gap-2 mb-3">{friends.filter(({ id }) => id !== 'you').map((friend) => (
                <label className="form-check form-check-inline d-inline-flex align-items-center gap-2 mb-2" key={friend.id}>
                  <input className="form-check-input mt-0" type="checkbox" checked={groupMembers.includes(friend.id)} onChange={() => toggleGroupMember(friend.id)} />
                  <span>{friend.name}</span>
                </label>
              ))}</div> : <p className="small text-secondary">Add a friend before creating a group.</p>}
              {groupError && <p className="text-danger small" role="alert">{groupError}</p>}
              <button type="submit" className="btn btn-outline-primary">Create group</button>
            </form>
          </div>
        </div>
      </section>

      <section className="card p-3 mb-4">
        <div className="d-flex justify-content-between flex-wrap gap-2 align-items-start mb-3">
          <div><h2 className="h5 fw-bold mb-1">Add a shared bill</h2><p className="text-secondary small mb-0">Choose how the bill should be divided among group members.</p></div>
        </div>
        {billableGroups.length ? <form onSubmit={submitBill}>
          <div className="row g-3">
            <div className="col-12 col-md-4"><label className="form-label" htmlFor="bill-group">Group</label><select id="bill-group" className="form-select" value={activeGroup?.id || ''} onChange={(event) => {
              const nextGroup = billableGroups.find(({ id }) => id === event.target.value)
              setSelectedGroupId(event.target.value)
              setBillForm((current) => ({ ...current, paidById: nextGroup.memberIds.includes('you') ? 'you' : nextGroup.memberIds[0] }))
              setExactAmounts({})
              setBillError('')
            }}>{billableGroups.map((group) => <option value={group.id} key={group.id}>{group.name}</option>)}</select></div>
            <div className="col-12 col-md-4"><label className="form-label" htmlFor="bill-title">Description</label><input id="bill-title" className="form-control" value={billForm.title} onChange={(event) => setBillForm((current) => ({ ...current, title: event.target.value }))} placeholder="e.g. Dinner" /></div>
            <div className="col-6 col-md-2"><label className="form-label" htmlFor="bill-amount">Total amount</label><div className="input-group"><span className="input-group-text">$</span><input id="bill-amount" className="form-control" type="number" min="0.01" step="0.01" value={billForm.totalAmount} onChange={(event) => setBillForm((current) => ({ ...current, totalAmount: event.target.value }))} /></div></div>
            <div className="col-6 col-md-2"><label className="form-label" htmlFor="bill-date">Date</label><input id="bill-date" className="form-control" type="date" value={billForm.date} onChange={(event) => setBillForm((current) => ({ ...current, date: event.target.value }))} /></div>
            <div className="col-12 col-md-4"><label className="form-label" htmlFor="bill-payer">Paid by</label><select id="bill-payer" className="form-select" value={billForm.paidById} onChange={(event) => setBillForm((current) => ({ ...current, paidById: event.target.value }))}>{groupFriends.map((friend) => <option value={friend.id} key={friend.id}>{friend.name}</option>)}</select></div>
            <div className="col-12 col-md-4"><label className="form-label" htmlFor="bill-split-mode">Split mode</label><select id="bill-split-mode" className="form-select" value={billForm.splitType} onChange={(event) => { setBillForm((current) => ({ ...current, splitType: event.target.value })); setBillError('') }}><option value="equal">Split equally</option><option value="exact">Enter exact amounts</option></select></div>
            <div className="col-12 col-md-4 d-flex align-items-end"><button className="btn btn-primary w-100" type="submit">Add shared bill</button></div>
            {billForm.splitType === 'equal' && activeGroup && <div className="col-12"><p className="small text-secondary mb-0">{currency(Number.isFinite(totalAmount) && totalAmount > 0 ? totalAmount / groupFriends.length : 0)} per person · split between {groupFriends.length} members</p></div>}
            {billForm.splitType === 'exact' && activeGroup && <div className="col-12"><div className="border rounded p-3"><p className="small fw-semibold mb-2">Amount per member <span className="text-secondary fw-normal">({currency(exactTotal / 100)} of {currency(targetCents / 100)} assigned)</span></p><div className="row g-2">{groupFriends.map((friend) => <div className="col-12 col-sm-6 col-lg-3" key={friend.id}><label className="form-label small" htmlFor={`split-${friend.id}`}>{friend.name}</label><div className="input-group input-group-sm"><span className="input-group-text">$</span><input id={`split-${friend.id}`} className="form-control" type="number" min="0" step="0.01" value={exactAmounts[friend.id] ?? ''} onChange={(event) => setExactAmounts((current) => ({ ...current, [friend.id]: event.target.value }))} /></div></div>)}</div></div></div>}
          </div>
          {groups.some((group) => group.memberIds.length < 2) && <p className="small text-warning-emphasis mt-3 mb-0">Groups with fewer than two active members can’t accept new bills. Add a friend to use them again.</p>}
          {billError && <p className="text-danger small mt-3 mb-0" role="alert">{billError}</p>}
        </form> : <div className="alert alert-secondary mb-0">No groups have at least two active members. Add a friend to a group or create a new group before adding bills.</div>}
      </section>

      <section className="card p-3 mb-4">
        <div className="mb-3"><h2 className="h5 fw-bold mb-1">Who owes whom</h2><p className="text-secondary small mb-0">Suggested payments net balances across bills in each group.</p></div>
        {groups.length ? <div className="settlement-list">{groups.map((group) => <SettlementCards key={group.id} group={group} friends={friends} debts={debtsByGroup[group.id] || []} />)}</div> : <div className="text-secondary">No groups yet.</div>}
      </section>

      <section className="card p-3 mb-5">
        <div className="d-flex justify-content-between align-items-center mb-3"><div><h2 className="h5 fw-bold mb-1">Shared bill history</h2><p className="text-secondary small mb-0">{bills.length} bill{bills.length === 1 ? '' : 's'} recorded</p></div></div>
        {bills.length ? <div className="table-responsive"><table className="table align-middle mb-0">
          <thead><tr><th>Bill</th><th>Group</th><th>Paid by</th><th>Date</th><th>Split</th><th className="text-end">Total</th><th /></tr></thead>
          <tbody>{bills.map((bill) => <tr key={bill.id}>
            <td className="fw-semibold">{bill.title}</td><td>{bill.groupName}</td><td>{billFriendName(bill.paidById)}</td><td>{formatDate(bill.date)}</td><td><span className="badge text-bg-light">{bill.splitType === 'equal' ? 'Equal' : 'Exact'} · {bill.splits.length}</span></td><td className="text-end fw-semibold">{currency(bill.totalAmount)}</td><td className="text-end"><button className="btn btn-sm btn-outline-danger" type="button" onClick={() => confirmDeleteBill(bill)}>Delete</button></td>
          </tr>)}</tbody>
        </table></div> : <div className="text-center text-secondary border rounded p-5"><h3 className="h6 fw-bold">No shared bills yet</h3><p className="mb-0">Add a bill above to start.</p></div>}
      </section>
    </main>
  )
}

export default SplitBills
