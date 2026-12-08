import { navigation, knownRoutes } from './navigation'

export const edition = process.env.NEXT_PUBLIC_APP_EDITION === 'full' ? 'full' : 'phase1'
export const phaseNavigation = [
  { name:'Workspace', links:[['dashboard','Dashboard']] },
  { name:'Project Management', links:[['projects','All Projects'],['clients','Customers']] },
  { name:'Purchasing', links:[['customer-orders','Customer Purchase Orders'],['purchase-requests','Purchase Requests'],['purchase-orders','Supplier Purchase Orders'],['suppliers','Suppliers']] },
  { name:'Subcontractor Management', links:[['subcontractors','Subcontractors'],['assignments','Project Assignments'],['personnel-allocations','Personnel Allocations'],['subcontractor-billing','Subcontractor Billing']] },
  { name:'Billing & Collections', links:[['billing','Customer Billing'],['collections','Payments & Collections']] },
  { name:'Administration', links:[['reports','Reports'],['users','User Management'],['settings','Settings']] },
  { name:'Support', links:[['help','Help & Learning'],['demo','Demo Center']] },
]
// Display-only entries. The Phase 1 route allowlist is derived from phaseNavigation.
export const phaseFutureUpgrades = [
  ['inventory','Inventory Management'],
  ['equipment','Equipment Management'],
  ['vehicles','Vehicle Management'],
  ['maintenance','Maintenance Management'],
  ['sales','Advanced Analytics'],
] as const
export const phaseLabels = Object.fromEntries(phaseNavigation.flatMap(g=>g.links))
export const editionRoutes = edition==='full' ? knownRoutes : new Set(Object.keys(phaseLabels))
export const editionPages = edition==='full' ? navigation.flatMap(g=>g.links.map(l=>l.route)) : Object.keys(phaseLabels)
