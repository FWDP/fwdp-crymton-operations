import { LayoutDashboard, FolderKanban, CalendarDays, ShoppingCart, Truck, HardHat, ChartNoAxesCombined, FileText, Wallet, ReceiptText, Boxes, ArrowLeftRight, PackageMinus, Drill, CarFront, Wrench, Building2, Contact, ChartColumn, History, Users, Settings, CircleHelp, GraduationCap } from 'lucide-react'

export const navigation = [
  { name:'Workspace', links:[{ route:'dashboard', name:'Dashboard', icon:LayoutDashboard }] },
  { name:'Project Management', links:[{ route:'projects', name:'All Projects', icon:FolderKanban },{ route:'calendar', name:'Project Calendar', icon:CalendarDays }] },
  { name:'Procurement', links:[{ route:'purchase-orders', name:'Purchase Orders', icon:ShoppingCart },{ route:'suppliers', name:'Suppliers', icon:Truck },{ route:'subcontractors', name:'Subcontractors', icon:HardHat }] },
  { name:'Sales & Finance', links:[{ route:'sales', name:'Sales Monitoring', icon:ChartNoAxesCombined },{ route:'billing', name:'Progress Billing', icon:FileText },{ route:'receivables', name:'Receivables', icon:Wallet },{ route:'expenses', name:'Project Expenses', icon:ReceiptText }] },
  { name:'Inventory & Assets', links:[{ route:'inventory', name:'Inventory Overview', icon:Boxes },{ route:'stock-transactions', name:'Stock Transactions', icon:ArrowLeftRight },{ route:'issuances', name:'Issuances', icon:PackageMinus },{ route:'equipment', name:'Equipment', icon:Drill },{ route:'vehicles', name:'Vehicles', icon:CarFront },{ route:'maintenance', name:'Maintenance', icon:Wrench }] },
  { name:'Directories', links:[{ route:'clients', name:'Clients', icon:Building2 },{ route:'personnel', name:'Personnel', icon:Contact }] },
  { name:'Administration', links:[{ route:'reports', name:'Reports & Analytics', icon:ChartColumn },{ route:'activity', name:'Activity Logs', icon:History },{ route:'users', name:'User Management', icon:Users },{ route:'settings', name:'Settings', icon:Settings }] },
  { name:'Support', links:[{ route:'help', name:'Help Center', icon:CircleHelp },{ route:'demo', name:'Demo Center', icon:GraduationCap }] },
]
export const knownRoutes = new Set(navigation.flatMap(group => group.links.map(link => link.route)))
export const labels = Object.fromEntries(navigation.flatMap(group => group.links.map(link => [link.route,link.name])))
export const href = (route: string, id?: string) => route === 'dashboard' ? '/' : '/' + route + (id ? '/' + encodeURIComponent(id) : '')
