import { useCallback, useEffect, useState } from 'react'
import { Plus, Shield, Users as UsersIcon } from 'lucide-react'
import { api, getApiError } from '../api/client'
import { useApp } from '../context/useApp'
import { roles, roleLabels } from '../utils/roles'

const emptyForm = { name: '', email: '', password: '', role: 'inventory_staff', store_id: 'Bengaluru', customer_id: '' }

export default function Users() {
  const { toast } = useApp()
  const [users, setUsers] = useState([])
  const [form, setForm] = useState(emptyForm)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const loadUsers = useCallback(async () => {
    try {
      setUsers(await api.users())
      setError('')
    } catch (requestError) {
      setError(getApiError(requestError))
    }
  }, [])

  useEffect(() => {
    let active = true
    api.users()
      .then((items) => {
        if (active) setUsers(items)
      })
      .catch((requestError) => {
        if (active) setError(getApiError(requestError))
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => { active = false }
  }, [])

  const create = async (event) => {
    event.preventDefault()
    setSaving(true)
    setError('')
    const payload = {
      ...form,
      store_id: ['store_manager', 'inventory_staff'].includes(form.role) ? form.store_id : null,
      customer_id: form.role === 'customer' ? form.customer_id.trim() : null,
    }
    try {
      await api.createUser(payload)
      setForm(emptyForm)
      await loadUsers()
      toast('User created successfully')
    } catch (requestError) {
      const message = getApiError(requestError)
      setError(message)
      toast(message, 'warning')
    } finally {
      setSaving(false)
    }
  }

  const changeRole = async (user, role) => {
    const store_id = ['store_manager', 'inventory_staff'].includes(role) ? (user.store_id || 'Bengaluru') : null
    const customer_id = role === 'customer' ? user.customer_id : null
    if (role === 'customer' && !customer_id) {
      setError(`Assign a customer profile ID to ${user.name} before changing this account to Customer.`)
      return
    }
    try {
      const updated = await api.updateUserRole(user.id, { role, store_id, customer_id })
      setUsers((current) => current.map((item) => item.id === updated.id ? updated : item))
      toast(`${user.name}'s role updated`)
    } catch (requestError) {
      setError(getApiError(requestError))
    }
  }

  return (
    <div className="page">
      <div className="page-heading-row"><div><h2>User & Role Management</h2><p>Create accounts and assign least-privilege access to SmartPromo.</p></div></div>
      <section className="panel">
        <div className="panel-header"><div><h3><Shield size={15} /> Add a user</h3><p>Passwords are hashed by the backend and never returned by the API.</p></div></div>
        <form className="users-form" onSubmit={create}>
          <label>Full name<input required minLength="2" maxLength="160" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} /></label>
          <label>Email address<input required type="email" maxLength="254" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} /></label>
          <label>Temporary password<input required type="password" minLength="12" maxLength="128" value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} /></label>
          <label>Role<select value={form.role} onChange={(event) => setForm({ ...form, role: event.target.value })}>{roles.map((role) => <option key={role.value} value={role.value}>{role.label}</option>)}</select></label>
          {['store_manager', 'inventory_staff'].includes(form.role) && <label>Assigned store / region<input required value={form.store_id} onChange={(event) => setForm({ ...form, store_id: event.target.value })} /></label>}
          {form.role === 'customer' && <label>Customer profile ID<input required placeholder="e.g. CUS-1049" value={form.customer_id} onChange={(event) => setForm({ ...form, customer_id: event.target.value })} /></label>}
          <button className="primary-button" type="submit" disabled={saving}><Plus size={15} />{saving ? 'Creating…' : 'Create user'}</button>
          {error && <div className="inline-field-error" role="alert">{error}</div>}
        </form>
      </section>
      <section className="panel table-panel users-table-panel">
        <div className="panel-header"><div><h3><UsersIcon size={15} /> Team accounts</h3><p>Role changes apply immediately to protected API access.</p></div></div>
        {loading ? <div className="empty-state" role="status">Loading user accounts…</div> : (
          <div className="table-scroll"><table><thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Store / customer</th><th>Access</th></tr></thead>
            <tbody>{users.map((user) => <UserRow key={user.id} user={user} onChange={changeRole} />)}</tbody>
          </table></div>
        )}
      </section>
    </div>
  )
}

function UserRow({ user, onChange }) {
  const [role, setRole] = useState(user.role)
  return (
    <tr>
      <td><strong>{user.name}</strong></td><td>{user.email}</td>
      <td><select aria-label={`Role for ${user.name}`} value={role} onChange={(event) => setRole(event.target.value)}>{roles.map((item) => <option key={item.value} value={item.value}>{roleLabels[item.value]}</option>)}</select></td>
      <td>{user.store_id || user.customer_id || 'All stores'}</td>
      <td><button className="text-button" onClick={() => onChange(user, role)} disabled={role === user.role}>Save role</button></td>
    </tr>
  )
}
