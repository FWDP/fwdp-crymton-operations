import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import { type Role, today, round, type Project } from '../domain'
import { uid } from '../repository'
import { type PhaseData, type Key, type Order, type Bill, type CustomerOrder, type Allocation, type Assignment, type Payment, phaseSeed, issued, outstanding, total, type CompanyProfile, defaultCompanyProfile, type Archives, type ArchiveKey, isArchived, companyFor, contactSnapshot } from './model'

export const paths = {
  companies:['new-clients','edit-clients','new-projects'],profile:['edit-company-profile'],restore:['reset-demo-data'],
  dashboard: ['view-dashboard'], project:['new-projects'], customer:['new-customer-orders'],
  request:['new-purchase-requests','submit-request'], conversion:['approve-request','convert-request','order-ordered'],
  assignment:['new-assignments','new-personnel-allocations'], contractor:['issue-subcontractor-billing','pay-subcontractor-billing'],
  billing:['issue-billing'], collection:['pay-billing'], reports:['export-report'],
  lifecycle:['new-customer-orders','link-project','new-purchase-requests','submit-request','approve-request','convert-request','new-assignments','new-personnel-allocations','issue-subcontractor-billing','issue-billing','pay-billing','export-report'],
} as const
export type Path = keyof typeof paths
export interface Event { action:string; id:string; project:string; date:string; name:string; route:string; parent?:string; projects?:string[] }
type Lesson = { path:Path; index:number; paused:boolean; project:string; record:string; assignment:string; customerOrder:string }
type Learning = { welcomed:boolean; tour:number|null; tourActive?:boolean; toured:boolean; lesson:Lesson|null; completed:Path[]; actions:string[] }
const initialLearning:Learning = { welcomed:false,tour:null,toured:false,lesson:null,completed:[],actions:[] }

export function canEdit(role:Role,key:Key) {
  if(role==='Administrator')return true
  if(key==='users')return false
  if(role==='Finance Staff')return key==='billing'||key==='subcontractor-billing'
  if(role==='Operations Staff')return key!=='billing'&&key!=='subcontractor-billing'
  return false
}
const mayApprove = (role:Role) => role==='Administrator'||role==='Management'
const fail = (message:string):never => { throw Error(message) }

interface State {
  data:PhaseData; company:CompanyProfile; archives:Archives; role:Role; dark:boolean; activity:Event[]; learning:Learning; practice:boolean
  saved: {data:PhaseData; activity:Event[];learning:Learning;archives:Archives;company:CompanyProfile}|null
  updateCompany(profile:CompanyProfile):void
  setArchived(key:ArchiveKey,id:string,archived:boolean):void
  prefs(patch:Partial<Pick<State,'role'|'dark'>>):void
  learn(patch:Partial<Learning>):void
  start(path:Path):void
  practiceMode():void
  reset(learningOnly?:boolean):void
  event(event:Event):void
  save<K extends Key>(key:K,row:PhaseData[K][number]):void
  request(id:string, action:'submit'|'approve'|'reject'|'cancel'):void
  convert(id:string,order:Order):void
  order(id:string,status:string):void
  bill(key:'billing'|'subcontractor-billing',id:string,action:'issue'|'cancel'|'pay',payment?:Payment):void
}

