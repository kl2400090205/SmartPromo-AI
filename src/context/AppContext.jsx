import { useCallback, useEffect, useRef, useState } from 'react'
import { productsSeed, customersSeed, campaignsSeed } from '../data/sampleData'
import { AppContext } from './context'
import { api, campaignPayload, getApiError, mapCampaign, mapCustomer, mapDashboard, mapForecast, mapProduct, mapRecommendation, mapSegments, productPayload } from '../api/client'
import { getStockStatus } from '../utils/helpers'

function localForecast(products, days) {
  return products.map((product) => {
    const demandFactor = product.demand === 'High' ? 1.22 : product.demand === 'Low' ? 0.72 : 1
    const predicted = Math.max(1, Math.round((product.historicalSales || product.stock) * days / 180 * demandFactor))
    const trend = product.demand === 'High' ? 'Up' : product.demand === 'Low' ? 'Down' : 'Stable'
    return {
      id: product.id,
      name: product.name,
      stock: product.stock,
      history: product.historicalSales || 0,
      predicted,
      trend,
      risk: predicted >= product.stock ? 'High' : predicted >= product.stock * 0.65 ? 'Medium' : 'Low',
      action: product.status === 'Low Stock' || product.status === 'Critical'
        ? 'Restock soon'
        : product.status === 'Excess Stock' ? 'Promote / reduce replenishment' : 'Maintain current stock',
      method: 'Local illustrative baseline; backend unavailable',
    }
  })
}

