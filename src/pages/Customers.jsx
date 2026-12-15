import { useMemo, useState } from 'react'
import { Users, UserCheck, IndianRupee, Repeat2, Search, SlidersHorizontal } from 'lucide-react'
import { PieChart, Pie, Cell, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts'
import StatCard from '../components/StatCard'
import { useApp } from '../context/useApp'
import { currency } from '../utils/helpers'

const colors = ['#183b66','#22a06b','#f59e0b','#7c6ee6','#94a3b8']
const segmentData = [
  {name:'Budget Shoppers',value:24,spending:1120,frequency:2.4},
  {name:'Frequent Buyers',value:32,spending:2180,frequency:4.8},
  {name:'Premium Customers',value:18,spending:4920,frequency:2.1},
  {name:'Occasional Shoppers',value:10,spending:1850,frequency:1.2},
  {name:'Discount Seekers',value:16,spending:980,frequency:3.1},
]

export default function Customers() {
  const { customers, segments, dashboard } = useApp()
  const [search,setSearch]=useState('')
  const [segment,setSegment]=useState('All')
  const activeSegments = segments?.segments?.length ? segments.segments : segmentData
  const filtered=useMemo(()=>customers.filter(c=>(c.name.toLowerCase().includes(search.toLowerCase())||c.id.toLowerCase().includes(search.toLowerCase()))&&(segment==='All'||c.segment===segment)),[customers,search,segment])
  const activeCustomers = dashboard?.active_customers ?? customers.filter((customer) => Boolean(customer.lastPurchase)).length
  const purchaseCount = customers.reduce((total, customer) => total + Number(customer.purchases || 0), 0)
  const avgSpending = purchaseCount
    ? customers.reduce((total, customer) => total + Number(customer.spending || 0) * Number(customer.purchases || 0), 0) / purchaseCount
    : 0
  const retained = customers.length ? Math.round(customers.filter((customer) => customer.purchases > 1).length / customers.length * 100) : 0
  return (
    <div className="page"><div className="page-heading-row"><div><h2>Customer Intelligence</h2><p>Understand customers and deliver relevant promotions.</p></div></div>
      <div className="stats-grid"><StatCard title="Total Customers" value={customers.length.toLocaleString('en-IN')} change="Database total" icon={Users} tone="blue"/><StatCard title="Active Customers" value={activeCustomers.toLocaleString('en-IN')} change="Purchased in 30 days" icon={UserCheck} tone="green"/><StatCard title="Average Order Value" value={currency(avgSpending)} change="Sample transaction average" icon={IndianRupee} tone="purple"/><StatCard title="Retention Rate" value={`${retained}%`} change="Repeat buyers in sample" icon={Repeat2} tone="amber"/></div>
      <div className="chart-grid customer-charts"><article className="panel"><div className="panel-header"><div><h3>Customer Segmentation</h3><p>Distribution across buyer groups</p></div></div><div className="customer-donut"><div className="donut-wrap"><ResponsiveContainer><PieChart><Pie data={activeSegments} innerRadius={58} outerRadius={78} dataKey="value" stroke="none">{activeSegments.map((_,i)=><Cell key={i} fill={colors[i%colors.length]}/>)}</Pie></PieChart></ResponsiveContainer></div><div className="segment-list">{activeSegments.map((item,i)=><p key={item.name}><i style={{background:colors[i%colors.length]}}/><span>{item.name}</span><strong>{item.value}%</strong></p>)}</div></div>{segments?.method&&<div className="demo-note"><Users size={15}/><p><strong>{segments.method}</strong> · {segments.customerCount} customers analyzed.</p></div>}</article>
      <article className="panel"><div className="panel-header"><div><h3>Average Spending by Segment</h3><p>Per customer, in rupees</p></div></div><div className="bar-height"><ResponsiveContainer><BarChart data={activeSegments} margin={{left:-10,right:8}}><CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#edf2f7"/><XAxis dataKey="name" axisLine={false} tickLine={false} fontSize={10} interval={0}/><YAxis axisLine={false} tickLine={false} fontSize={11}/><Tooltip formatter={(value)=>currency(value)}/><Bar dataKey="spending" name="Average spending" fill="#183b66" radius={[5,5,0,0]} barSize={28}/></BarChart></ResponsiveContainer></div></article></div>
      <article className="panel table-panel"><div className="table-toolbar"><label className="table-search"><Search size={16}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search customer or ID..."/></label><div className="filters"><button className="filter-button" onClick={()=>setSegment('All')}><SlidersHorizontal size={15}/>Clear filters</button><select value={segment} onChange={e=>setSegment(e.target.value)}><option>All</option>{activeSegments.map(s=><option key={s.name}>{s.name}</option>)}</select></div></div><div className="table-scroll"><table><thead><tr><th>Customer ID</th><th>Customer Name</th><th>Segment</th><th>Preferred Category</th><th>Total Purchases</th><th>Average Spending</th><th>Last Purchase</th></tr></thead><tbody>{filtered.map(c=><tr key={c.id}><td>{c.id}</td><td><div className="customer-cell"><div className="avatar small">{c.name.split(' ').map(n=>n[0]).join('')}</div><strong>{c.name}</strong></div></td><td><span className="segment-badge">{c.segment}</span></td><td>{c.category}</td><td>{c.purchases}</td><td>{currency(c.spending)}</td><td>{c.lastPurchase}</td></tr>)}</tbody></table></div>{filtered.length===0&&<div className="empty-state"><Users size={24}/><strong>No customers found</strong><span>Adjust search or segment filters.</span></div>}</article>
    </div>
  )
}
