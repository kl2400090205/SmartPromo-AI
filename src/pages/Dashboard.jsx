import { Package, Users, IndianRupee, TriangleAlert, Boxes, Megaphone, Sparkles, ArrowRight, ShoppingBag } from 'lucide-react'
import { Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, PieChart, Pie, Cell, ComposedChart, Line } from 'recharts'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import StatCard from '../components/StatCard'
import { useApp } from '../context/useApp'
import { useAuth } from '../context/useAuth'
import { analytics } from '../data/sampleData'
import { currency } from '../utils/helpers'

const PIE_COLORS = ['#183b66', '#22a06b', '#f59e0b', '#7c6ee6', '#94a3b8']

export default function Dashboard() {
  const { products, campaigns, dashboard, recommendations, generateRecommendations, refreshDashboard } = useApp()
  const { user } = useAuth()
  const navigate = useNavigate()
  const showDemoFallback = user.role === 'admin'
  const [salesPeriod, setSalesPeriod] = useState('6')
  const excess = products.filter((p) => p.status === 'Excess Stock').length
  const low = products.filter((p) => p.status === 'Low Stock' || p.status === 'Critical').length
  const sales = dashboard?.sales || (showDemoFallback ? analytics.sales : [])
  const inventory = dashboard?.inventory || (showDemoFallback ? [{ value: 1177 }, { value: 28 }, { value: 45 }] : [])
  const inventoryLabels = dashboard?.inventoryPercentages || (showDemoFallback ? ['94.2%', '2.2%', '3.6%'] : ['0%', '0%', '0%'])
  const topProducts = dashboard?.topProducts || (showDemoFallback ? analytics.topProducts : [])
  const customerSegments = dashboard?.segments || (showDemoFallback ? analytics.segments : [])
  const totalProducts = dashboard?.total_products ?? (showDemoFallback ? 1250 : products.length)
  const totalCustomers = dashboard?.total_customers ?? (showDemoFallback ? 8450 : 0)
  const monthlyRevenue = dashboard ? currency(dashboard.monthly_revenue, true) : showDemoFallback ? '₹12.45L' : '₹0'
  const activeCampaigns = dashboard?.active_campaigns ?? campaigns.filter((campaign) => campaign.status === 'Active').length
  const generate = async () => {
    const result = await generateRecommendations()
    if (result) navigate('/recommendations')
  }

  return (
    <div className="page dashboard-page">
      <div className="page-heading-row">
        <div><h2>Good Morning, {user.name}</h2><p>{user.role === 'admin' ? 'Here is your overall business performance.' : 'Here is your assigned store performance overview.'}</p></div>
        <button className="primary-button" onClick={generate}><Sparkles size={16} />Generate AI Insights</button>
      </div>

      <div className="stats-grid dashboard-stats">
        <StatCard title="Total Products" value={totalProducts.toLocaleString('en-IN')} change={dashboard ? 'Live data' : '+8.4%'} icon={Package} tone="blue" />
        <StatCard title="Total Customers" value={totalCustomers.toLocaleString('en-IN')} change={dashboard ? 'Live data' : '+12.2%'} icon={Users} tone="purple" />
        <StatCard title="Monthly Revenue" value={monthlyRevenue} change={dashboard ? 'Live data' : '+10.8%'} icon={IndianRupee} tone="green" />
        <StatCard title="Low Stock Products" value={low} change="+3.1%" icon={TriangleAlert} tone="amber" negative />
        <StatCard title="Excess Inventory" value={excess} change="-5.6%" icon={Boxes} tone="red" />
        <StatCard title="Active Campaigns" value={activeCampaigns} change={dashboard ? 'Live data' : '+18.0%'} icon={Megaphone} tone="teal" />
      </div>

      <div className="chart-grid main-charts">
        <article className="panel sales-panel">
          <div className="panel-header"><div><h3>Sales Performance</h3><p>Revenue and order volume</p></div><select aria-label="Sales period" value={salesPeriod} onChange={(event) => { const months = event.target.value; setSalesPeriod(months); refreshDashboard(Number(months)) }}><option value="6">Last 6 months</option><option value="12">Last 12 months</option></select></div>
          <div className="chart-legend"><span><i className="legend-blue" />Revenue (₹ lakh)</span><span><i className="legend-green" />Orders</span></div>
          <div className="chart-height"><ResponsiveContainer width="100%" height="100%"><ComposedChart data={sales} margin={{ left: -15, right: 8 }}><defs><linearGradient id="revenue" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#183b66" stopOpacity={0.18}/><stop offset="95%" stopColor="#183b66" stopOpacity={0}/></linearGradient></defs><CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#edf2f7"/><XAxis dataKey="month" axisLine={false} tickLine={false} fontSize={12}/><YAxis yAxisId="revenue" axisLine={false} tickLine={false} fontSize={12}/><YAxis yAxisId="orders" orientation="right" hide/><Tooltip formatter={(v, n) => n === 'revenue' ? [`₹${v.toFixed(2)}L`, 'Revenue'] : [v, 'Orders']}/><Area yAxisId="revenue" type="monotone" dataKey="revenue" stroke="#183b66" strokeWidth={2.5} fill="url(#revenue)"/><Line yAxisId="orders" type="monotone" dataKey="orders" stroke="#22a06b" strokeWidth={2} dot={false} /></ComposedChart></ResponsiveContainer></div>
        </article>
        <article className="panel">
          <div className="panel-header"><div><h3>Inventory Distribution</h3><p>Stock health overview</p></div></div>
          <div className="inventory-donut">
            <div className="donut-wrap"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={inventory} innerRadius={58} outerRadius={78} dataKey="value" stroke="none"><Cell fill="#22a06b"/><Cell fill="#f59e0b"/><Cell fill="#183b66"/></Pie></PieChart></ResponsiveContainer><div className="donut-center"><strong>{totalProducts.toLocaleString('en-IN')}</strong><span>Products</span></div></div>
            <div className="donut-legend"><p><i className="green" /><span>Healthy stock</span><strong>{inventoryLabels[0]}</strong></p><p><i className="amber" /><span>Low stock</span><strong>{inventoryLabels[1]}</strong></p><p><i className="blue" /><span>Excess stock</span><strong>{inventoryLabels[2]}</strong></p></div>
          </div>
        </article>
      </div>

      <div className="chart-grid secondary-charts">
        <article className="panel"><div className="panel-header"><div><h3>Top Selling Products</h3><p>By units sold this month</p></div><button className="text-button" onClick={() => navigate('/inventory')}>View report <ArrowRight size={14}/></button></div><div className="bar-height"><ResponsiveContainer width="100%" height="100%"><BarChart data={topProducts} layout="vertical" margin={{left:10,right:20}}><CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#edf2f7"/><XAxis type="number" hide/><YAxis type="category" dataKey="name" axisLine={false} tickLine={false} width={115} fontSize={12}/><Tooltip/><Bar dataKey="value" fill="#183b66" radius={[0,5,5,0]} barSize={14}/></BarChart></ResponsiveContainer></div></article>
        <article className="panel"><div className="panel-header"><div><h3>Customer Segments</h3><p>Distribution by purchase behaviour</p></div></div><div className="customer-donut"><div className="donut-wrap"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={customerSegments} innerRadius={52} outerRadius={72} dataKey="value" stroke="none">{customerSegments.map((_, i) => <Cell key={i} fill={PIE_COLORS[i]}/>)}</Pie></PieChart></ResponsiveContainer></div><div className="segment-list">{customerSegments.map((item,i)=><p key={item.name}><i style={{background:PIE_COLORS[i]}}/><span>{item.name}</span><strong>{item.value}%</strong></p>)}</div></div></article>
      </div>

      <div className="dashboard-bottom">
        <article className="panel ai-panel"><div className="panel-header"><div className="ai-title"><div className="ai-icon"><Sparkles size={16}/></div><div><h3>Recent AI Recommendations</h3><p>Prioritized by expected business impact</p></div></div><button className="text-button" onClick={() => navigate('/recommendations')}>View all <ArrowRight size={14}/></button></div>{recommendations.length ? recommendations.slice(0,2).map((item)=><div className="recommendation-mini" key={item.productId}><div className={`mini-icon ${item.categoryLevel==='Promote'?'promote':'restock'}`}><ShoppingBag size={18}/></div><div><strong>{item.categoryLevel}: {item.name}</strong><span>{item.stock} units · {item.discount}% recommended discount</span></div><b>{item.priority}</b></div>) : <div className="recommendation-mini"><div className="mini-icon promote"><ShoppingBag size={18}/></div><div><strong>Generate recommendations</strong><span>Analyze stock, demand, customer fit and margin</span></div><b>Ready</b></div>}</article>
        <article className="panel"><div className="panel-header"><div><h3>Quick Actions</h3><p>Frequently used operations</p></div></div><div className="quick-actions"><button onClick={() => navigate('/inventory')}><Package size={18}/><span>Update Stock</span></button><button onClick={() => navigate('/campaigns')}><Megaphone size={18}/><span>Create Campaign</span></button><button onClick={generate}><Sparkles size={18}/><span>AI Insights</span></button></div></article>
      </div>
    </div>
  )
}
