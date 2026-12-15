import { useMemo, useState } from 'react'
import { Sparkles, ShieldAlert, BrainCircuit } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useApp } from '../context/useApp'
import { useAuth } from '../context/useAuth'
import { currency } from '../utils/helpers'

export default function Recommendations() {
  const { recommendations, generateRecommendations, setCampaignDraft } = useApp()
  const { user } = useAuth()
  const navigate = useNavigate()
  const [loading, setLoading] = useState(false)
  const [filter, setFilter] = useState('All recommendations')

  const generate = () => {
    setLoading(true)
    generateRecommendations().finally(() => setLoading(false))
  }

  const filtered = useMemo(() => recommendations.filter((item) => {
    if (filter === 'All recommendations') return true
    if (filter === 'High Priority') return item.priority === 'High'
    if (filter === 'Excess Inventory') return item.status === 'Excess Stock'
    if (filter === 'Low Stock') return item.status === 'Low Stock' || item.status === 'Critical'
    return item.margin >= 25
  }), [recommendations, filter])

  return (
    <div className="page">
      <div className="page-heading-row">
        <div>
          <h2>AI Promotion Intelligence</h2>
          <p>Generate intelligent promotions using inventory, demand, customer behaviour and profitability.</p>
        </div>
        <button className="primary-button" onClick={generate} disabled={loading}>
          <Sparkles size={16} />
          {loading ? 'Analyzing...' : 'Generate AI Recommendations'}
        </button>
      </div>

      {loading ? (
        <article className="panel ai-loading">
          <div className="loading-orbit"><Sparkles size={24} /></div>
          <div>
            <strong>Analyzing retail signals</strong>
            <span>Matching inventory levels with demand, margins and customer segments...</span>
          </div>
        </article>
      ) : (
        <article className="ai-hero">
          <div className="ai-hero-icon"><BrainCircuit size={23} /></div>
          <div>
            <span>SMARTPROMO INTELLIGENCE</span>
            <h3>{recommendations.length ? 'Your next best actions are ready' : 'Turn store data into profitable promotions'}</h3>
            <p>{recommendations.length ? 'Recommendations are ranked by inventory urgency and expected profit impact.' : 'Analyze product stock, demand levels, customer preferences and profit margins with rule-based demo logic.'}</p>
          </div>
          <div className="ai-confidence">
            <strong>{recommendations.length ? '92%' : 'Ready'}</strong>
            <span>demo confidence</span>
          </div>
        </article>
      )}

      {recommendations.length > 0 && (
        <>
          <div className="recommendation-toolbar">
            <div className="filter-tabs">
              {['All recommendations', 'High Priority', 'Excess Inventory', 'Low Stock', 'High Profit Opportunity'].map((option) => (
                <button key={option} className={filter === option ? 'active' : ''} onClick={() => setFilter(option)}>
                  {option}
                </button>
              ))}
            </div>
          </div>

          <div className="recommendation-grid">
            {filtered.map((item) => (
              <article className="recommendation-card" key={item.id}>
                <header>
                  <div className={`rec-avatar ${item.categoryLevel === 'Promote' ? 'promote' : ''}`}>{item.image}</div>
                  <div><h3>{item.name}</h3><span>{item.category}</span></div>
                  <span className={`recommendation-level ${item.categoryLevel.toLowerCase().replaceAll(' ', '-')}`}>{item.categoryLevel}</span>
                </header>
                <div className="rec-metrics">
                  <div><span>Current stock</span><strong>{item.stock} units</strong></div>
                  <div><span>Demand</span><strong className={`demand-text ${item.demand.toLowerCase()}`}>{item.demand}</strong></div>
                  <div><span>Suggested discount</span><strong>{item.discount}%</strong></div>
                </div>
                <div className="rec-target"><span>Target segment</span><strong>{item.segment}</strong></div>
                <div className="impact-row">
                  <div><span>Expected revenue</span><strong>{currency(item.revenue)}</strong></div>
                  <div><span>Est. profit impact</span><strong className="positive">{currency(item.profit)}</strong></div>
                </div>
                <div className="risk-row">
                  <ShieldAlert size={16} />
                  <div><span>Operational risk</span><p>{item.risk}</p></div>
                </div>
                <div className="ai-explanation">
                  <Sparkles size={15} />
                  <div><span>AI explanation</span><p>{item.explanation}</p></div>
                </div>
                <div className="recommendation-actions">
                  <span>{item.method || 'Explainable rule-based estimate; not a trained model'}</span>
                  {['admin', 'store_manager'].includes(user.role) && item.categoryLevel !== 'Restock First' && item.categoryLevel !== 'Avoid Promotion' && (
                    <button className="text-button" onClick={() => { setCampaignDraft({ productId: item.productId, discount: item.discount, segment: item.segment }); navigate('/campaigns') }}>Plan campaign</button>
                  )}
                </div>
              </article>
            ))}
          </div>
        </>
      )}

      {recommendations.length === 0 && !loading && (
        <div className="why-ai">
          <div className="why-icon"><BrainCircuit size={20} /></div>
          <div>
            <h3>Why is AI recommending this?</h3>
            <p>The engine evaluates inventory balance, forecast demand, customer preferences and profit margins. Excess stock with low demand can trigger a targeted promotion, while high demand with low stock recommends restocking before discounts.</p>
          </div>
        </div>
      )}
    </div>
  )
}