export function AppProvider({ children, user }) {
  const adminUser = user.role === 'admin'
  const [products, setProducts] = useState(adminUser ? productsSeed : [])
  const [customers, setCustomers] = useState(adminUser ? customersSeed : [])
  const [campaigns, setCampaigns] = useState(adminUser ? campaignsSeed : [])
  const [recommendations, setRecommendations] = useState([])
  const [campaignDraft, setCampaignDraft] = useState(null)
  const [dashboard, setDashboard] = useState(null)
  const [segments, setSegments] = useState(null)
  const [apiState, setApiState] = useState('connecting')
  const [apiError, setApiError] = useState('')
  const [toasts, setToasts] = useState([])
  const requestStarted = useRef(false)

  const toast = useCallback((message, type = 'success') => {
    const id = Date.now() + Math.random()
    setToasts((items) => [...items, { id, message, type }])
    window.setTimeout(() => setToasts((items) => items.filter((item) => item.id !== id)), 3200)
  }, [])

  const refreshDashboard = useCallback(async (months = 6) => {
    if (!['admin', 'store_manager'].includes(user.role)) return
    try {
      const response = await api.dashboard(months)
      setDashboard(mapDashboard(response))
    } catch (error) {
      const message = getApiError(error)
      setApiError(message)
      setApiState('partial')
      toast(`Dashboard could not be refreshed: ${message}`, 'warning')
    }
  }, [toast, user.role])

  const loadBackendData = useCallback(async () => {
    setApiState('connecting')
    const requestMap = [
      ['inventory', api.inventory],
      ['recommendations', api.recommendations],
    ]
    if (user.role === 'admin' || user.role === 'store_manager') {
      requestMap.push(['dashboard', api.dashboard])
      requestMap.push(['campaigns', api.campaigns])
    }
    if (adminUser) {
      requestMap.push(['customers', api.customers])
      requestMap.push(['segments', api.segments])
    }
    const requests = await Promise.allSettled(requestMap.map(([, request]) => request()))
    const failures = []
    const values = {}
    requests.forEach((result, index) => {
      const key = requestMap[index][0]
      if (result.status === 'fulfilled') values[key] = result.value
      else failures.push(getApiError(result.reason))
    })

    if (values.dashboard) setDashboard(mapDashboard(values.dashboard))
    if (values.inventory) setProducts(values.inventory.map(mapProduct))
    if (values.customers) setCustomers(values.customers.map(mapCustomer))
    if (values.segments) setSegments(mapSegments(values.segments))
    if (values.campaigns) setCampaigns(values.campaigns.map(mapCampaign))
    if (values.recommendations) setRecommendations(values.recommendations.map(mapRecommendation))

    const succeeded = requests.length - failures.length
    setApiState(succeeded === requests.length ? 'connected' : succeeded ? 'partial' : 'offline')
    setApiError(failures.length ? [...new Set(failures)].join(' ') : '')
  }, [adminUser, setCampaigns, setCustomers, setProducts, setRecommendations, user.role])

  useEffect(() => {
    if (requestStarted.current) return
    requestStarted.current = true
    loadBackendData()
  }, [loadBackendData])

  const withApiError = (error) => {
    const message = getApiError(error)
    setApiError(message)
    if (!error?.response) setApiState('offline')
    toast(message, 'warning')
    return false
  }

  const saveProduct = async (form, editingId = null) => {
    const stock = Number(form.stock)
    const payload = {
      ...form,
      stock,
      unitPrice: Number(form.unitPrice),
      costPrice: Number(form.costPrice),
      margin: form.unitPrice ? Math.round(((Number(form.unitPrice) - Number(form.costPrice)) / Number(form.unitPrice)) * 100) : 0,
      status: getStockStatus(stock),
      image: form.image || form.name.slice(0, 2).toUpperCase(),
    }
    if (apiState === 'connected' || apiState === 'partial') {
      try {
        const result = editingId
          ? await api.updateProduct(editingId, productPayload({ ...payload, region: adminUser ? payload.region : user.store_id }))
          : await api.createProduct(productPayload({ ...payload, region: adminUser ? payload.region : user.store_id }))
        const saved = mapProduct(result)
        setProducts((current) => editingId
          ? current.map((item) => item.id === editingId ? saved : item)
          : [...current, saved])
        await refreshDashboard()
        toast(editingId ? 'Product details updated' : 'New product added')
        return true
      } catch (error) {
        return withApiError(error)
      }
    }
    setProducts((current) => editingId
      ? current.map((item) => item.id === editingId ? { ...payload, id: editingId } : item)
      : [...current, { ...payload, id: `PRD-${1001 + current.length}` }])
    toast(editingId ? 'Product details updated locally' : 'Product added locally', 'warning')
    return true
  }

  const updateStock = async (product, quantity) => {
    const stock = Number(quantity)
    if (!Number.isInteger(stock) || stock < 0) {
      toast('Stock quantity must be a non-negative whole number', 'warning')
      return false
    }
    if (apiState === 'connected' || apiState === 'partial') {
      try {
        const result = await api.updateStock(product.id, stock)
        const saved = mapProduct(result)
        setProducts((current) => current.map((item) => item.id === saved.id ? saved : item))
        await refreshDashboard()
        toast('Stock updated and inventory status recalculated')
        return true
      } catch (error) {
        return withApiError(error)
      }
    }
    setProducts((current) => current.map((item) => item.id === product.id ? { ...item, stock, status: getStockStatus(stock) } : item))
    toast('Stock updated locally', 'warning')
    return true
  }

  const deleteProduct = async (product) => {
    if (apiState === 'connected' || apiState === 'partial') {
      try {
        await api.deleteProduct(product.id)
        setProducts((current) => current.filter((item) => item.id !== product.id))
        await refreshDashboard()
        toast('Product removed')
        return true
      } catch (error) {
        return withApiError(error)
      }
    }
    setProducts((current) => current.filter((item) => item.id !== product.id))
    toast('Product removed locally', 'warning')
    return true
  }

  const saveCampaign = async (form, editingId = null) => {
    const payload = campaignPayload(form, products)
    if (apiState === 'connected' || apiState === 'partial') {
      try {
        const result = editingId
          ? await api.updateCampaign(editingId, payload)
          : await api.createCampaign(payload)
        const saved = mapCampaign(result)
        setCampaigns((current) => editingId
          ? current.map((item) => item.id === editingId ? saved : item)
          : [saved, ...current])
        await refreshDashboard()
        toast(editingId ? 'Campaign updated' : 'New campaign created for approval')
        return true
      } catch (error) {
        return withApiError(error)
      }
    }
    const localCampaign = {
      id: editingId || `CMP-${600 + campaigns.length}`,
      ...form,
      revenue: 145000,
      profit: 34000,
      status: editingId ? (campaigns.find((item) => item.id === editingId)?.status || 'Pending') : 'Pending',
    }
    setCampaigns((current) => editingId
      ? current.map((item) => item.id === editingId ? { ...item, ...localCampaign } : item)
      : [localCampaign, ...current])
    toast('Campaign saved locally', 'warning')
    return true
  }

  const updateCampaignStatus = async (campaign, status) => {
    if (apiState === 'connected' || apiState === 'partial') {
      try {
        const result = await api.updateCampaignStatus(campaign.id, status)
        const saved = mapCampaign(result)
        setCampaigns((current) => current.map((item) => item.id === saved.id ? saved : item))
        await refreshDashboard()
        toast(`Campaign ${status.toLowerCase()}`)
        return true
      } catch (error) {
        return withApiError(error)
      }
    }
    setCampaigns((current) => current.map((item) => item.id === campaign.id ? { ...item, status } : item))
    toast(`Campaign ${status.toLowerCase()} locally`, 'warning')
    return true
  }

  const generateRecommendations = async () => {
    if (apiState === 'connected' || apiState === 'partial') {
      try {
        const result = await api.generateRecommendations()
        const mapped = result.map(mapRecommendation)
        setRecommendations(mapped)
        toast('Explainable recommendations generated from backend data')
        return mapped
      } catch (error) {
        withApiError(error)
        return null
      }
    }
    toast('Connect the backend to generate recommendations from persisted store data.', 'warning')
    return null
  }

  const getForecast = useCallback(async (days) => {
    try {
      const result = await api.forecast(days)
      return result.map(mapForecast)
    } catch (error) {
      if (apiState !== 'offline') {
        setApiError(getApiError(error))
        toast(getApiError(error), 'warning')
      }
      return localForecast(products, days)
    }
  }, [apiState, products, toast])

  return (
    <AppContext.Provider value={{
      products, setProducts, customers, campaigns, setCampaigns, recommendations,
      dashboard, segments, apiState, apiError, loadBackendData, toast, toasts, campaignDraft, setCampaignDraft,
      saveProduct, updateStock, deleteProduct, saveCampaign, updateCampaignStatus,
      generateRecommendations, getForecast, refreshDashboard,
    }}>
      {children}
    </AppContext.Provider>
  )
}
