import { useState } from 'react'
import { Megaphone, Activity, Clock3, CheckCircle2, Plus, Eye, Pencil, CircleCheck, CircleX } from 'lucide-react'
import StatCard from '../components/StatCard'
import Modal from '../components/Modal'
import { useApp } from '../context/useApp'
import { useAuth } from '../context/useAuth'
import { currency } from '../utils/helpers'

export default function Campaigns(){
  const {campaigns,products,saveCampaign,updateCampaignStatus,campaignDraft,setCampaignDraft,toast}=useApp()
  const {user}=useAuth()
  const [modal,setModal]=useState(Boolean(campaignDraft))
  const [details,setDetails]=useState(null)
  const [editing,setEditing]=useState(null)
  const [form,setForm]=useState(()=>initialForm(campaignDraft,products))
  const update=async(campaign,status)=>{await updateCampaignStatus(campaign,status)}
  const closeModal=()=>{setModal(false);setCampaignDraft(null)}
  const openCreate=()=>{setCampaignDraft(null);setEditing(null);const start=new Date();const end=new Date(start);end.setDate(end.getDate()+7);setForm({name:'',product:products[0]?.name||'',segment:'Frequent Buyers',discount:10,start:toDateInput(start.toISOString()),end:toDateInput(end.toISOString())});setModal(true)}
  const openEdit=(campaign)=>{setEditing(campaign);setForm({name:campaign.name,product:campaign.product,segment:campaign.segment,discount:campaign.discount,start:toDateInput(campaign.start),end:toDateInput(campaign.end)});setModal(true)}
  const save=async(e)=>{e.preventDefault();if(form.start&&form.end&&form.end<form.start){toast('End date must be on or after start date','warning');return}const saved=await saveCampaign(form,editing?.id||null);if(saved)closeModal()}
  return (
    <div className="page"><div className="page-heading-row"><div><h2>Campaign Management</h2><p>Review, manage and optimize retail promotional campaigns.</p></div><button className="primary-button" onClick={openCreate}><Plus size={16}/>Create New Campaign</button></div>
      <div className="stats-grid"><StatCard title="Total Campaigns" value={campaigns.length} change="+12.0%" icon={Megaphone} tone="blue"/><StatCard title="Active Campaigns" value={campaigns.filter(c=>c.status==='Active').length} change="+18.0%" icon={Activity} tone="green"/><StatCard title="Pending Approval" value={campaigns.filter(c=>c.status==='Pending').length} change="+2.4%" icon={Clock3} tone="amber"/><StatCard title="Completed" value={campaigns.filter(c=>c.status==='Completed').length} change="+8.5%" icon={CheckCircle2} tone="purple"/></div>
      <div className="campaign-card-grid">{campaigns.slice(0,3).map(c=><article className="campaign-card" key={c.id}><div className="campaign-card-head"><div className={`campaign-icon ${c.status.toLowerCase()}`}><Megaphone size={18}/></div><span className={`campaign-status ${c.status.toLowerCase()}`}>{c.status}</span></div><h3>{c.name}</h3><p>{c.product}</p><div className="campaign-meta"><div><span>Segment</span><strong>{c.segment}</strong></div><div><span>Discount</span><strong>{c.discount}%</strong></div></div><div className="campaign-bottom"><span>{formatDate(c.start)} – {formatDate(c.end)}</span><strong>{currency(c.revenue,true)}</strong></div></article>)}</div>
      <article className="panel table-panel"><div className="panel-header table-heading"><div><h3>All Campaigns</h3><p>{user.role==='admin'?'Manage approvals and campaign details':'Create and manage pending campaigns for your store'}</p></div></div><div className="table-scroll"><table><thead><tr><th>Campaign</th><th>Product</th><th>Target Group</th><th>Discount</th><th>Duration</th><th>Est. Revenue</th><th>Status</th><th>Actions</th></tr></thead><tbody>{campaigns.map(c=><tr key={c.id}><td><strong>{c.name}</strong><small className="table-id">{c.id}</small></td><td>{c.product}</td><td>{c.segment}</td><td>{c.discount}%</td><td>{formatDate(c.start)}<br/><span className="muted">to {formatDate(c.end)}</span></td><td><strong>{currency(c.revenue)}</strong><small className="profit-text">Profit {currency(c.profit)}</small></td><td><span className={`campaign-status ${c.status.toLowerCase()}`}>{c.status}</span></td><td><div className="campaign-actions">{user.role==='admin'&&c.status==='Pending'&&<><button title="Approve" onClick={()=>update(c,'Approved')}><CircleCheck size={15}/></button><button title="Reject" onClick={()=>update(c,'Rejected')}><CircleX size={15}/></button></>}{(user.role==='admin'||c.status==='Pending')&&<button title="Edit" onClick={()=>openEdit(c)} disabled={c.status==='Completed'||c.status==='Rejected'}><Pencil size={15}/></button>}<button title="View" onClick={()=>setDetails(c)}><Eye size={15}/></button></div></td></tr>)}</tbody></table></div></article>
      <Modal open={modal} onClose={closeModal} title={editing?'Edit Campaign':'Create New Campaign'} subtitle="Configure promotion details and targeting"><form className="product-form" onSubmit={save}><label>Campaign Name<input required value={form.name} onChange={e=>setForm({...form,name:e.target.value})}/></label><label>Product<select value={form.product} onChange={e=>setForm({...form,product:e.target.value})}>{products.map(p=><option key={p.id} value={p.name}>{p.name}</option>)}</select></label><label>Target Customer Group<select value={form.segment} onChange={e=>setForm({...form,segment:e.target.value})}><option>Frequent Buyers</option><option>Premium Customers</option><option>Budget Shoppers</option><option>Discount Seekers</option><option>Occasional Shoppers</option></select></label><label>Discount Percentage<input type="number" min="0" max="50" required value={form.discount} onChange={e=>setForm({...form,discount:Number(e.target.value)})}/></label><label>Start Date<input type="date" required value={toDateInput(form.start)} onChange={e=>setForm({...form,start:e.target.value})}/></label><label>End Date<input type="date" required value={toDateInput(form.end)} onChange={e=>setForm({...form,end:e.target.value})}/></label><div className="modal-actions"><button type="button" className="secondary-button" onClick={closeModal}>Cancel</button><button className="primary-button">{editing?'Save Campaign':'Create Campaign'}</button></div></form></Modal>
      <Modal open={!!details} onClose={()=>setDetails(null)} title={details?.name||'Campaign Details'} subtitle="Promotional performance and configuration">{details&&<div className="campaign-details"><div><span>Product</span><strong>{details.product}</strong></div><div><span>Target group</span><strong>{details.segment}</strong></div><div><span>Discount</span><strong>{details.discount}%</strong></div><div><span>Duration</span><strong>{details.start} – {details.end}</strong></div><div><span>Estimated revenue</span><strong>{currency(details.revenue)}</strong></div><div><span>Estimated profit impact</span><strong className="positive">{currency(details.profit)}</strong></div><div className="modal-actions"><button className="secondary-button" onClick={()=>setDetails(null)}>Close</button></div></div>}</Modal>
    </div>
  )
}

function toDateInput(value) {
  if (!value) return ''
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value
  const parsed = new Date(value)
  return Number.isNaN(parsed.getTime()) ? '' : `${parsed.getFullYear()}-${String(parsed.getMonth()+1).padStart(2,'0')}-${String(parsed.getDate()).padStart(2,'0')}`
}

function initialForm(draft, products) {
  const product = products.find((item) => item.id === draft?.productId)
  return {
    name: product ? `${product.name} targeted offer` : '',
    product: product?.name || products[0]?.name || '',
    segment: draft?.segment || 'Frequent Buyers',
    discount: draft?.discount || 10,
    start: '',
    end: '',
  }
}

function formatDate(value) {
  const parsed = new Date(`${toDateInput(value)}T00:00:00`)
  return Number.isNaN(parsed.getTime()) ? value : parsed.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
}
