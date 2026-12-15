import { useEffect, useState } from 'react'
import { LogOut, Sparkles } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { api, getApiError } from '../api/client'
import { useAuth } from '../context/useAuth'
import { roleLabels } from '../utils/roles'

export default function CustomerDashboard() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    api.customerDashboard()
      .then((response) => {
        if (active) setData(response)
      })
      .catch((requestError) => {
        if (active) setError(getApiError(requestError))
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => { active = false }
  }, [])

  const handleLogout = async () => {
    await logout()
    navigate('/login', { replace: true })
  }

  const profile = data?.profile
  const initials = user?.name?.split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase() || 'CU'

  return (
    <div className="customer-portal">
      <header className="customer-portal-header">
        <div className="auth-brand">
          <div className="auth-brand-mark"><Sparkles size={19} /></div>
          <div><strong>SmartPromo AI</strong><span>Personalized offers</span></div>
        </div>
        <div className="customer-portal-actions">
          <div className="customer-portal-profile">
            <div className="avatar">{initials}</div>
            <div><strong>{user?.name}</strong><span>{roleLabels[user?.role]}</span></div>
          </div>
          <button type="button" className="secondary-button" onClick={handleLogout}><LogOut size={15} />Log out</button>
        </div>
      </header>
      <main className="customer-portal-body">
        <section className="customer-hero">
          <small>YOUR SMARTPROMO SPACE</small>
          <h1>Welcome, {user?.name?.split(' ')[0]}</h1>
          <p>Offers and product picks tailored to your shopping preferences.</p>
        </section>
        {loading && <div className="panel portal-empty" role="status">Loading your personalized offers…</div>}
        {error && <div className="auth-error" role="alert">{error}</div>}
        {!loading && data && (
          <div className="customer-portal-grid">
            <section className="customer-portal-card">
              <h2>Offers picked for you</h2>
              <div className="offer-list">
                {data.offers.length ? data.offers.map((offer) => (
                  <article className="offer-item" key={offer.id}>
                    <div><strong>{offer.name}</strong><span>{offer.product_name} · {offer.category}</span></div>
                    <div className="offer-discount">{offer.discount_pct}% off</div>
                  </article>
                )) : <p className="portal-empty">No active offers match your preferences right now. Check back soon.</p>}
              </div>
              <h2 className="portal-subheading">Recommended products</h2>
              <div className="customer-product-list">
                {data.recommended_products.length ? data.recommended_products.map((product) => (
                  <article className="customer-product-item" key={product.id}>
                    <div><strong>{product.name}</strong><span>{product.category} · In stock</span></div>
                    <strong>₹{Number(product.price).toLocaleString('en-IN')}</strong>
                  </article>
                )) : <p className="portal-empty">No products in your preferred category are currently available.</p>}
              </div>
            </section>
            <section className="customer-portal-card">
              <h2>Your profile & preferences</h2>
              {profile && <div className="customer-profile-grid">
                <div><span>Customer segment</span><strong>{profile.segment}</strong></div>
                <div><span>Preferred category</span><strong>{profile.preferred_category}</strong></div>
                <div><span>Home region</span><strong>{profile.region}</strong></div>
                <div><span>Completed purchases</span><strong>{profile.total_purchases}</strong></div>
                <div><span>Average order value</span><strong>₹{Number(profile.avg_spending).toLocaleString('en-IN')}</strong></div>
                <div><span>Purchase frequency</span><strong>{profile.purchase_frequency} / month</strong></div>
              </div>}
            </section>
          </div>
        )}
      </main>
    </div>
  )
}
