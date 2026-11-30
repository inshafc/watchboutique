export type UserRole = 'super_admin' | 'enterer' | 'viewer' | 'inventory_clerk'

export interface Profile {
  id:                   string
  email:                string
  full_name:            string
  role:                 UserRole
  is_active:            boolean
  created_at:           string
  updated_at:            string
  phone?:                string | null
  must_change_password?: boolean
  avatar_url?:            string | null
}

export const PERMISSIONS = {
  view_dashboard:         ['super_admin'],
  view_analytics:         ['super_admin'],
  view_investors:         ['super_admin'],
  view_settings:          ['super_admin'],
  manage_users:           ['super_admin'],
  view_kpi_targets:       ['super_admin'],
  view_inventory:         ['super_admin', 'enterer', 'viewer', 'inventory_clerk'],
  view_financial_details: ['super_admin', 'enterer'],
  add_edit_watch:         ['super_admin', 'enterer', 'inventory_clerk'],
  delete_watch:           ['super_admin', 'inventory_clerk'],
  view_sales:             ['super_admin', 'enterer'],
  record_sale:            ['super_admin', 'enterer'],
  delete_sale:            ['super_admin'],
  view_invoices:          ['super_admin', 'enterer'],
  generate_invoice:       ['super_admin', 'enterer'],
  delete_invoice:         ['super_admin'],
  view_clients:           ['super_admin', 'enterer', 'viewer', 'inventory_clerk'],
  add_edit_client:        ['super_admin', 'enterer', 'inventory_clerk'],
  delete_client:          ['super_admin', 'inventory_clerk'],
} as const

// Staff without a real mailbox are stored as <username>@twb.internal, so the
// sign-in form accepts either a full email or just the username.
export const USERNAME_EMAIL_DOMAIN = 'twb.internal'

export function toLoginEmail(input: string): string {
  const value = input.trim().toLowerCase()
  return value.includes('@') ? value : `${value}@${USERNAME_EMAIL_DOMAIN}`
}

export function hasPermission(role: UserRole, permission: keyof typeof PERMISSIONS): boolean {
  return (PERMISSIONS[permission] as readonly string[]).includes(role)
}

export const ROLE_LABELS: Record<UserRole, string> = {
  super_admin:     'Admin',
  enterer:         'Enterer',
  viewer:          'Viewer',
  inventory_clerk: 'Inventory Clerk',
}
