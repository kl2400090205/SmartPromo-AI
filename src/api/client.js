import axios from 'axios'
import { getStockStatus } from '../utils/helpers'

const localApiUrl = import.meta.env.DEV
  ? `${window.location.protocol}//${window.location.hostname}:8000`
  : ''
const apiBaseUrl = import.meta.env.VITE_API_BASE_URL || import.meta.env.VITE_API_URL || localApiUrl
const client = axios.create({
  baseURL: apiBaseUrl,
  timeout: 10000,
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
})

client.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error?.response?.status === 401 && !error.config?.url?.startsWith('/api/auth/')) {
      window.dispatchEvent(new Event('smartpromo:unauthorized'))
    }
    return Promise.reject(error)
  },
)

export const api = {
  health: () => client.get('/health').then((response) => response.data),
  login: (payload) => client.post('/api/auth/login', payload).then((response) => response.data),
  currentUser: () => client.get('/api/auth/me').then((response) => response.data),
  currentSession: () => client.get('/api/auth/session').then((response) => response.data.user),
  logout: () => client.post('/api/auth/logout').then((response) => response.data),
  users: () => client.get('/api/users').then((response) => response.data),
  createUser: (payload) => client.post('/api/users', payload).then((response) => response.data),
  updateUserRole: (id, payload) => client.patch(`/api/users/${id}/role`, payload).then((response) => response.data),
  customerDashboard: () => client.get('/api/customer/dashboard').then((response) => response.data),
  dashboard: (months = 6) => client.get('/api/dashboard', { params: { months } }).then((response) => response.data),
  inventory: () => client.get('/api/inventory').then((response) => response.data),
  product: (id) => client.get(`/api/inventory/${encodeURIComponent(id)}`).then((response) => response.data),
  createProduct: (payload) => client.post('/api/inventory', payload).then((response) => response.data),
  updateProduct: (id, payload) => client.put(`/api/inventory/${encodeURIComponent(id)}`, payload).then((response) => response.data),
  updateStock: (id, quantity) => client.patch(`/api/inventory/${encodeURIComponent(id)}/stock`, { quantity }).then((response) => response.data),
  deleteProduct: (id) => client.delete(`/api/inventory/${encodeURIComponent(id)}`),
  customers: () => client.get('/api/customers').then((response) => response.data),
  segments: () => client.get('/api/customers/segments').then((response) => response.data),
  recommendations: () => client.get('/api/recommendations').then((response) => response.data),
  generateRecommendations: () => client.post('/api/recommendations/generate').then((response) => response.data),
  forecast: (days = 30) => client.get('/api/forecast', { params: { days } }).then((response) => response.data),
  campaigns: () => client.get('/api/campaigns').then((response) => response.data),
  createCampaign: (payload) => client.post('/api/campaigns', payload).then((response) => response.data),
  updateCampaign: (id, payload) => client.put(`/api/campaigns/${encodeURIComponent(id)}`, payload).then((response) => response.data),
  updateCampaignStatus: (id, status) => client.patch(`/api/campaigns/${encodeURIComponent(id)}/status`, { status }).then((response) => response.data),
}

export function getApiError(error) {
  const detail = error?.response?.data?.detail
  if (Array.isArray(detail)) return detail.map((item) => item.msg).join(', ')
  if (typeof detail === 'string') return detail
  if (error?.code === 'ECONNABORTED') return 'The backend did not respond in time.'
  if (!error?.response) return 'Cannot reach the backend. Start the FastAPI server and try again.'
  return `Request failed (${error.response.status}).`
}

export function mapProduct(product) {
  return {
    id: product.id,
    name: product.name,
    category: product.category,
    stock: product.available_stock,
    unitPrice: product.selling_price,
    costPrice: product.cost_price,
    margin: product.profit_margin,
    historicalSales: product.historical_sales,
    demand: product.demand_level,
    status: product.inventory_status,
    image: product.name.split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase(),
    region: product.region,
  }
}

export function productPayload(product) {
  return {
    name: product.name,
    category: product.category,
    available_stock: Number(product.stock),
    selling_price: Number(product.unitPrice),
    cost_price: Number(product.costPrice),
    historical_sales: Number(product.historicalSales || 0),
    demand_level: product.demand,
    region: product.region || 'Bengaluru',
  }
}

