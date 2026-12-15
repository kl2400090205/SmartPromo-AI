export const productsSeed = [
  { id: 'PRD-1001', name: 'Tata Gold Tea', category: 'Groceries', stock: 320, unitPrice: 245, costPrice: 188, demand: 'High', status: 'Healthy', image: 'TG', margin: 23 },
  { id: 'PRD-1002', name: 'Aashirvaad Atta 5kg', category: 'Groceries', stock: 34, unitPrice: 289, costPrice: 238, demand: 'High', status: 'Low Stock', image: 'AA', margin: 18 },
  { id: 'PRD-1003', name: 'Britannia Good Day', category: 'Groceries', stock: 1000, unitPrice: 95, costPrice: 68, demand: 'Low', status: 'Excess Stock', image: 'BG', margin: 28 },
  { id: 'PRD-1004', name: 'Amul Taaza Milk', category: 'Beverages', stock: 30, unitPrice: 30, costPrice: 24, demand: 'High', status: 'Low Stock', image: 'AM', margin: 20 },
  { id: 'PRD-1005', name: 'Coca-Cola 750ml', category: 'Beverages', stock: 540, unitPrice: 45, costPrice: 34, demand: 'Medium', status: 'Excess Stock', image: 'CC', margin: 24 },
  { id: 'PRD-1006', name: 'Real Fruit Juice', category: 'Beverages', stock: 128, unitPrice: 110, costPrice: 79, demand: 'Medium', status: 'Healthy', image: 'RF', margin: 28 },
  { id: 'PRD-1007', name: 'Himalaya Face Wash', category: 'Personal Care', stock: 420, unitPrice: 189, costPrice: 132, demand: 'Medium', status: 'Excess Stock', image: 'HF', margin: 30 },
  { id: 'PRD-1008', name: 'Dettol Handwash', category: 'Personal Care', stock: 18, unitPrice: 99, costPrice: 72, demand: 'High', status: 'Critical', image: 'DH', margin: 27 },
  { id: 'PRD-1009', name: 'Vaseline Body Lotion', category: 'Personal Care', stock: 210, unitPrice: 320, costPrice: 235, demand: 'Medium', status: 'Healthy', image: 'VB', margin: 27 },
  { id: 'PRD-1010', name: 'boAt Rockerz Headphones', category: 'Electronics', stock: 48, unitPrice: 1499, costPrice: 1120, demand: 'High', status: 'Healthy', image: 'BR', margin: 25 },
  { id: 'PRD-1011', name: 'Samsung 32-inch LED TV', category: 'Electronics', stock: 12, unitPrice: 18499, costPrice: 16150, demand: 'Medium', status: 'Low Stock', image: 'ST', margin: 13 },
  { id: 'PRD-1012', name: 'Mi Power Bank 10000mAh', category: 'Electronics', stock: 185, unitPrice: 1299, costPrice: 1040, demand: 'Low', status: 'Excess Stock', image: 'MP', margin: 20 },
  { id: 'PRD-1013', name: 'Surf Excel 2kg', category: 'Household', stock: 260, unitPrice: 399, costPrice: 302, demand: 'High', status: 'Healthy', image: 'SE', margin: 24 },
  { id: 'PRD-1014', name: 'Prestige Pressure Cooker', category: 'Household', stock: 22, unitPrice: 2499, costPrice: 2050, demand: 'Medium', status: 'Low Stock', image: 'PP', margin: 18 },
  { id: 'PRD-1015', name: 'Scotch-Brite Scrub Pads', category: 'Household', stock: 480, unitPrice: 75, costPrice: 49, demand: 'Low', status: 'Excess Stock', image: 'SS', margin: 35 },
]

