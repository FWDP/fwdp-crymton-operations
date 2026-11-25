import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import { demo } from './seed'
import { type BusinessData, type Order, type Bill, type Movement, type Role, type Activity, stock, receivable, financial, orderNext, today, round, orderTotals, contractorBalance } from './domain'

type Key = Exclude<keyof BusinessData, 'activity'>
export type Event = { verb: string; record: string; project?: string }
export type Learning = { welcomed: boolean; visited: boolean; toured: boolean; tourStep?: number; tourActive?: boolean; tutorial: string; step: number; active: boolean; project: string; order: string; bill: string; completed: string[]; feedback: { article: string; helpful: boolean; comment: string; date: string }[] }
const learningInitial: Learning = { welcomed: false, visited: false, toured: false, tutorial: '', step: 0, active: false, project: '', order: '', bill: '', completed: [], feedback: [] }

export const tutorials = {
  project: { name: 'Create a project', steps: [['projects','project-created','Create a project using New project.']] },
  purchasing: { name: 'Purchase materials', steps: [['purchase-orders','order-created','Create a purchase order with a project, supplier and material.'],['purchase-orders','order-approved','Open your order, submit it for approval, then approve it.']] },
  receiving: { name: 'Receive a supplier delivery', steps: [['purchase-orders','partially-received','Open an issued order and receive fewer units than its outstanding quantity.'],['purchase-orders','order-received','Receive the remaining units and verify the order shows Received.']] },
  issuance: { name: 'Issue inventory to a project', steps: [['issuances','stock-issued','Use New issuance to assign available material to a project.']] },
  billing: { name: 'Bill and collect payment', steps: [['billing','bill-issued','Create and issue a project billing record.'],['billing','payment-recorded','Open the issued bill and record a payment.']] },
  lifecycle: { name: 'Complete business lifecycle', steps: [['projects','project-created','Create a project.'],['purchase-orders','order-created','Create a purchase order for the same project.'],['purchase-orders','order-approved','Submit and approve that purchase order.'],['purchase-orders','order-received','Issue the order and receive the full delivery.'],['issuances','stock-issued','Issue materials to the same project.'],['billing','bill-issued','Create and issue a bill for the same project.'],['billing','payment-recorded','Record a payment on that bill.']] },
} as const
export type Tutorial = keyof typeof tutorials

function advance(learning: Learning, event: Event): Learning {
  if (!learning.active || !learning.tutorial) return learning
  const tutorial = tutorials[learning.tutorial as Tutorial]
  if (tutorial.steps[learning.step]?.[1] !== event.verb) return learning
  if (learning.project && learning.project !== event.project) return learning
  if (learning.order && event.verb.startsWith('order-') && learning.order !== event.record) return learning
  if (learning.order && event.verb === 'partially-received' && learning.order !== event.record) return learning
  if (learning.bill && event.verb === 'payment-recorded' && learning.bill !== event.record) return learning
  const step = learning.step + 1
  return {
    ...learning, step, active: step < tutorial.steps.length,
    project: event.project ?? learning.project,
    order: ['order-created','partially-received'].includes(event.verb) ? event.record : learning.order,
    bill: event.verb === 'bill-issued' ? event.record : learning.bill,
    completed: step === tutorial.steps.length ? Array.from(new Set([...learning.completed, learning.tutorial])) : learning.completed,
  }
}

const routeByKey: Record<Key,string> = { projects:'projects', orders:'purchase-orders', billing:'billing', inventory:'inventory', movements:'stock-transactions', expenses:'expenses', suppliers:'suppliers', subcontractors:'subcontractors', equipment:'equipment', vehicles:'vehicles', maintenance:'maintenance', clients:'clients', personnel:'personnel', users:'users', milestones:'projects', documents:'projects', assignments:'projects', trips:'vehicles' }

