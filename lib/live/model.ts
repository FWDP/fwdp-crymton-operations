import { phaseLabels } from '@/lib/edition'
export const labels: Record<string, string> = {
  ...phaseLabels,
  budgets: 'Budget requests',
  releases: 'Fund releases',
  expenses: 'Personnel expenses',
  returns: 'Returned funds',
  'subcontractor-payments': 'Subcontractor payments',
  accounting: 'Accounting',
  notifications: 'Notifications',
  password: 'Change password',
}
export const rights = [
  'all_projects',
  'projects',
  'directory',
  'edit_project',
  'procurement',
  'order_summary',
  'purchase',
  'request',
  'finance',
  'bill',
  'pay',
  'budget',
  'budgets',
  'submit',
  'review',
  'approve',
  'reject',
  'release',
  'export',
]
export const createRight: Record<string, string> = {
  clients: 'admin',
  projects: 'admin',
  suppliers: 'purchase',
  subcontractors: 'admin',
  assignments: 'admin',
  'customer-orders': 'bill',
  'purchase-orders': 'purchase',
  'purchase-requests': 'request',
  'personnel-allocations': 'admin',
  'subcontractor-billing': 'bill',
  'subcontractor-payments': 'pay',
  billing: 'bill',
  collections: 'pay',
  budgets: 'budget',
  releases: 'release',
  expenses: 'budget',
  returns: 'release',
}
export function modules(can: (right: string) => boolean) {
  return Object.keys(createRight).filter((k) => {
    if (k === 'clients') return can('directory')
    if (k === 'projects') return can('projects')
    if (k === 'purchase-orders')
      return can('procurement') || can('order_summary')
    if (['suppliers', 'purchase-requests'].includes(k))
      return can('procurement')
    if (['budgets', 'expenses', 'releases', 'returns'].includes(k))
      return can('budget') || can('budgets') || can('finance')
    return can('finance')
  })
}
export type Row = {
  id: string
  kind: string
  name: string
  reference: string
  status: string
  revision: number
  owner_id: string
  day: string
  due: string
  completed: string
  project: string
  party: string
  parent: string
  amount: number
  approved: number
  progress: number
  detail: string
  notes: string
  contact: string
  email: string
  phone: string
  category: string
  service: string
  archived: boolean
  snapshot?: { counterparty: string }
}
export type Profile = {
  id: string
  name: string
  role: string
  active: boolean
  email_enabled: boolean
}
export type Workspace = {
  updates: { project: string; stage: string; revision: number }[]
  files: string[]
  me: Profile
  permissions: string[]
  records: Row[]
  profiles: Profile[]
  roles: { name: string; rights: string[] }[]
  categories: { id: string; name: string; active: boolean; service: boolean }[]
  access: { person: string; project: string }[]
  items: {
    document: string
    description: string
    quantity: number
    price: number
    unit: string
  }[]
  history: {
    document: string
    status: string
    occurred: string
    notes: string
    actor: string
    amount: number
  }[]
  messages: { id: number; document: string; event: string; seen: boolean }[]
  org: { name: string; address: string; email: string; phone: string }
  audit: { actor: string; occurred: string; entity: string }[]
}
export const peso = (n: number) =>
  new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP' }).format(
    n,
  )
export const today = () =>
  new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Manila' })
export const sum = (rows: Row[]) =>
  rows.reduce((s, r) => s + Math.round((r.amount || 0) * 100), 0) / 100