export const customersSeed = [
  { id: 'CUS-1048', name: 'Priya Sharma', segment: 'Frequent Buyers', category: 'Groceries', purchases: 42, spending: 18450, lastPurchase: '12 Dec 2026' },
  { id: 'CUS-1049', name: 'Rahul Mehta', segment: 'Premium Customers', category: 'Electronics', purchases: 18, spending: 42680, lastPurchase: '14 Dec 2026' },
  { id: 'CUS-1050', name: 'Ananya Iyer', segment: 'Budget Shoppers', category: 'Personal Care', purchases: 31, spending: 11220, lastPurchase: '10 Dec 2026' },
  { id: 'CUS-1051', name: 'Vikram Singh', segment: 'Discount Seekers', category: 'Groceries', purchases: 27, spending: 9800, lastPurchase: '13 Dec 2026' },
  { id: 'CUS-1052', name: 'Meera Kapoor', segment: 'Occasional Shoppers', category: 'Household', purchases: 8, spending: 15400, lastPurchase: '30 Nov 2026' },
  { id: 'CUS-1053', name: 'Arjun Reddy', segment: 'Frequent Buyers', category: 'Beverages', purchases: 38, spending: 22100, lastPurchase: '14 Dec 2026' },
  { id: 'CUS-1054', name: 'Neha Gupta', segment: 'Premium Customers', category: 'Personal Care', purchases: 21, spending: 51350, lastPurchase: '12 Dec 2026' },
]

export const campaignsSeed = [
  { id: 'CMP-501', name: 'Festive Grocery Move', product: 'Britannia Good Day', segment: 'Frequent Buyers', discount: 10, start: '16 Dec 2026', end: '23 Dec 2026', revenue: 145000, profit: 32000, status: 'Pending' },
  { id: 'CMP-502', name: 'Milk Essentials Drop', product: 'Amul Taaza Milk', segment: 'Budget Shoppers', discount: 5, start: '15 Dec 2026', end: '20 Dec 2026', revenue: 82000, profit: 16000, status: 'Approved' },
  { id: 'CMP-503', name: 'Personal Care Week', product: 'Himalaya Face Wash', segment: 'Discount Seekers', discount: 12, start: '10 Dec 2026', end: '17 Dec 2026', revenue: 198000, profit: 45000, status: 'Active' },
  { id: 'CMP-504', name: 'TV Holiday Upgrade', product: 'Samsung 32-inch LED TV', segment: 'Premium Customers', discount: 8, start: '20 Dec 2026', end: '31 Dec 2026', revenue: 370000, profit: 51000, status: 'Pending' },
  { id: 'CMP-505', name: 'Kitchen Combo Sale', product: 'Prestige Pressure Cooker', segment: 'Occasional Shoppers', discount: 15, start: '01 Dec 2026', end: '10 Dec 2026', revenue: 92000, profit: 21000, status: 'Completed' },
]

export const analytics = {
  sales: [
    { month: 'Jul', revenue: 820, orders: 2100 }, { month: 'Aug', revenue: 910, orders: 2280 },
    { month: 'Sep', revenue: 860, orders: 2190 }, { month: 'Oct', revenue: 1030, orders: 2510 },
    { month: 'Nov', revenue: 1120, orders: 2760 }, { month: 'Dec', revenue: 1245, orders: 3120 },
  ],
  topProducts: [
    { name: 'Tata Gold Tea', value: 92 }, { name: 'Aashirvaad Atta', value: 84 },
    { name: 'Amul Taaza Milk', value: 78 }, { name: 'Surf Excel', value: 71 },
    { name: 'Coca-Cola', value: 64 },
  ],
  segments: [
    { name: 'Frequent Buyers', value: 32 }, { name: 'Premium', value: 18 },
    { name: 'Budget', value: 24 }, { name: 'Discount Seekers', value: 16 }, { name: 'Occasional', value: 10 },
  ],
  forecast: [
    { day: 'Mon', actual: 82, predicted: 86 }, { day: 'Tue', actual: 91, predicted: 94 },
    { day: 'Wed', actual: 88, predicted: 92 }, { day: 'Thu', actual: 96, predicted: 103 },
    { day: 'Fri', actual: 108, predicted: 112 }, { day: 'Sat', actual: 125, predicted: 132 },
    { day: 'Sun', actual: 118, predicted: 126 },
  ],
}
