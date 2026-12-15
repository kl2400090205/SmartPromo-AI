import { useEffect, useMemo, useState } from 'react'
import { TrendingUp, Target, ArrowUp, ArrowDown, Package } from 'lucide-react'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar } from 'recharts'
import StatCard from '../components/StatCard'
import { useApp } from '../context/useApp'

const periods = { 'Next 7 Days': 7, 'Next 15 Days': 15, 'Next 30 Days': 30 }

export default function Forecasting() {
  const { products, getForecast, apiState } = useApp()
  const [period, setPeriod] = useState('Next 30 Days')
  const [forecastRows, setForecastRows] = useState([])
  const [loadedPeriod, setLoadedPeriod] = useState('')
  const loading = loadedPeriod !== period

  useEffect(() => {
    let active = true
    getForecast(periods[period]).then((rows) => {
      if (active) {
        setForecastRows(rows)
        setLoadedPeriod(period)
      }
    })
    return () => { active = false }
  }, [getForecast, period])

  const predictedTotal = useMemo(() => forecastRows.reduce((total, item) => total + item.predicted, 0), [forecastRows])
  const chartData = forecastRows.slice(0, 7).map((item) => ({
    day: item.name.length > 14 ? `${item.name.slice(0, 12)}…` : item.name,
    actual: item.history,
    predicted: item.predicted,
  }))
  const method = forecastRows.find((item) => item.method)?.method

  return (
    <div className="page">
      <div className="page-heading-row">
        <div><h2>Demand Forecasting</h2><p>Understand future demand and prepare inventory decisions.</p></div>
        <div className="period-selector">{Object.keys(periods).map((item) => <button key={item} className={period === item ? 'active' : ''} onClick={() => setPeriod(item)}>{item}</button>)}</div>
      </div>
      <div className="stats-grid">
        <StatCard title="Predicted Demand" value={loading ? '…' : `${predictedTotal.toLocaleString('en-IN')} units`} change={apiState === 'connected' ? 'Backend estimate' : 'Demo estimate'} icon={TrendingUp} tone="blue"/>
        <StatCard title="Forecast Accuracy" value="Illustrative" change="Not measured" icon={Target} tone="green"/>
        <StatCard title="High Demand Products" value={products.filter((product) => product.demand === 'High').length} change="Current inventory" icon={ArrowUp} tone="purple"/>
        <StatCard title="Low Demand Products" value={products.filter((product) => product.demand === 'Low').length} change="Current inventory" icon={ArrowDown} tone="amber"/>
      </div>

      <div className="chart-grid forecast-charts">
        <article className="panel">
          <div className="panel-header"><div><h3>Historical vs Predicted Demand</h3><p>Recent 30-day sales compared with selected forecast horizon</p></div><span className="demo-pill">{apiState === 'connected' ? 'Statistical baseline' : 'Demo estimate'}</span></div>
          <div className="chart-height">
            {chartData.length > 0 && <ResponsiveContainer><LineChart data={chartData} margin={{left:-15,right:8}}><CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#edf2f7"/><XAxis dataKey="day" axisLine={false} tickLine={false} fontSize={10}/><YAxis axisLine={false} tickLine={false}/><Tooltip/><Line type="monotone" dataKey="actual" name="Recent 30 days" stroke="#94a3b8" strokeWidth={2} dot={{r:3}}/><Line type="monotone" dataKey="predicted" name={period} stroke="#183b66" strokeWidth={2.5} dot={{r:3}}/></LineChart></ResponsiveContainer>}
          </div>
        </article>
        <article className="panel">
          <div className="panel-header"><div><h3>Product-wise Demand</h3><p>Predicted units for the selected period</p></div></div>
          <div className="bar-height">
            {chartData.length > 0 && <ResponsiveContainer><BarChart data={chartData} margin={{left:-18,right:8}}><CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#edf2f7"/><XAxis dataKey="day" axisLine={false} tickLine={false} fontSize={9}/><YAxis axisLine={false} tickLine={false}/><Tooltip/><Bar dataKey="predicted" name="Predicted units" fill="#22a06b" radius={[5,5,0,0]} barSize={24}/></BarChart></ResponsiveContainer>}
          </div>
        </article>
      </div>

      <article className="panel table-panel">
        <div className="panel-header table-heading"><div><h3>Inventory Forecast Table</h3><p>Recommended actions for the selected period</p></div></div>
        <div className="table-scroll"><table><thead><tr><th>Product Name</th><th>Current Stock</th><th>Historical Sales</th><th>Predicted Demand</th><th>Demand Trend</th><th>Suggested Inventory Action</th><th>Stockout Risk</th></tr></thead><tbody>
          {forecastRows.map((product) => <tr key={product.id}><td><div className="product-cell"><div className="product-avatar">{product.name.split(/\s+/).slice(0,2).map((part)=>part[0]).join('').toUpperCase()}</div><strong>{product.name}</strong></div></td><td>{product.stock} units</td><td>{product.history} units</td><td><strong>{product.predicted} units</strong></td><td><span className={`trend ${product.trend.toLowerCase()}`}>{product.trend==='Up'?<ArrowUp size={14}/>:product.trend==='Down'?<ArrowDown size={14}/>:null}{product.trend}</span></td><td><span className={`action-pill ${product.action.includes('Restock')?'restock':product.action.includes('Promote')?'promote':''}`}>{product.action}</span></td><td>{product.risk}</td></tr>)}
        </tbody></table></div>
        {!loading && forecastRows.length === 0 && <div className="empty-state"><Package size={28}/><strong>No forecast data</strong><span>Add inventory products to forecast demand.</span></div>}
      </article>
      <div className="demo-note"><Package size={16}/><p><strong>{method || 'Forecast method'}:</strong> Forecasts are estimates based on available historical transactions and demand signals, not guaranteed predictions. Forecast accuracy is illustrative and not measured by this demo.</p></div>
    </div>
  )
}
