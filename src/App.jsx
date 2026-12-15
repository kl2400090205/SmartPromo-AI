import { lazy, Suspense, useEffect, useState } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import Sidebar from './components/Sidebar'
import Navbar from './components/Navbar'
import Toast from './components/Toast'
import { AppProvider } from './context/AppContext'
import { useApp } from './context/useApp'
import { AuthProvider } from './context/AuthContext.jsx'
import { useAuth } from './context/useAuth'
import { homeForRole } from './utils/roles'
import Login from './pages/Login'
import CustomerDashboard from './pages/CustomerDashboard'
const Dashboard = lazy(() => import('./pages/Dashboard'))
const Inventory = lazy(() => import('./pages/Inventory'))
const Customers = lazy(() => import('./pages/Customers'))
const Recommendations = lazy(() => import('./pages/Recommendations'))
const Forecasting = lazy(() => import('./pages/Forecasting'))
const Campaigns = lazy(() => import('./pages/Campaigns'))
const InventoryDashboard = lazy(() => import('./pages/InventoryDashboard'))
const Users = lazy(() => import('./pages/Users'))

const titles = {
  '/': 'Dashboard',
  '/inventory-dashboard': 'Inventory Dashboard',
  '/inventory': 'Inventory Management',
  '/customers': 'Customer Insights',
  '/recommendations': 'AI Recommendations',
  '/forecasting': 'Demand Forecasting',
  '/campaigns': 'Campaign Planner',
  '/users': 'User Management',
}

function Shell() {
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const location = useLocation()
  const { user } = useAuth()
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [location.pathname])

  return (
    <div className={`app-shell ${collapsed ? 'sidebar-collapsed' : ''}`}>
      <Sidebar collapsed={collapsed} setCollapsed={setCollapsed} mobileOpen={mobileOpen} setMobileOpen={setMobileOpen} />
      <div className="main-shell">
        <Navbar title={titles[location.pathname] || 'Dashboard'} onMenu={() => setMobileOpen(true)} />
        <BackendStatus />
        <main className="main-content">
          <Suspense fallback={<div className="panel page-loading">Loading page…</div>}>
            <Routes>
              <Route path="/" element={<RoleRoute roles={['admin', 'store_manager']}><Dashboard /></RoleRoute>} />
              <Route path="/inventory-dashboard" element={<RoleRoute roles={['inventory_staff']}><InventoryDashboard /></RoleRoute>} />
              <Route path="/inventory" element={<RoleRoute roles={['admin', 'store_manager', 'inventory_staff']}><Inventory /></RoleRoute>} />
              <Route path="/customers" element={<RoleRoute roles={['admin']}><Customers /></RoleRoute>} />
              <Route path="/recommendations" element={<RoleRoute roles={['admin', 'store_manager', 'inventory_staff']}><Recommendations /></RoleRoute>} />
              <Route path="/forecasting" element={<RoleRoute roles={['admin', 'store_manager']}><Forecasting /></RoleRoute>} />
              <Route path="/campaigns" element={<RoleRoute roles={['admin', 'store_manager']}><Campaigns /></RoleRoute>} />
              <Route path="/users" element={<RoleRoute roles={['admin']}><Users /></RoleRoute>} />
              <Route path="*" element={<Navigate to={homeForRole(user.role)} replace />} />
            </Routes>
          </Suspense>
        </main>
      </div>
      <Toast />
    </div>
  )
}

function BackendStatus() {
  const { apiState, apiError, loadBackendData } = useApp()
  const { user } = useAuth()
  if (apiState === 'connected') return <div className="backend-status connected"><span />Live backend connected · API data is being used</div>
  if (apiState === 'connecting') return <div className="backend-status connecting"><span />Connecting to SmartPromo API…</div>
  return (
    <div className={`backend-status ${apiState}`}>
      <span />
      {apiState === 'partial' ? 'Some API data could not be loaded.' : user.role === 'admin' ? 'Backend unavailable — showing in-memory demo data.' : 'Backend unavailable — assigned store data is not available.'}
      {apiError && <small>{apiError}</small>}
      <button onClick={loadBackendData}>Retry connection</button>
    </div>
  )
}

function RoleRoute({ roles, children }) {
  const { user } = useAuth()
  return roles.includes(user.role) ? children : <Navigate to={homeForRole(user.role)} replace />
}

function ProtectedApp() {
  const { user, loading } = useAuth()
  const location = useLocation()
  if (loading) return <div className="auth-loading" role="status">Checking your session…</div>
  if (!user) return <Navigate to="/login" state={{ from: location }} replace />
  if (user.role === 'customer') {
    return location.pathname === '/customer'
      ? <CustomerDashboard />
      : <Navigate to="/customer" replace />
  }
  return <AppProvider user={user}><Shell /></AppProvider>
}

export default function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="*" element={<ProtectedApp />} />
      </Routes>
    </AuthProvider>
  )
}
