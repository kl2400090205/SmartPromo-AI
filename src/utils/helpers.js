export const currency = (value, compact = false) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
    notation: compact ? 'compact' : 'standard',
  }).format(value)

export const getStockStatus = (stock) => {
  if (stock <= 20) return 'Critical'
  if (stock <= 50) return 'Low Stock'
  if (stock >= 400) return 'Excess Stock'
  return 'Healthy'
}

export const generateRecommendations = (products) => products
  .filter((product) => product.status !== 'Healthy')
  .slice(0, 6)
  .map((product) => {
    const excess = product.status === 'Excess Stock'
    const low = product.status === 'Low Stock' || product.status === 'Critical'
    if (low && product.demand === 'High') {
      return {
        ...product,
        categoryLevel: 'Restock First',
        priority: 'High',
        discount: 0,
        segment: 'Frequent Buyers',
        objective: 'Prevent stockout and protect demand',
        revenue: Math.round(product.unitPrice * product.stock * 1.22),
        profit: Math.round(product.unitPrice * product.stock * product.margin / 100),
        risk: 'Stockout, lost sales and rushed replenishment',
        explanation: 'Low available inventory and high demand indicate that an aggressive discount could worsen stock availability. Prioritize replenishment before promotion.',
      }
    }
    if (excess) {
      return {
        ...product,
        categoryLevel: 'Promote',
        priority: 'High',
        discount: product.margin >= 25 ? 12 : 8,
        segment: product.category === 'Groceries' ? 'Frequent Buyers' : 'Discount Seekers',
        objective: 'Reduce excess inventory',
        revenue: Math.round(product.unitPrice * product.stock * 0.55),
        profit: Math.round(product.unitPrice * product.stock * product.margin / 100 * 0.82),
        risk: 'Margin compression and cannibalizing regular sales',
        explanation: 'The product has high stock and relatively low or medium demand. A targeted promotion can improve inventory movement while preserving an acceptable margin.',
      }
    }
    return {
      ...product,
      categoryLevel: 'Limited Promotion',
      priority: 'Medium',
      discount: 5,
      segment: 'Budget Shoppers',
      objective: 'Support controlled inventory movement',
      revenue: Math.round(product.unitPrice * product.stock * 0.35),
      profit: Math.round(product.unitPrice * product.stock * product.margin / 100 * 0.9),
      risk: 'Small revenue uplift and limited segment response',
      explanation: 'Demand is moderate and inventory needs monitoring. A limited discount is safer than an aggressive campaign.',
    }
  })
