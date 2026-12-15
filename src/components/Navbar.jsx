import { useState } from 'react'
import { Bell, CalendarDays, ChevronDown, LogOut, Menu, Search, Store } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/useAuth'
import { useApp } from '../context/useApp'
import { roleLabels } from '../utils/roles'

const dateLabel = new Intl.DateTimeFormat('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }).format(new Date())

export default function Navbar({ title, onMenu }) {
  const [notifications, setNotifications] = useState(false)
  const [profile, setProfile] = useState(false)
  const { user, logout } = useAuth()
  const { products, campaigns } = useApp()
  const navigate = useNavigate()
  const canViewCampaigns = ['admin', 'store_manager'].includes(user.role)
  const notices = [
    ...products.filter((product) => ['Critical', 'Low Stock'].includes(product.status)).slice(0, 2)
      .map((product) => ({ tone: 'red', text: `${product.name} is ${product.status.toLowerCase()}` })),
    ...products.filter((product) => product.status === 'Excess Stock').slice(0, 1)
      .map((product) => ({ tone: 'amber', text: `${product.name} has excess stock` })),
    ...(canViewCampaigns ? campaigns.filter((campaign) => campaign.status === 'Active').slice(0, 1)
      .map((campaign) => ({ tone: 'green', text: `${campaign.name} is active` })) : []),
  ].slice(0, 3)
  const initials = user.name.split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase()
  const storeLabel = user.role === 'admin' ? 'All stores' : user.store_id
  const handleLogout = async () => {
    try {
      await logout()
    } finally {
      navigate('/login', { replace: true })
    }
  }
  return (
    <header className="topbar">
      <div className="topbar-title">
        <button className="mobile-menu" onClick={onMenu} aria-label="Open navigation"><Menu size={20} /></button>
        <h1>{title}</h1>
      </div>
      <div className="topbar-actions">
        <label className="global-search"><Search size={16} /><input aria-label="Global search" placeholder="Search anything..." /></label>
        <div className="dropdown-wrap">
          <button className="icon-button notification-button" onClick={() => { setNotifications(!notifications); setProfile(false) }} aria-label="Notifications"><Bell size={18} />{notices.length > 0 && <span />}</button>
          {notifications && <div className="dropdown notification-menu"><div className="dropdown-head"><strong>Notifications</strong><span>{notices.length} new</span></div>{notices.length ? notices.map((notice, index) => <p key={`${notice.text}-${index}`}><span className={`notice-dot ${notice.tone}`} />{notice.text}</p>) : <p>No current alerts for your assigned scope.</p>}</div>}
        </div>
        <div className="topbar-filter"><CalendarDays size={16} /><span>{dateLabel}</span></div>
        <div className="topbar-filter store-filter"><Store size={16} /><span>{storeLabel}</span></div>
        <div className="dropdown-wrap">
          <button className="profile-button" onClick={() => { setProfile(!profile); setNotifications(false) }} aria-label="Open profile menu"><div className="avatar">{initials}</div><ChevronDown size={14} /></button>
          {profile && <div className="dropdown profile-menu"><strong>{user.name}</strong><span>{user.email}</span><hr /><div className="profile-role">{roleLabels[user.role]}</div><button onClick={handleLogout}><LogOut size={15} /> Log out</button></div>}
        </div>
      </div>
    </header>
  )
}