function nextLearning(learning:Learning,event:Event):Learning {
  const actions=Array.from(new Set([...learning.actions,event.action]))
  const lesson=learning.lesson
  if(!lesson||lesson.paused||paths[lesson.path][lesson.index]!==event.action) return {...learning,actions}
  if(lesson.project&&event.project&&lesson.project!==event.project)return {...learning,actions}
  if(lesson.project&&event.action==='export-report'&&!event.projects?.includes(lesson.project))return {...learning,actions}
  if(lesson.path==='companies'&&lesson.record&&event.action==='new-projects'&&event.parent!==lesson.record)return {...learning,actions}
  if(lesson.record&&['edit-clients','link-project','submit-request','approve-request','convert-request','order-ordered','pay-billing','pay-subcontractor-billing'].includes(event.action)&&lesson.record!==event.id&&lesson.record!==event.parent)return {...learning,actions}
  if(event.action==='new-personnel-allocations'&&lesson.record&&lesson.record!==event.parent)return {...learning,actions}
  if(lesson.path==='lifecycle'&&event.action==='issue-subcontractor-billing'&&event.parent!==lesson.assignment)return {...learning,actions}
  if(lesson.path==='lifecycle'&&event.action==='issue-billing'&&event.parent!==lesson.customerOrder)return {...learning,actions}
  const index=lesson.index+1
  const record=['new-clients','new-customer-orders','new-purchase-requests','new-assignments','issue-billing','issue-subcontractor-billing','approve-request','convert-request'].includes(event.action)?event.id:lesson.record
  return {...learning,actions,lesson:index===paths[lesson.path].length?null:{...lesson,index,project:event.project||lesson.project,record,assignment:event.action==='new-assignments'?event.id:lesson.assignment,customerOrder:event.action==='new-customer-orders'?event.id:lesson.customerOrder},
    completed:index===paths[lesson.path].length?Array.from(new Set([...learning.completed,lesson.path])):learning.completed}
}

