import { NavLink } from 'react-router-dom'
import { LayoutDashboard, Package, Users, Sparkles, TrendingUp, Megaphone, Settings, CircleHelp, ChevronsLeft, Shield } from 'lucide-react'
import { useAuth } from '../context/useAuth'
import { roleLabels } from '../utils/roles'

const itemsByRole = {
  admin: [
    ['Dashboard', '/', LayoutDashboard],
    ['Inventory Management', '/inventory', Package],
    ['Customer Insights', '/customers', Users],
    ['AI Recommendations', '/recommendations', Sparkles],
    ['Demand Forecasting', '/forecasting', TrendingUp],
    ['Campaign Planner', '/campaigns', Megaphone],
    ['User Management', '/users', Shield],
  ],
  store_manager: [
    ['Dashboard', '/', LayoutDashboard],
    ['Inventory Management', '/inventory', Package],
    ['AI Recommendations', '/recommendations', Sparkles],
    ['Demand Forecasting', '/forecasting', TrendingUp],
    ['Campaign Planner', '/campaigns', Megaphone],
  ],
  inventory_staff: [
    ['Inventory Dashboard', '/inventory-dashboard', LayoutDashboard],
    ['Inventory Management', '/inventory', Package],
    ['AI Recommendations', '/recommendations', Sparkles],
  ],
}

export default function Sidebar({ collapsed, setCollapsed, mobileOpen, setMobileOpen }) {
  const { user } = useAuth()
  const items = itemsByRole[user.role] || []
  const initials = user.name.split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase()
  return (
    <>
      {mobileOpen && <button className="sidebar-overlay" aria-label="Close navigation" onClick={() => setMobileOpen(false)} />}
      <aside className={`sidebar ${collapsed ? 'collapsed' : ''} ${mobileOpen ? 'mobile-open' : ''}`}>
        <div className="brand">
          <div className="brand-mark"><Sparkles size={19} /></div>
          {!collapsed && <div><strong>SmartPromo AI</strong><span>Intelligent Retail Decisions</span></div>}
        </div>
        <nav className="side-nav">
          {items.map(([label, path, Icon]) => (
            <NavLink key={path} to={path} end={path === '/'} onClick={() => setMobileOpen(false)} className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`} title={collapsed ? label : undefined}>
              <Icon size={19} /><span>{label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="side-bottom">
          <div className="nav-item nav-item-static" aria-disabled="true"><Settings size={19} /><span>Settings</span></div>
          <div className="nav-item nav-item-static" aria-disabled="true"><CircleHelp size={19} /><span>Help & Support</span></div>
          <div className="side-profile">
            <div className="avatar">{initials}</div>
              {!collapsed && <div><strong>{user.name}</strong><span>{roleLabels[user.role]}</span></div>}
          </div>
        </div>
        <button className="collapse-button" onClick={() => setCollapsed(!collapsed)} aria-label="Collapse sidebar"><ChevronsLeft size={16} /></button>
      </aside>
    </>
  )
}
