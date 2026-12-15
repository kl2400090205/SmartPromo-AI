import { useMemo, useState } from 'react'
import { Plus, Search, SlidersHorizontal, Package, Boxes, TriangleAlert, Pencil, Trash2, RefreshCw } from 'lucide-react'
import StatCard from '../components/StatCard'
import Modal from '../components/Modal'
import { useApp } from '../context/useApp'
import { useAuth } from '../context/useAuth'
import { currency } from '../utils/helpers'

const emptyProduct = { name: '', category: 'Groceries', stock: 0, unitPrice: 0, costPrice: 0, demand: 'Medium', image: '' }

export default function Inventory() {
  const { products, toast, saveProduct, updateStock: persistStock, deleteProduct } = useApp()
  const { user } = useAuth()
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('All')
  const [status, setStatus] = useState('All')
  const [sort, setSort] = useState('name')
  const [modal, setModal] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(emptyProduct)

  const filtered = useMemo(() => products.filter((p) =>
    (p.name.toLowerCase().includes(search.toLowerCase()) || p.id.toLowerCase().includes(search.toLowerCase())) &&
    (category === 'All' || p.category === category) && (status === 'All' || p.status === status)
  ).sort((a,b) => sort === 'stockAsc' ? a.stock-b.stock : sort === 'stockDesc' ? b.stock-a.stock : a.name.localeCompare(b.name)), [products, search, category, status, sort])

  const openAdd = () => { setEditing(null); setForm(emptyProduct); setModal(true) }
  const openEdit = (product) => { setEditing(product); setForm({...product}); setModal(true) }
  const save = async (event) => {
    event.preventDefault()
    if (Number(form.costPrice) > Number(form.unitPrice)) {
      toast('Cost price cannot exceed selling price', 'warning')
      return
    }
    const saved = await saveProduct(form, editing?.id || null)
    if (saved) setModal(false)
  }
  const remove = async (product) => { if (window.confirm(`Delete ${product.name}?`)) await deleteProduct(product) }
  const updateStock = async (product) => {
    const value = window.prompt(`Update stock for ${product.name}`, String(product.stock))
    if (value === null || value.trim() === '') return
    const stock = Math.max(0, Number(value))
    if (!Number.isInteger(stock)) return toast('Enter a valid whole-number stock quantity', 'warning')
    await persistStock(product, stock)
  }

  return (
    <div className="page">
      <div className="page-heading-row"><div><h2>Inventory Management</h2><p>Monitor stock levels and identify promotional opportunities.</p></div><button className="primary-button" onClick={openAdd}><Plus size={16}/>Add Product</button></div>
      <div className="stats-grid">
        <StatCard title="Total Products" value={products.length} change="+8.4%" icon={Package} tone="blue"/>
        <StatCard title="Healthy Stock" value={products.filter(p=>p.status==='Healthy').length} change="+4.2%" icon={Boxes} tone="green"/>
        <StatCard title="Low Stock" value={products.filter(p=>p.status==='Low Stock').length} change="+2.1%" icon={TriangleAlert} tone="amber" negative/>
        <StatCard title="Excess Inventory" value={products.filter(p=>p.status==='Excess Stock').length} change="-5.6%" icon={Package} tone="red"/>
      </div>
      <article className="panel table-panel">
        <div className="table-toolbar">
          <label className="table-search"><Search size={16}/><input value={search} onChange={(e)=>setSearch(e.target.value)} placeholder="Search product or ID..." /></label>
          <div className="filters"><button className="filter-button" onClick={()=>{setSearch('');setCategory('All');setStatus('All');setSort('name')}}><SlidersHorizontal size={15}/>Clear filters</button><select value={category} onChange={(e)=>setCategory(e.target.value)}><option>All</option>{[...new Set(products.map(p=>p.category))].map(c=><option key={c}>{c}</option>)}</select><select value={status} onChange={(e)=>setStatus(e.target.value)}><option>All</option><option>Healthy</option><option>Low Stock</option><option>Excess Stock</option><option>Critical</option></select><select value={sort} onChange={(e)=>setSort(e.target.value)}><option value="name">Sort: Name</option><option value="stockAsc">Sort: Stock low</option><option value="stockDesc">Sort: Stock high</option></select></div>
        </div>
        <div className="table-scroll"><table><thead><tr><th>Product</th><th>Product ID</th><th>Category</th><th>Stock</th><th>Unit Price</th><th>Cost Price</th><th>Margin</th><th>Demand</th><th>Status</th><th>Actions</th></tr></thead><tbody>{filtered.map(p=><tr key={p.id}><td><div className="product-cell"><div className={`product-avatar ${p.category.toLowerCase().replace(' ','')}`}>{p.image}</div><strong>{p.name}</strong></div></td><td>{p.id}</td><td>{p.category}</td><td><strong>{p.stock}</strong> units</td><td>{currency(p.unitPrice)}</td><td>{currency(p.costPrice)}</td><td><span className="margin-value">{p.margin}%</span></td><td><span className={`demand ${p.demand.toLowerCase()}`}><i />{p.demand}</span></td><td><StatusBadge status={p.status}/></td><td><div className="row-actions"><button onClick={()=>updateStock(p)} title="Update stock"><RefreshCw size={15}/></button><button onClick={()=>openEdit(p)} title="Edit"><Pencil size={15}/></button>{user.role !== 'inventory_staff' && <button onClick={()=>remove(p)} title="Delete"><Trash2 size={15}/></button>}</div></td></tr>)}</tbody></table></div>
        {filtered.length===0 && <div className="empty-state"><Package size={28}/><strong>No products found</strong><span>Try changing your search or filters.</span></div>}
      </article>
      <Modal open={modal} onClose={()=>setModal(false)} title={editing?'Edit Product':'Add New Product'} subtitle="Maintain accurate store and pricing information">
        <form className="product-form" onSubmit={save}>
          <label>Product Name<input required value={form.name} onChange={e=>setForm({...form,name:e.target.value})}/></label>
          <label>Category<select value={form.category} onChange={e=>setForm({...form,category:e.target.value})}><option>Groceries</option><option>Beverages</option><option>Personal Care</option><option>Electronics</option><option>Household</option></select></label>
          <label>Available Stock<input type="number" min="0" required value={form.stock} onChange={e=>setForm({...form,stock:e.target.value})}/></label>
          <label>Unit Price<input type="number" min="0" required value={form.unitPrice} onChange={e=>setForm({...form,unitPrice:e.target.value})}/></label>
          <label>Cost Price<input type="number" min="0" required value={form.costPrice} onChange={e=>setForm({...form,costPrice:e.target.value})}/></label>
          <label>Demand Level<select value={form.demand} onChange={e=>setForm({...form,demand:e.target.value})}><option>Low</option><option>Medium</option><option>High</option></select></label>
          <div className="modal-actions"><button type="button" className="secondary-button" onClick={()=>setModal(false)}>Cancel</button><button className="primary-button" type="submit">{editing?'Save Changes':'Add Product'}</button></div>
        </form>
      </Modal>
    </div>
  )
}

function StatusBadge({status}) { return <span className={`status-badge ${status.toLowerCase().replace(' ','-')}`}><i />{status}</span> }
