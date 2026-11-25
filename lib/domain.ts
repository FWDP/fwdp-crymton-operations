export const branding = { name: 'CRYMTON', partner: 'FWDP', workspace: 'Operations Workspace' }
export const projectStatuses = ['Draft', 'Pending', 'Scheduled', 'Ongoing', 'On Hold', 'Completed', 'Cancelled'] as const
export const roles = ['Administrator', 'Management', 'Operations Staff', 'Finance Staff'] as const
export type Role = typeof roles[number]

export interface Base { id: string; name: string }
export interface Project extends Base {
  client: string; location: string; scope: string; reference: string; manager: string;
  contact?: string; phone?: string; personnel?: string; notes?: string; completed?: string;
  contract: number; adjustment?: number; start: string; due: string; progress: number;
  status: typeof projectStatuses[number]; priority: string;
}
export interface Item extends Base { category: string; unit: string; stock: number; minimum: number; cost: number; location?: string }
export interface OrderLine { item: string; description?: string; quantity: number; cost: number; received: number }
export interface Order extends Base {
  project: string; supplier: string; date: string; due: string;
  terms?: string; discount?: number; vatRate?: number; deliveries?: { reference:string; date:string; quantities:number[] }[];
  status: 'Draft' | 'Pending Approval' | 'Approved' | 'Issued' | 'Partially Received' | 'Received' | 'Closed' | 'Cancelled';
  lines: OrderLine[]; notes?: string;
}
export interface Payment { date: string; amount: number; reference: string }
export interface Bill extends Base {
  project: string; date: string; due: string; amount: number; retention: number;
  released: number; paid: number; tax: number; vat?: number; other?: number; inclusive?: boolean; payments?: Payment[]; releases?: Payment[]; type: string; status: 'Draft' | 'Issued' | 'Void';
}
export interface Expense extends Base { project: string; date: string; category: string; amount: number; reference?: string; assignment?: string; vehicle?: string }
export interface Movement extends Base { item: string; project: string; order?: string; date: string; quantity: number; cost: number; source?: string; type: 'Receipt' | 'Issue' | 'Return' | 'Adjustment'; reference: string }
export interface Directory extends Base { category: string; contact: string; location: string; status: string; project?: string; due?: string; amount?: number; notes?: string; phone?: string; email?: string; asset?: string; serial?: string; acquired?: string; condition?: string; plate?: string; make?: string; model?: string; mileage?: number; registration?: string; completed?: string; nextService?: string }
export interface Activity extends Base { date: string; route: string; record: string; linkRecord?: string; verb: string }
export const directories = ['suppliers','subcontractors','equipment','vehicles','maintenance','clients','personnel','users','milestones','documents','assignments','trips'] as const
export type DirectoryKey = typeof directories[number]
export type BusinessData = Record<DirectoryKey, Directory[]> & {
  projects: Project[]; inventory: Item[]; orders: Order[]; billing: Bill[]; expenses: Expense[]; movements: Movement[]; activity: Activity[];
}
export const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Manila', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date())
export const money = (value: number) => new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP', maximumFractionDigits: 2 }).format(value)
export const round = (value: number) => Math.round((value + Number.EPSILON) * 100) / 100
export const total = <T>(records: T[], get: (record: T) => number) => round(records.reduce((sum, record) => sum + get(record), 0))
export const stock = (data: BusinessData, item: Item) => item.stock + total(data.movements.filter(m => m.item === item.id), m => m.quantity)
export function orderTotals(order: Order) {
  const subtotal = total(order.lines, line => line.quantity * line.cost)
  const discount = order.discount ?? 0
  const tax = round((subtotal - discount) * (order.vatRate ?? 0) / 100)
  return { subtotal, discount, tax, grandTotal: round(subtotal - discount + tax) }
}
export const orderValue = (order: Order) => orderTotals(order).grandTotal
export const receivable = (bill: Bill) => bill.status === 'Issued' ? round(bill.amount - bill.retention + bill.released - bill.tax - bill.paid) : 0
export const billStatus = (bill: Bill) => bill.status !== 'Issued' ? bill.status : receivable(bill) === 0 ? 'Paid' : bill.due < today() ? 'Overdue' : bill.paid > 0 ? 'Partially Paid' : 'Unpaid'
export const contractorBalance = (data:BusinessData, assignment:Directory) => round((assignment.amount??0) - total(data.expenses.filter(e => e.assignment === assignment.id), e => e.amount))
export const orderNext: Partial<Record<Order['status'], Order['status']>> = { Draft: 'Pending Approval', 'Pending Approval': 'Approved', Approved: 'Issued' }
export function financial(data: BusinessData, project: Project) {
  const bills = data.billing.filter(b => b.project === project.id && b.status === 'Issued')
  const expenses = data.expenses.filter(e => e.project === project.id)
  const contract = round(project.contract + (project.adjustment ?? 0))
  const billed = total(bills, b => b.amount)
  const collections = total(bills, b => b.paid)
  const material = total(data.movements.filter(m => ['Issue','Return'].includes(m.type) && m.project === project.id), m => -m.quantity * m.cost)
  const tax = total(bills, b => b.tax)
  const cost = round(material + total(expenses, e => e.amount))
  const profit = round(contract - cost - tax)
  return {
    contract, billed, collections, material, tax, cost, profit,
    margin: contract ? round(profit / contract * 100) : 0,
    outstanding: total(bills, receivable),
    retention: total(bills, b => b.retention - b.released),
    unbilled: round(contract - billed),
    downPayment: total(bills.filter(b => b.type === 'Down payment'), b => b.amount),
    committed: total(data.orders.filter(o => o.project === project.id && ['Approved','Issued','Partially Received'].includes(o.status)), o => total(o.lines, l => (l.quantity - l.received) * l.cost) * (orderValue(o) / (orderTotals(o).subtotal || 1))),
  }
}
