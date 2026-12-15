import { AlertTriangle, Package, Sparkles, TrendingDown } from 'lucide-react'
import { Link } from 'react-router-dom'
import StatCard from '../components/StatCard'
import { useApp } from '../context/useApp'
import { currency } from '../utils/helpers'

export default function InventoryDashboard() {
  const { products, recommendations, apiState, generateRecommendations } = useApp()
  const critical = products.filter((product) => product.status === 'Critical')
  const low = products.filter((product) => product.status === 'Low Stock')
  const excess = products.filter((product) => product.status === 'Excess Stock')
  const urgent = [...critical, ...low].slice(0, 6)
  const relevantRecommendations = recommendations.slice(0, 4)

  return (
    <div className="page">
      <div className="page-heading-row"><div><h2>Inventory Dashboard</h2><p>Stock health and replenishment priorities for your assigned store.</p></div><Link className="primary-button" to="/inventory">Manage Inventory</Link></div>
      {apiState !== 'connected' && <div className="panel portal-empty">Live inventory updates require an active backend connection.</div>}
      <div className="stats-grid">
        <StatCard title="Assigned Products" value={products.length} icon={Package} tone="blue" />
        <StatCard title="Critical Stock" value={critical.length} icon={AlertTriangle} tone="red" />
        <StatCard title="Low Stock" value={low.length} icon={TrendingDown} tone="amber" />
        <StatCard title="Excess Inventory" value={excess.length} icon={Package} tone="green" />
      </div>
      <div className="chart-grid main-charts">
        <section className="panel">
          <div className="panel-header"><div><h3>Replenishment alerts</h3><p>Items requiring timely stock attention</p></div></div>
          {urgent.length ? urgent.map((product) => (
            <div className="recommendation-mini" key={product.id}>
              <div className="mini-icon restock"><AlertTriangle size={16} /></div>
              <div><strong>{product.name}</strong><span>{product.stock} units · {product.status}</span></div>
              <Link className="text-button" to="/inventory">Review</Link>
            </div>
          )) : <div className="empty-state"><Package size={22} /><strong>Stock levels look healthy</strong><span>No low-stock products found for your store.</span></div>}
        </section>
        <section className="panel">
          <div className="panel-header"><div><h3>Inventory recommendations</h3><p>Actions based on current store stock</p></div><button className="text-button" onClick={generateRecommendations}><Sparkles size={14} />Refresh</button></div>
          {relevantRecommendations.length ? relevantRecommendations.map((item) => (
            <div className="recommendation-mini" key={item.id}>
              <div className={`mini-icon ${item.categoryLevel === 'Restock First' ? 'restock' : 'promote'}`}><Sparkles size={15} /></div>
              <div><strong>{item.name}</strong><span>{item.categoryLevel} · {item.objective}</span></div>
              {item.discount > 0 && <b>{item.discount}%</b>}
            </div>
          )) : <div className="empty-state"><Sparkles size={22} /><strong>No recommendations loaded</strong><span>Refresh after connecting to the backend.</span></div>}
        </section>
      </div>
      <section className="panel table-panel">
        <div className="panel-header"><div><h3>Store stock overview</h3><p>Showing only products assigned to your store</p></div><Link className="text-button" to="/inventory">View all inventory</Link></div>
        <div className="table-scroll"><table><thead><tr><th>Product</th><th>Category</th><th>Available stock</th><th>Demand</th><th>Stock value</th><th>Status</th></tr></thead>
          <tbody>{products.slice(0, 8).map((product) => <tr key={product.id}><td><strong>{product.name}</strong></td><td>{product.category}</td><td>{product.stock}</td><td>{product.demand}</td><td>{currency(product.stock * product.costPrice)}</td><td>{product.status}</td></tr>)}</tbody>
        </table></div>
      </section>
    </div>
  )
}
