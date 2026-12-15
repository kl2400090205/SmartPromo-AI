import { ArrowUpRight, ArrowDownRight } from 'lucide-react'

export default function StatCard({ title, value, change, icon: Icon, tone = 'blue', negative = false }) {
  return (
    <article className="stat-card">
      <div className={`stat-icon ${tone}`}><Icon size={20} /></div>
      <div className="stat-content"><span>{title}</span><strong>{value}</strong>{change === 'Live data' ? <small className="live-data">● Live from API</small> : <small className={negative ? 'negative' : ''}>
        {negative ? <ArrowDownRight size={13} /> : <ArrowUpRight size={13} />}{change} <em>vs last month</em>
      </small>}</div>
    </article>
  )
}
