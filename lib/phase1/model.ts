import { demo } from '../seed'
import { type Project, type Directory, round, today } from '../domain'

export interface CompanyProfile { name:string; address:string; email:string; phone:string; logo:string }
export const defaultCompanyProfile:CompanyProfile={name:'CRYMTON',address:'',email:'',phone:'',logo:''}
export interface ContactSnapshot { name:string; address:string; email?:string; phone?:string; contact?:string }
export interface DocumentSnapshot { company:CompanyProfile; counterparty?:ContactSnapshot }
export const contactSnapshot = (d:Directory|undefined):ContactSnapshot|undefined =>
  d ? {name:d.name,address:d.location,email:d.email,phone:d.phone,contact:d.contact} : undefined

export interface Line { description:string; unit:string; quantity:number; price:number }
export interface Order {
  id:string; name:string; project:string; date:string; due:string; status:string; notes:string
  supplier:string; lines:Line[]; requester:string; request:string; order:string; snapshot?:DocumentSnapshot
}
export interface CustomerOrder { id:string; name:string; reference:string; client:string; project:string; date:string; due:string; amount:number; status:string; notes:string; snapshot?:DocumentSnapshot }
export interface Assignment { id:string; name:string; project:string; subcontractor:string; start:string; due:string; amount:number; status:string }
export interface Allocation { id:string; name:string; assignment:string; role:string; start:string; due:string; amount:number; status:string }
export interface Payment { date:string; reference:string; amount:number }
export interface Bill { id:string; name:string; reference:string; project:string; customerOrder:string; assignment:string; date:string; due:string; type:string; amount:number; status:string; notes:string; payments:Payment[]; snapshot?:DocumentSnapshot }
export interface PhaseData {
  projects:Project[]; clients:Directory[]; suppliers:Directory[]; subcontractors:Directory[]; users:Directory[]
  'customer-orders':CustomerOrder[]; 'purchase-requests':Order[]; 'purchase-orders':Order[]
  assignments:Assignment[]; 'personnel-allocations':Allocation[]; 'subcontractor-billing':Bill[]; billing:Bill[]
}
export type Key = keyof PhaseData
export const archiveKeys=['clients','projects','suppliers','subcontractors','assignments','personnel-allocations','users'] as const satisfies readonly Key[]
export type ArchiveKey = typeof archiveKeys[number]
export type Archives = Partial<Record<Key,string[]>>
export const isArchiveKey=(key:Key):key is ArchiveKey=>archiveKeys.some(k=>k===key)
export const isArchived=(archives:Archives,key:Key,id:string)=>archives[key]?.includes(id)??false
export const companyFor=(data:PhaseData,project:string)=>data.clients.find(c=>c.id===data.projects.find(p=>p.id===project)?.client)

export const total = <T>(rows:T[], value:(row:T)=>number) => round(rows.reduce((sum,row)=>sum+value(row),0))
export const orderTotal = (r:Order) => total(r.lines,l=>l.quantity*l.price)
export const paid = (b:Bill) => total(b.payments,p=>p.amount)
export const issued = (b:Bill) => b.status==='Issued'
export const outstanding = (b:Bill) => issued(b)?round(b.amount-paid(b)):0
export const billStatus = (b:Bill) => !issued(b)?b.status:outstanding(b)===0?'Paid':b.due<today()?'Overdue':paid(b)>0?'Partially Paid':'Issued'
export const budgetUsed = (d:PhaseData,id:string) => total(d['personnel-allocations'].filter(a=>a.assignment===id),a=>a.amount)
export const daySpan = (start:string,end:string) => Math.round((Date.parse(end)-Date.parse(start))/86400000)

export function phaseSeed():PhaseData {
  const d=demo()
  const projects=d.projects.map(p=>({...p,reference:''}))
  const suppliers=d.suppliers.slice(0,10)
  const customerOrders=projects.slice(0,15).map((p,i)=>({
    id:'CPO-'+(101+i),reference:'CUSTOMER-'+(1001+i),name:p.scope,client:p.client,project:p.id,date:p.start,due:p.due,
    status:p.status==='Completed'?'Completed':'Confirmed',amount:p.contract,notes:'',
  }))
  const orders=d.orders.map((o,i):Order=>({
    id:o.id,name:o.name,project:o.project,date:o.date,due:o.due,supplier:suppliers[i%suppliers.length].id,
    notes:'',requester:'',request:i<4?'PR-'+(101+i):'',order:'',
    status:['Ordered','Delivered','Ordered','Draft','Completed'][i%5],
    lines:o.lines.map(l=>({description:d.inventory.find(m=>m.id===l.item)!.name,unit:'Piece',quantity:l.quantity,price:l.cost})),
  }))
  const requests=orders.slice(0,15).map((o,i)=>({
    ...o,id:'PR-'+(101+i),name:'Request for '+o.lines[0].description.toLowerCase(),requester:projects[i].manager,
    status:i<4?'Converted':(['Submitted','Approved','Draft'] as const)[i%3],request:'',order:i<4?o.id:'',
  }))
  const assignments=d.assignments.map((a,i)=>({
    id:a.id,name:a.name,project:a.project!,subcontractor:a.contact,start:projects[i].start,due:projects[i].due,amount:a.amount!,status:a.status,
  }))
  const allocations=assignments.flatMap((a,i)=>['Lead technician','Technician'].map((role,j)=>({
    id:'ALLOC-'+(201+i*2+j),name:['Ari Reyes','Mika Cruz','Rene Santos','Jo Diaz'][((i*2+j)%4)]+' '+(i+1),assignment:a.id,
    role,start:a.start,due:a.due,amount:j===0?20000:i%2===0?a.amount-20000:10000,status:'Active',
  })))
  const subcontractorBills=Array.from({length:15},(_,i):Bill=>{
    const a=assignments[i%assignments.length]
    return {id:'SB-'+(301+i),reference:'SC-BILL-'+(301+i),name:'Installation services '+(i+1),project:a.project,
      customerOrder:'',assignment:a.id,date:a.start,due:a.due,amount:10000+i*500,status:'Issued',type:'Progress Billing',notes:'',
      payments:i%3?[{amount:5000,date:a.start,reference:'SC-PAY-'+(301+i)}]:[]}
  })
  const billing=d.billing.map((b,i):Bill=>({
    id:b.id,reference:b.id,name:b.name,project:b.project,customerOrder:customerOrders.find(c=>c.project===b.project)?.id??'',
    assignment:'',date:b.date,due:b.due,type:b.type==='Down payment'?'Down Payment':'Progress Billing',amount:b.amount,status:'Issued',notes:'',
    payments:b.paid?[{amount:i%7===0?b.amount:b.paid,date:b.date,reference:'PAY-'+(301+i)}]:[],
  }))
  return { projects, clients:d.clients, suppliers, subcontractors:d.subcontractors, users:d.users,
    'customer-orders':customerOrders,'purchase-requests':requests,'purchase-orders':orders,assignments,
    'personnel-allocations':allocations,'subcontractor-billing':subcontractorBills,billing }
}