interface Workspace {
  data: BusinessData
  learning: Learning
  role: Role
  dark: boolean
  practice: boolean
  savedData: BusinessData | null
  setRole(role: Role): void
  toggleDark(): void
  togglePractice(): void
  learn(patch: Partial<Learning>): void
  startTutorial(tutorial: Tutorial): void
  reset(): void
  resetLearning(): void
  importProjects(rows: BusinessData['projects']): void
  save<K extends Key>(key: K, row: BusinessData[K][number]): void
  transition(id: string, action: 'next' | 'cancel' | 'close'): void
  receive(id: string, quantities: number[], reference: string): void
  issue(row: Movement): void
  billAction(id: string, action: 'issue' | 'pay' | 'release' | 'void', amount?: number, reference?: string): void
}
export const uid = (prefix: string) => `${prefix}-${crypto.randomUUID().slice(0,8).toUpperCase()}`
const localRepository = createJSONStorage(() => localStorage)

export const useWorkspace = create<Workspace>()(persist((set, get) => {
  function commit(data: BusinessData, route: string, record: string, name: string, verb: string, project?: string, linkRecord?: string) {
    const entry: Activity = { id: uid('ACT'), date: today(), route, record, linkRecord, name, verb }
    set(state => ({ data: { ...data, activity: [entry, ...data.activity] }, learning: advance(state.learning, { verb, record, project }) }))
  }
  function orderValueFactor(order:Order) {
    const amounts=orderTotals(order)
    return amounts.subtotal ? amounts.grandTotal / amounts.subtotal : 0
  }
  function updateOrder(data: BusinessData, order: Order, verb: string) {
    commit({ ...data, orders: data.orders.map(o => o.id === order.id ? order : o) }, 'purchase-orders', order.id, order.name, verb, order.project)
  }
  return {
    data: demo(), learning: learningInitial, role: 'Administrator', dark: false, practice: false, savedData: null,
    setRole: role => set({ role }),
    toggleDark: () => set(state => ({ dark: !state.dark })),
    togglePractice: () => set(state => ({ practice: !state.practice, data: state.practice ? state.savedData ?? demo() : demo(), savedData: state.practice ? null : state.data, learning: { ...state.learning, tutorial: '', step: 0, active: false, project: '', order: '', bill: '' } })),
    learn: patch => set(state => ({ learning: { ...state.learning, ...patch } })),
    startTutorial: tutorial => set(state => ({ learning: { ...state.learning, tutorial, active: true, step: 0, project: '', order: '', bill: '' } })),
    resetLearning: () => set({ learning: learningInitial }),
    importProjects: rows => {
      const { data } = get()
      if (!rows.length) throw Error('No valid projects to import.')
      const names = [...data.projects, ...rows].map(p => p.client+'|'+p.name.trim().toLowerCase())
      if (names.length !== new Set(names).size) throw Error('Resolve duplicate project names before importing.')
      commit({ ...data, projects: [...data.projects, ...rows] }, 'projects', rows[0].id, rows.length+' projects imported', 'projects-imported')
    },
    reset: () => set({ data: demo(), learning: learningInitial, practice: false, savedData: null }),
    save: (key, row) => {
      const { data } = get()
      const existing = data[key].some(r => r.id === row.id)
      if (key === 'orders' && existing && data.orders.find(r => r.id === row.id)?.status !== 'Draft') throw Error('Only draft orders can be edited.')
      if (key === 'billing' && existing && data.billing.find(r => r.id === row.id)?.status !== 'Draft') throw Error('Only draft bills can be edited.')
      if (key === 'orders') {
        const order = row as Order
        const { subtotal, discount } = orderTotals(order)
        if (discount > subtotal) throw Error('Discount cannot exceed the order subtotal.')
      }
      if (key === 'billing') {
        const bill = row as Bill
        if (bill.retention + bill.tax > bill.amount) throw Error('Retention and withholding cannot exceed the billed amount.')
      }
      if (key === 'expenses') {
        const expense = row as BusinessData['expenses'][number]
        if (expense.assignment) {
          const assignment = data.assignments.find(a => a.id === expense.assignment && a.project === expense.project)
          const previous = data.expenses.find(e => e.id === expense.id && e.assignment === expense.assignment)
          if (!assignment || expense.amount > contractorBalance(data,assignment) + (previous?.amount??0)) throw Error('Contractor payment exceeds the unpaid assignment balance.')
        }
      }
      if (key === 'assignments' && existing) {
        const assignment = row as BusinessData['assignments'][number]
        const payments = data.expenses.filter(e=>e.assignment===assignment.id)
        if (payments.some(e=>e.project!==assignment.project) || payments.reduce((n,e)=>n+e.amount,0) > (assignment.amount??0)) throw Error('Keep the project and committed amount consistent with payments already recorded.')
      }
      if (key === 'equipment' || key === 'vehicles') {
        const asset = row as BusinessData['equipment'][number]
        const previous = (key === 'equipment' ? data.equipment : data.vehicles).find(r => r.id === asset.id)
        if (asset.project && !['In Use','Assigned'].includes(asset.status)) throw Error('Select Assigned or In Use to link this asset to a project.')
        if (previous?.project && asset.project && previous.project !== asset.project) throw Error('Return the asset before assigning it to a different project.')
      }
      if (key === 'trips') {
        const trip = row as BusinessData['trips'][number]
        if (!data.vehicles.some(vehicle => vehicle.id === trip.asset)) throw Error('Select a valid vehicle.')
      }
      const records = [...data[key].filter(r => r.id !== row.id), row]
      const project = key === 'projects' ? row.id : 'project' in row ? row.project : undefined
      commit({ ...data, [key]: records }, routeByKey[key], row.id, row.name, existing ? 'record-updated' : key === 'projects' ? 'project-created' : key === 'orders' ? 'order-created' : 'record-created', project, key==='trips' && 'asset' in row ? row.asset : ['milestones','documents','assignments'].includes(key) ? project : undefined)
    },
    transition: (id, action) => {
      const { data, role } = get()
      const order = data.orders.find(o => o.id === id)
      if (!order) throw Error('Purchase order not found.')
      const status = action === 'next' ? orderNext[order.status] : action === 'close' ? order.status === 'Received' ? 'Closed' : undefined : ['Draft','Pending Approval','Approved','Issued'].includes(order.status) ? 'Cancelled' : undefined
      if (!status) throw Error('This order cannot change to that status.')
      if (status === 'Approved' && !['Administrator','Management'].includes(role)) throw Error('Switch to Administrator or Management to approve orders.')
      updateOrder(data, { ...order, status }, status === 'Approved' ? 'order-approved' : 'order-updated')
    },
    receive: (id, quantities, reference) => {
      const { data } = get()
      const order = data.orders.find(o => o.id === id)
      if (!order || !['Issued','Partially Received'].includes(order.status)) throw Error('Issue the purchase order before receiving it.')
      if (!reference.trim() || quantities.length !== order.lines.length || !quantities.some(q => q > 0) || quantities.some((q,i) => !Number.isSafeInteger(q) || q < 0 || q > order.lines[i].quantity - order.lines[i].received)) throw Error('Enter a delivery reference and quantities within the outstanding balance.')
      if (order.deliveries?.some(d=>d.reference.toLowerCase()===reference.trim().toLowerCase()) || data.movements.some(m => m.order === id && m.reference.toLowerCase() === reference.trim().toLowerCase())) throw Error('This delivery reference was already recorded for the order.')
      const lines = order.lines.map((line,i) => ({ ...line, received: line.received + quantities[i] }))
      const movements = order.lines.flatMap((line,i): Movement[] => quantities[i] && line.item ? [{ id: uid('MOV'), name: 'Supplier delivery', order: id, project: order.project, item: line.item, date: today(), quantity: quantities[i], cost: line.cost, reference: reference.trim(), type: 'Receipt' }] : [])
      const netFactor = orderValueFactor(order)
      const expenses = order.lines.flatMap((line,i): BusinessData['expenses'] => quantities[i] && !line.item ? [{
        id: uid('EXP'), name: line.description ?? 'Non-stock purchase', project: order.project, date: today(), category: 'Other',
        amount: round(quantities[i] * line.cost * netFactor), reference: reference.trim(),
      }] : [])
      const deliveries = [...(order.deliveries ?? []), { reference: reference.trim(), date: today(), quantities }]
      const done = lines.every(line => line.received === line.quantity)
      updateOrder({ ...data, movements: [...movements, ...data.movements], expenses: [...expenses, ...data.expenses] }, { ...order, lines, deliveries, status: done ? 'Received' : 'Partially Received' }, done ? 'order-received' : 'partially-received')
    },
    issue: row => {
      const { data } = get()
      const item = data.inventory.find(i => i.id === row.item)
      if (!item || !Number.isSafeInteger(row.quantity) || !row.quantity || stock(data,item) + row.quantity < 0) throw Error('Quantity would exceed available stock.')
      if (row.type === 'Issue' && (row.quantity >= 0 || !data.projects.some(p => p.id === row.project))) throw Error('Choose a project and enter a positive issuance quantity.')
      let cost = item.cost
      if (row.type === 'Return') {
        const original = data.movements.find(m => m.id === row.source && m.type === 'Issue' && m.item === row.item && m.project === row.project)
        const returned = data.movements.filter(m => m.source === row.source && m.type === 'Return').reduce((sum,m) => sum + m.quantity,0)
        if (!original || row.quantity <= 0 || row.quantity + returned > -original.quantity) throw Error('Return quantity exceeds the unreturned issuance balance.')
        cost = original.cost
      }
      if (data.movements.some(m => m.type === row.type && m.item === row.item && m.reference.toLowerCase() === row.reference.toLowerCase())) throw Error('A movement for this material already uses that reference.')
      commit({ ...data, movements: [{ ...row, cost }, ...data.movements] }, row.type === 'Issue' ? 'issuances' : 'stock-transactions', row.id, row.name, row.type === 'Issue' ? 'stock-issued' : 'stock-adjusted', row.project || undefined)
    },
    billAction: (id, action, value = 0, reference = '') => {
      const { data } = get()
      const bill = data.billing.find(b => b.id === id)
      if (!bill) throw Error('Billing record not found.')
      const amount = round(value)
      const key = action === 'pay' ? 'payments' : 'releases'
      if (action === 'pay' || action === 'release') {
        if (!reference.trim()) throw Error('Enter a reference for this transaction.')
        if (bill[key]?.some(entry => entry.reference.toLowerCase() === reference.trim().toLowerCase())) throw Error('This reference is already recorded.')
      }
      const transaction = { amount, reference: reference.trim(), date: today() }
      let result: Bill
      let verb: string
      if (action === 'issue' && bill.status === 'Draft') {
        const project = data.projects.find(p => p.id === bill.project)
        if (!project || bill.amount > financial(data, project).unbilled) throw Error('This bill exceeds the remaining unbilled contract amount.')
        result = { ...bill, status: 'Issued' }; verb = 'bill-issued'
      } else if (action === 'pay' && bill.status === 'Issued' && amount > 0 && amount <= receivable(bill)) {
        result = { ...bill, paid: round(bill.paid + amount), payments: [...(bill.payments ?? []), transaction] }; verb = 'payment-recorded'
      } else if (action === 'release' && bill.status === 'Issued' && amount > 0 && amount <= round(bill.retention - bill.released)) {
        result = { ...bill, released: round(bill.released + amount), releases: [...(bill.releases ?? []), transaction] }; verb = 'retention-released'
      } else if (action === 'void' && bill.status !== 'Void' && bill.paid === 0 && bill.released === 0) {
        result = { ...bill, status: 'Void' }; verb = 'bill-voided'
      } else {
        throw Error('Check the document status and enter an amount within the available balance.')
      }
      commit({ ...data, billing: data.billing.map(b => b.id === id ? result : b) }, 'billing', id, bill.name, verb, bill.project)
    },
  }
}, { name: 'fwdp-crymton-v1', storage: localRepository, skipHydration: true }))
