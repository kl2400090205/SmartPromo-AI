export const roles = [
  { value: 'admin', label: 'Admin' },
  { value: 'store_manager', label: 'Store Manager' },
  { value: 'inventory_staff', label: 'Inventory Staff' },
  { value: 'customer', label: 'Customer' },
]

export const roleLabels = Object.fromEntries(roles.map((role) => [role.value, role.label]))

export function homeForRole(role) {
  if (role === 'inventory_staff') return '/inventory-dashboard'
  if (role === 'customer') return '/customer'
  return '/'
}