function dateLabel(value) {
  if (!value) return ''
  const date = new Date(`${value}T00:00:00`)
  return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
}

export function mapCustomer(customer) {
  return {
    id: customer.id,
    name: customer.name,
    segment: customer.segment,
    category: customer.preferred_category,
    purchases: customer.total_purchases,
    spending: customer.avg_spending,
    purchaseFrequency: customer.purchase_frequency,
    region: customer.region,
    lastPurchase: dateLabel(customer.last_purchase),
  }
}

export function mapSegments(response) {
  return {
    method: response.method,
    customerCount: response.customer_count,
    segments: response.segments.map((segment) => ({
      name: segment.name,
      value: segment.percentage,
      customers: segment.customers,
      spending: segment.average_spending,
      frequency: segment.purchase_frequency,
      categories: segment.preferred_categories,
    })),
  }
}

export function mapCampaign(campaign) {
  return {
    id: campaign.id,
    name: campaign.name,
    productId: campaign.product_id,
    product: campaign.product_name,
    segment: campaign.target_segment,
    discount: campaign.discount_pct,
    start: campaign.start_date,
    end: campaign.end_date,
    revenue: campaign.estimated_revenue,
    profit: campaign.estimated_profit,
    status: campaign.status,
  }
}

export function campaignPayload(campaign, products) {
  const product = products.find((item) => item.id === campaign.productId || item.name === campaign.product)
  return {
    name: campaign.name,
    product_id: product?.id || campaign.productId,
    target_segment: campaign.segment,
    discount_pct: Number(campaign.discount),
    start_date: campaign.start,
    end_date: campaign.end,
  }
}

export function mapRecommendation(item) {
  return {
    id: item.product_id,
    productId: item.product_id,
    name: item.product_name,
    category: item.category,
    stock: item.current_stock,
    status: getStockStatus(item.current_stock),
    demand: item.demand_level,
    categoryLevel: item.decision,
    priority: item.priority,
    discount: item.recommended_discount,
    segment: item.target_segment,
    objective: item.promotion_objective,
    revenue: item.estimated_revenue,
    profit: item.estimated_profit_impact,
    expectedSalesImpact: item.expected_sales_impact,
    risk: item.operational_risk,
    explanation: item.explanation,
    method: item.method,
    margin: item.profit_margin || 0,
    image: item.product_name.split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase(),
  }
}

export function mapDashboard(data) {
  const total = Math.max(1, data.total_products)
  return {
    ...data,
    active_customers: data.active_customers,
    sales: data.sales_trends.map((item) => ({
      month: item.month,
      revenue: item.revenue / 100000,
      orders: item.orders,
    })),
    topProducts: data.top_selling_products,
    segments: data.customer_segment_distribution.map((item) => ({
      name: item.name.replace(' Customers', '').replace(' Shoppers', ''),
      value: item.percentage,
    })),
    inventory: [
      { name: 'Healthy stock', value: data.inventory_distribution.Healthy || 0 },
      { name: 'Low stock', value: (data.inventory_distribution['Low Stock'] || 0) + (data.inventory_distribution.Critical || 0) },
      { name: 'Excess stock', value: data.inventory_distribution['Excess Stock'] || 0 },
    ],
    inventoryPercentages: [
      `${(((data.inventory_distribution.Healthy || 0) / total) * 100).toFixed(1)}%`,
      `${((((data.inventory_distribution['Low Stock'] || 0) + (data.inventory_distribution.Critical || 0)) / total) * 100).toFixed(1)}%`,
      `${(((data.inventory_distribution['Excess Stock'] || 0) / total) * 100).toFixed(1)}%`,
    ],
  }
}

export function mapForecast(item) {
  return {
    id: item.product_id,
    name: item.product_name,
    stock: item.current_stock,
    history: item.historical_sales,
    predicted: item.predicted_demand,
    trend: item.demand_trend,
    action: item.suggested_inventory_action,
    risk: item.stockout_risk,
    method: item.method,
  }
}