export const usePhase = create<State>()(persist((set,get)=>{
  function commit(data:PhaseData,event:Event) {
    set(s=>({data,activity:[event,...s.activity].slice(0,100),learning:nextLearning(s.learning,event)}))
  }
  function requireEdit(key:Key) { if(!canEdit(get().role,key))fail('Switch to a demo role that can edit these records.') }
  function record<K extends Key>(key:K,row:PhaseData[K][number],action:string,project='',parent?:string) {
    const d=get().data
    const existing=d[key].some(r=>r.id===row.id)
    const rows=existing?d[key].map(r=>r.id===row.id?row:r):[row,...d[key]]
    commit({...d,[key]:rows},{id:row.id,action,name:row.name,project,route:key,date:today(),parent})
  }
  function requireActive(key:Key,id:string,previous?:string) {
    const {data,archives}=get()
    if(!data[key].some(r=>r.id===id))fail('Select an existing record.')
    if(id!==previous&&isArchived(archives,key,id))fail('Select an active record instead of an archived one.')
  }
  function validateOrder(o:Order,previous?:Order) {
    requireActive('projects',o.project,previous?.project)
    if(!o.lines.length||o.lines.some(l=>!l.description.trim()||!l.unit.trim()||!Number.isFinite(l.quantity)||l.quantity<=0||!Number.isFinite(l.price)||l.price<0))fail('Select a project and enter valid line items.')
    if(o.due<o.date)fail('The required date must be on or after the record date.')
    if(o.supplier)requireActive('suppliers',o.supplier,previous?.supplier)
  }
  return {
    data:phaseSeed(),company:defaultCompanyProfile,archives:{},role:'Administrator',dark:false,activity:[],learning:initialLearning,practice:false,saved:null,
    updateCompany:profile=>{
      if(get().role!=='Administrator')fail('Only an Administrator can edit the company profile.')
      const logo=profile.logo
      if(!profile.name.trim())fail('Company name is required.')
      if(logo&&(logo.length>700000||!/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+=*$/.test(logo)))fail('Use a PNG, JPEG or WebP logo under 512 KB.')
      set(s=>({company:{...profile,name:profile.name.trim()},learning:nextLearning(s.learning,{action:'edit-company-profile',id:'',project:'',date:today(),name:profile.name,route:'settings'})}))
    },
    setArchived:(key,id,archived)=>{
      requireEdit(key)
      const s=get()
      const row=s.data[key].find(r=>r.id===id)
      if(!row||isArchived(s.archives,key,id)===archived)return
      const ids=(s.archives[key]??[]).filter(value=>value!==id)
      set({archives:{...s.archives,[key]:archived?[...ids,id]:ids},
        activity:[{id,action:archived?'archive-'+key:'restore-'+key,name:row.name,project:key==='projects'?id:'project' in row?row.project??'':'',route:key,date:today()},...s.activity].slice(0,100)})
    },
    prefs:patch=>set(patch),
    learn:patch=>set(s=>({learning:{...s.learning,...patch}})),
    start:path=>set(s=>({learning:{...s.learning,lesson:{path,index:0,paused:false,project:'',record:'',assignment:'',customerOrder:''}}})),
    practiceMode:()=>set(s=>s.practice&&s.saved?{...s.saved,practice:false,saved:null}:{practice:true,saved:{data:s.data,activity:s.activity,learning:s.learning,archives:s.archives,company:s.company},data:phaseSeed(),activity:[],archives:{},learning:{...initialLearning,welcomed:true}}),
    reset:(learningOnly=false)=>set(s=>{
      if(learningOnly)return {learning:initialLearning}
      const restoreCompleted=s.learning.lesson?.path==='restore'&&!s.learning.lesson.paused
      return {data:phaseSeed(),activity:[],archives:{},company:s.practice?s.company:defaultCompanyProfile,
        learning:{...initialLearning,welcomed:s.practice||restoreCompleted,completed:restoreCompleted?['restore']:[]}}
    }),
    event:event=>set(s=>({learning:nextLearning(s.learning,event)})),
    save:(key,row)=>{
      requireEdit(key)
      const d=get().data
      const existing=d[key].find(r=>r.id===row.id)
      if(existing&&isArchived(get().archives,key,row.id))fail('Restore this record before editing it.')
      const project=key==='projects'?row.id:'project' in row?row.project:''
      let action=existing?'edit-'+key:'new-'+key
      let parent:string|undefined
      let relatedProject=project
      if(key==='projects') {
        const p=row as Project
        parent=p.client
        requireActive('clients',p.client,(existing as Project|undefined)?.client)
        if(existing&&(existing as Project).client!==p.client&&d.billing.some(b=>b.project===p.id&&b.status!=='Draft'))fail('Keep the existing customer on projects with finalized billing.')
        if(p.contract<total(d.billing.filter(b=>b.project===p.id&&issued(b)),b=>b.amount))fail('Contract value cannot be lower than issued billing.')
        if(p.completed&&p.completed<p.start)fail('Actual completion cannot precede the start date.')
        if(p.due<p.start)fail('Target completion cannot precede the start date.')
        if(d['customer-orders'].some(o=>o.project===p.id&&o.client!==p.client))fail('Unlink customer orders before changing this project’s client.')
      }
      if(key==='customer-orders') {
        const o=row as CustomerOrder
        requireActive('clients',o.client,(existing as CustomerOrder|undefined)?.client)
        if(o.project)requireActive('projects',o.project,(existing as CustomerOrder|undefined)?.project)
        const previous=existing as CustomerOrder|undefined
        if(previous&&['Completed','Cancelled'].includes(previous.status))fail('Completed or cancelled customer orders cannot be edited.')
        if(o.status==='Cancelled'&&d.billing.some(b=>b.customerOrder===o.id&&issued(b)))fail('This order has issued billing.')
        const p=d.projects.find(p=>p.id===o.project)
        if(o.project&&p?.client!==o.client)fail('The project must belong to the selected customer.')
        if(d['customer-orders'].some(r=>r.id!==o.id&&r.client===o.client&&r.reference.trim().toLowerCase()===o.reference.trim().toLowerCase()))fail('This customer already has that PO reference.')
        if(d.billing.some(b=>b.customerOrder===o.id&&b.project!==o.project))fail('An order linked to a billing cannot move to a different project.')
        if(existing&&o.project&&!(existing as CustomerOrder).project) action='link-project'
        const snapshot=previous?.snapshot??(['Confirmed','In Progress','Completed'].includes(o.status)?{company:{...get().company,logo:''},counterparty:contactSnapshot(d.clients.find(c=>c.id===o.client))}:undefined)
        record('customer-orders',{...o,snapshot},action,relatedProject)
        return
      }
      if(key==='purchase-requests'||key==='purchase-orders') {
        if(existing&& (existing as Order).status!=='Draft')fail('Only draft records can be edited.')
        validateOrder(row as Order,existing as Order|undefined)
      }
      if(key==='assignments') {
        const a=row as Assignment
        requireActive('projects',a.project,(existing as Assignment|undefined)?.project)
        requireActive('subcontractors',a.subcontractor,(existing as Assignment|undefined)?.subcontractor)
        if(a.due<a.start)fail('Assignment end date cannot precede its start date.')
        const allocated=total(d['personnel-allocations'].filter(r=>r.assignment===a.id),r=>r.amount)
        const billed=total(d['subcontractor-billing'].filter(b=>b.assignment===a.id&&issued(b)),b=>b.amount)
        if(a.amount<Math.max(allocated,billed))fail('The assignment budget must cover existing allocations and issued bills.')
        if(existing&&((existing as Assignment).project!==a.project||(existing as Assignment).subcontractor!==a.subcontractor)&&
          (d['personnel-allocations'].some(r=>r.assignment===a.id)||d['subcontractor-billing'].some(b=>b.assignment===a.id)))fail('Keep the existing project and subcontractor for assignments with related records.')
      }
      if(key==='personnel-allocations') {
        const a=row as Allocation
        requireActive('assignments',a.assignment,(existing as Allocation|undefined)?.assignment)
        const assignment=d.assignments.find(r=>r.id===a.assignment)
        if(!assignment)return fail('Select an assignment.')
        if(a.due<a.start||a.start<assignment.start||a.due>assignment.due)fail('Personnel dates must fall within the assignment.')
        if(round(total(d['personnel-allocations'].filter(r=>r.assignment===a.assignment&&r.id!==a.id),r=>r.amount)+a.amount)>assignment.amount)fail('Personnel allocations exceed the assignment budget.')
        parent=a.assignment
        relatedProject=assignment.project
      }
      if(key==='billing'||key==='subcontractor-billing') {
        const b=row as Bill
        requireActive('projects',b.project,(existing as Bill|undefined)?.project)
        if(existing&&(existing as Bill).status!=='Draft')fail('Only draft bills can be edited.')
        if(b.due<b.date)fail('Payment due date cannot precede the billing date.')
        if(key==='billing'&&b.customerOrder&&!d['customer-orders'].some(o=>o.id===b.customerOrder&&o.project===b.project&&o.status!=='Cancelled'))fail('Select a customer order that belongs to this project.')
        if(key==='subcontractor-billing') {
          requireActive('assignments',b.assignment,(existing as Bill|undefined)?.assignment)
          const a=d.assignments.find(a=>a.id===b.assignment)
          if(!a||a.project!==b.project)fail('Select a matching project assignment.')
        }
        if((key==='billing'?d.billing:d['subcontractor-billing']).some(other=>other.id!==b.id&&other.project===b.project&&other.assignment===b.assignment&&other.reference.toLowerCase()===b.reference.toLowerCase()))fail('This billing reference is already in use.')
      }
      record(key,row,action,relatedProject,parent)
    },
    request:(id,action)=>{
      const o=get().data['purchase-requests'].find(r=>r.id===id)
      if(!o)return fail('Request unavailable.')
      if(action==='approve'||action==='reject') {if(!mayApprove(get().role)||o.status!=='Submitted')fail('A manager can review a submitted request.')}
      else {requireEdit('purchase-requests');if(action==='submit'&&o.status!=='Draft'||action==='cancel'&&!['Draft','Submitted','Approved'].includes(o.status))fail('The request cannot change to this status.')}
      const status={submit:'Submitted',approve:'Approved',reject:'Rejected',cancel:'Cancelled'}[action]
      record('purchase-requests',{...o,status},action+'-request',o.project)
    },
    convert:(id,order)=>{
      requireEdit('purchase-orders')
      const d=get().data
      const request=d['purchase-requests'].find(r=>r.id===id)
      if(!request||request.status!=='Approved'||request.order||d['purchase-orders'].some(o=>o.request===id))return fail('Only an approved request can be converted once.')
      const po={...order,project:request.project,request:id,status:'Draft'}
      validateOrder(po)
      if(!po.supplier)fail('Select a supplier before converting.')
      commit({...d,'purchase-orders':[po,...d['purchase-orders']], 'purchase-requests':d['purchase-requests'].map(r=>r.id===id?{...r,status:'Converted',order:po.id}:r)},
        {action:'convert-request',id:po.id,parent:id,project:po.project,name:po.name,route:'purchase-orders',date:today()})
    },
    order:(id,status)=>{
      const order=get().data['purchase-orders'].find(o=>o.id===id)
      if(!order)return fail('Order unavailable.')
      if(status==='Approved'){if(!mayApprove(get().role))fail('Approval requires Management or Administrator.')}
      else requireEdit('purchase-orders')
      const next:Record<string,string>={Draft:'Approved',Approved:'Ordered',Ordered:'Delivered',Delivered:'Completed'}
      if(next[order.status]!==status&&!(status==='Cancelled'&&['Draft','Approved','Ordered'].includes(order.status)))fail('The order cannot change to this status.')
      const snapshot=order.snapshot??(status==='Ordered'?{company:{...get().company,logo:''},counterparty:contactSnapshot(get().data.suppliers.find(s=>s.id===order.supplier))}:undefined)
      record('purchase-orders',{...order,status,snapshot},'order-'+status.toLowerCase(),order.project,order.request)
    },
    bill:(key,id,action,payment)=>{
      requireEdit(key)
      const d=get().data
      const b=d[key].find(b=>b.id===id)
      if(!b)return fail('Billing unavailable.')
      if(action==='issue') {
        if(b.status!=='Draft')fail('Only drafts can be issued.')
        const ceiling=key==='billing'?d.projects.find(p=>p.id===b.project)?.contract:d.assignments.find(a=>a.id===b.assignment)?.amount
        const amount=total(d[key].filter(r=>issued(r)&&(key==='billing'?r.project===b.project:r.assignment===b.assignment)),r=>r.amount)
        if(ceiling===undefined||round(amount+b.amount)>ceiling)fail('This bill exceeds the remaining budget or contract value.')
        const counterparty=key==='billing'?companyFor(d,b.project):d.subcontractors.find(c=>c.id===d.assignments.find(a=>a.id===b.assignment)?.subcontractor)
        record(key,{...b,status:'Issued',snapshot:{company:{...get().company,logo:''},counterparty:contactSnapshot(counterparty)}},'issue-'+key,b.project,key==='billing'?b.customerOrder:b.assignment)
      } else if(action==='pay') {
        if(!payment||!issued(b)||!Number.isFinite(payment.amount)||payment.amount<=0||payment.amount>outstanding(b)||round(payment.amount)!==payment.amount||!/^\d{4}-\d{2}-\d{2}$/.test(payment.date)||payment.date<b.date||!payment.reference.trim())return fail('Enter a valid payment after the billing date within the outstanding balance.')
        if(d[key].some(row=>row.payments.some(p=>p.reference.trim().toLowerCase()===payment.reference.trim().toLowerCase())))fail('This payment reference is already recorded for the bill.')
        record(key,{...b,payments:[...b.payments,{...payment,reference:payment.reference.trim()}]},'pay-'+key,b.project,b.assignment)
      } else {
        if(b.status==='Cancelled'||b.payments.length)fail('Only bills without payments can be cancelled.')
        record(key,{...b,status:'Cancelled'},'cancel-'+key,b.project,b.assignment)
      }
    },
  }
},{name:'fwdp-crymton-phase1-v1',storage:createJSONStorage(()=>localStorage),skipHydration:true,merge:(persisted,current)=>{
  const previous=persisted as Partial<State>|undefined
  return {...current,...previous,saved:previous?.saved?{...previous.saved,archives:previous.saved.archives??{},company:previous.saved.company??defaultCompanyProfile}:null}
}}))

export const newId=(key:Key)=>uid(({projects:'PRJ','customer-orders':'CPO','purchase-requests':'PR','purchase-orders':'PO',assignments:'ASN','personnel-allocations':'ALLOC',billing:'INV','subcontractor-billing':'SB'} as Partial<Record<Key,string>>)[key]??key.slice(0,3).toUpperCase())
