'use client'

import { useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, Plus } from 'lucide-react'
import { Table, Badge, RecordLink, type Column } from '../shared'
import { Button } from '../ui/button'
import { Editor } from '../forms'
import { canEdit, usePhase } from '@/lib/phase1/store'
import { type Key, type PhaseData, type Order, type Bill, type CustomerOrder, type Assignment, type Allocation, billStatus, orderTotal, paid, outstanding, budgetUsed, total, issued, daySpan, companyFor, isArchived, isArchiveKey } from '@/lib/phase1/model'
import { money, today, type Project, type Directory } from '@/lib/domain'
import { phaseLabels } from '@/lib/edition'
import { CompanyHeading } from './company-profile'
import { projectSummary } from './overview'
import { PhaseEditor, registryNames, field, calendar, numeric } from './editor'

type Row = PhaseData[Key][number]
const value = (label:string,v:string|number|undefined):[string,React.ReactNode]=>[label,v||v===0?v:'—']
export const displayName = (data:PhaseData,key:Key,id:string) => data[key].find(r=>r.id===id)?.name??''
const statusOf = (row:Row) => 'payments' in row ? billStatus(row) : row.status
const column = (key:string,name:string,value:Column<Row>['value'],render?:Column<Row>['render']):Column<Row>=>({key,name,value,render})
const cashColumn = (key:string,name:string,value:(r:Row)=>number):Column<Row>=>({key,name,value,numeric:true,render:r=>money(value(r))})
export function Details({fields}:{fields:[string,React.ReactNode][]}) {
  return <dl className="panel details">{fields.map(([name,value])=><div key={name}><dt>{name}</dt><dd>{value??'—'}</dd></div>)}</dl>
}
const editRole = (role:string) => ['Administrator','Management'].includes(role)
const descriptions:Partial<Record<Key,string>>={
  clients:'Manage companies and review their linked projects, orders, and bills.',
  projects:'Monitor contract value, milestones in delivery, dates and physical progress.',
  'customer-orders':'Register orders received from customers and link them to projects.',
  'purchase-requests':'Submit and approve internal requests for goods and services.',
  'purchase-orders':'Track orders issued to suppliers and their delivery status.',
  assignments:'Monitor subcontractor scopes, project assignments and budgets.',
  'personnel-allocations':'Track individual budgets within subcontractor assignments.',
  'subcontractor-billing':'Track issued bills, payments and outstanding balances.',
  billing:'Issue project bills and record customer collections.',
}

export function RecordTable({module,rows}:{module:Key;rows:Row[]}) {
  const data=usePhase(s=>s.data)
  const archives=usePhase(s=>s.archives)
  const status=(r:Row)=>isArchived(archives,module,r.id)?'Archived':statusOf(r)
  const columns:Column<Row>[]=[
    column('name',registryNames[module],r=>r.id+' '+r.name+('reference' in r?' '+r.reference:''),r=><><RecordLink route={module} id={r.id}>{r.name}</RecordLink><small className="cell-sub">{'reference' in r?r.reference:r.id}</small></>),
    column('status','Status',status,r=><Badge>{status(r)}</Badge>),
  ]
  if(module==='projects')columns.push(column('customer','Customer',r=>displayName(data,'clients',(r as Project).client)),column('due','Target completion',r=>(r as Project).due),column('progress','Progress (%)',r=>(r as Project).progress),cashColumn('value','Contract value',r=>(r as Project).contract))
  else if(module==='purchase-orders'||module==='purchase-requests')columns.push(column('project','Project',r=>displayName(data,'projects',(r as Order).project)),column('date','Date',r=>(r as Order).date),column('supplier','Supplier',r=>displayName(data,'suppliers',(r as Order).supplier)),cashColumn('amount','Total',r=>orderTotal(r as Order)))
  else if(module==='customer-orders')columns.push(column('client','Customer',r=>displayName(data,'clients',(r as CustomerOrder).client)),column('project','Project',r=>displayName(data,'projects',(r as CustomerOrder).project)),column('date','PO date',r=>(r as CustomerOrder).date),cashColumn('amount','PO amount',r=>(r as CustomerOrder).amount))
  else if(module==='assignments')columns.push(column('subcontractor','Subcontractor',r=>displayName(data,'subcontractors',(r as Assignment).subcontractor)),column('project','Project',r=>displayName(data,'projects',(r as Assignment).project)),cashColumn('amount','Budget',r=>(r as Assignment).amount),cashColumn('allocated','Personnel allocated',r=>budgetUsed(data,r.id)))
  else if(module==='personnel-allocations') columns.push(column('assignment','Assignment',r=>displayName(data,'assignments',(r as Allocation).assignment)),column('role','Work description',r=>(r as Allocation).role),cashColumn('amount','Individual budget',r=>(r as Allocation).amount))
  else if(module==='billing'||module==='subcontractor-billing') columns.push(...(module==='billing'?[column('customer','Customer',r=>companyFor(data,(r as Bill).project)?.name??'')]:[]),column('project','Project',r=>displayName(data,'projects',(r as Bill).project)),column('date','Billing date',r=>(r as Bill).date),column('due','Due date',r=>(r as Bill).due),cashColumn('amount','Bill amount',r=>(r as Bill).amount),cashColumn('paid','Paid',r=>paid(r as Bill)),cashColumn('open','Outstanding',r=>outstanding(r as Bill)))
  else columns.push(column('category','Category',r=>(r as Directory).category),column('contact','Contact',r=>(r as Directory).contact??''),column('location','Location',r=>(r as Directory).location??''))
  if(module==='clients')columns.push(column('phone','Phone',r=>(r as Directory).phone??''),column('email','Email',r=>(r as Directory).email??''))
  return <Table rows={rows} columns={columns} searchLabel={'Search '+(phaseLabels[module]??'records').toLowerCase()} />
}

export function Registry({module,id,assignment,project}:{module:Key|'collections';id?:string;assignment?:string;project?:string}) {
  const {data,company,archives,role,request,order,bill,activity,setArchived}=usePhase()
  const key=module==='collections'?'billing':module
  const row=id?data[key].find(r=>r.id===id):undefined
  const permitted=canEdit(role,key)
  const [editor,setEditor]=useState<{module:Key;row?:Row;from?:Order;project?:string;assignment?:string;customerOrder?:string}|null>(null)
  const [showArchived,setShowArchived]=useState(false)
  const archived=!!row&&isArchived(archives,key,row.id)
  const [payment,setPayment]=useState(false)
  const [filter,setFilter]=useState('')
  const [clientFilter,setClientFilter]=useState('')
  const [projectFilter,setProjectFilter]=useState(project??'')
  const [fromDate,setFromDate]=useState('')
  const [toDate,setToDate]=useState('')
  const [notice,setNotice]=useState('')
  const [error,setError]=useState('')
  const [tab,setTab]=useState('Overview')
  const run=(fn:()=>void)=>{
    try{fn();setError('');setNotice('Record updated.')}catch(e){setNotice('');setError(e instanceof Error?e.message:'Unable to update the record.')}
  }
  const go=(route:Key,record:string,label?:string)=>record?<RecordLink route={route} id={record}>{label||displayName(data,route,record)||record}</RecordLink>:'—'
  const editable=row&&permitted&&!archived&&(key!=='customer-orders'||!['Completed','Cancelled'].includes(row.status))&&(!['purchase-orders','purchase-requests','billing','subcontractor-billing'].includes(key)||row.status==='Draft')
  let fields:[string,React.ReactNode][]=[]
  let actions:React.ReactNode=null
  let related:React.ReactNode=null
  if(row) fields=[value('Record ID',row.id),['Status',<Badge key="status">{archived?'Archived':statusOf(row)}</Badge>]]
  if(row&&key==='projects') {
    const p=row as Project
    const tabs=['Overview','Customer POs','Purchase Requests','Supplier POs','Subcontractors & Personnel','Customer Billing','Basic Summary','Activity']
    const summary=projectSummary(data,p)
    const closed=['Completed','Cancelled'].includes(p.status)
    const asOf=p.completed||(closed?p.due:today())
    const linkedPOs=data['customer-orders'].filter(o=>o.project===p.id)
    fields.push(['Customer',go('clients',p.client)],value('Scope',p.scope),value('Location',p.location),value('Project manager',p.manager),
      value('Start date',p.start),value('Target completion',p.due),value('Actual completion',p.completed),value('Planned duration',daySpan(p.start,p.due)+' days'),
      value('Elapsed days',Math.max(0,daySpan(p.start,asOf))),value('Remaining days',closed?0:Math.max(0,daySpan(today(),p.due))),value('Overdue days',closed?0:Math.max(0,daySpan(p.due,today()))),
      ['Customer PO references',linkedPOs.length?linkedPOs.map(o=><div key={o.id}>{go('customer-orders',o.id,o.reference)}</div>):'—'],value('Schedule',!['Completed','Cancelled'].includes(p.status)&&p.due<today()?'Overdue':p.status),value('Physical progress',p.progress+'%'),value('Notes',p.notes))
    const financial=[value('Contract value',money(p.contract)),value('Customer PO value',money(summary.customerOrder)),value('Supplier PO value',money(summary.supplierOrder)),value('Subcontractor budget',money(summary.budget)),value('Personnel allocations',money(summary.allocated)),value('Billed',money(summary.billed)),value('Collected',money(summary.collected)),value('Outstanding',money(summary.uncollected)),value('Unbilled contract',money(p.contract-summary.billed))]
    fields.push(value('Contract value',money(p.contract)))
    const linked:Partial<Record<string,Key>>={'Customer POs':'customer-orders','Purchase Requests':'purchase-requests','Supplier POs':'purchase-orders','Subcontractors & Personnel':'assignments','Customer Billing':'billing'}
    const selected=linked[tab]
    related=<><div className="tabs">{tabs.map(t=><button key={t} aria-pressed={t===tab} onClick={()=>setTab(t)}>{t}</button>)}</div>
      {tab==='Basic Summary'?<Details fields={financial}/>:tab==='Activity'?<ul className="phase-list">{activity.filter(e=>e.project===p.id).map((e,i)=><li key={i}>{e.date} · {e.action.replaceAll('-',' ')} · {e.name}</li>)}</ul>:selected?<><div className="section-actions">{!archived&&canEdit(role,selected)&&<Button onClick={()=>setEditor({module:selected,project:p.id})}>New {registryNames[selected]}</Button>}</div><RecordTable module={selected} rows={data[selected].filter(r=>'project' in r&&r.project===p.id)}/></>:<Details fields={fields}/>}</>
  } else if(row&&key==='customer-orders') {
    const o=row as CustomerOrder
    fields.push(value('Customer PO reference',o.reference),['Customer',go('clients',o.client)],['Project',go('projects',o.project)],value('PO date',o.date),value('Expected completion',o.due),value('PO amount',money(o.amount)),value('Notes',o.notes))
    actions=<><Button variant="outline" onClick={()=>window.print()}>Print customer PO</Button>
      {!o.project&&!['Completed','Cancelled'].includes(o.status)&&!isArchived(archives,'clients',o.client)&&canEdit(role,'projects')&&<Button onClick={()=>setEditor({module:'projects',customerOrder:o.id})}>Create linked project</Button>}</>
    related=<><CompanyHeading company={company} snapshot={o.snapshot}/><Details fields={fields}/></>
  } else if(row&&(key==='purchase-requests'||key==='purchase-orders')) {
    const o=row as Order
    fields.push(['Project',go('projects',o.project)],['Supplier',go('suppliers',o.supplier)],value('Record date',o.date),value('Required by',o.due),value('Requested by',o.requester),value('Total',money(orderTotal(o))),value('Notes',o.notes))
    if(o.request)fields.push(['Purchase Request',go('purchase-requests',o.request,o.request)])
    if(o.order)fields.push(['Supplier PO',go('purchase-orders',o.order,o.order)])
    if(key==='purchase-requests') actions=<>
      {o.status==='Draft'&&permitted&&<Button onClick={()=>run(()=>request(o.id,'submit'))}>Submit request</Button>}
      {o.status==='Submitted'&&editRole(role)&&<><Button onClick={()=>run(()=>request(o.id,'approve'))}>Approve request</Button><Button variant="outline" onClick={()=>run(()=>request(o.id,'reject'))}>Reject request</Button></>}
      {o.status==='Approved'&&canEdit(role,'purchase-orders')&&<Button onClick={()=>setEditor({module:'purchase-orders',from:o})}>Convert to Supplier PO</Button>}
      {permitted&&['Draft','Submitted','Approved'].includes(o.status)&&<Button variant="outline" onClick={()=>run(()=>request(o.id,'cancel'))}>Cancel request</Button>}
    </>
    else {
      const next:Record<string,[string,string]>={Draft:['Approved','Approve order'],Approved:['Ordered','Mark ordered'],Ordered:['Delivered','Mark delivered'],Delivered:['Completed','Complete order']}
      actions=<>{next[o.status]&&(o.status==='Draft'?editRole(role):permitted)&&<Button onClick={()=>run(()=>order(o.id,next[o.status][0]))}>{next[o.status][1]}</Button>}
        {permitted&&['Draft','Approved','Ordered'].includes(o.status)&&<Button variant="outline" onClick={()=>run(()=>order(o.id,'Cancelled'))}>Cancel order</Button>}
        <Button variant="outline" onClick={()=>window.print()}>Print order</Button></>
    }
    related=<>{key==='purchase-orders'&&<CompanyHeading company={company} snapshot={o.snapshot}/>}<Details fields={fields}/><h2 className="section-title">Line items</h2><Table rows={o.lines.map((l,i)=>({...l,id:String(i)}))} columns={[
      {key:'description',name:'Description',value:l=>l.description},{key:'quantity',name:'Quantity',value:l=>l.quantity},
      {key:'unit',name:'Unit',value:l=>l.unit},{key:'price',name:'Unit cost',value:l=>l.price,render:l=>money(l.price)},
      {key:'total',name:'Line total',value:l=>l.quantity*l.price,render:l=>money(l.quantity*l.price)},
    ]}/></>
  } else if(row&&key==='assignments') {
    const a=row as Assignment
    const used=budgetUsed(data,a.id)
    const bs=data['subcontractor-billing'].filter(b=>b.assignment===a.id&&issued(b))
    fields.push(['Project',go('projects',a.project)],['Subcontractor',go('subcontractors',a.subcontractor)],value('Start date',a.start),value('End date',a.due),
      value('Assignment budget',money(a.amount)),value('Personnel allocated',money(used)),value('Unallocated budget',money(a.amount-used)),value('Allocation status',used===a.amount?'Fully allocated':used?'Partially allocated':'Unallocated'),
      value('Billed',money(total(bs,b=>b.amount))),value('Paid',money(total(bs,paid))),value('Outstanding bills',money(total(bs,outstanding))),value('Unbilled budget',money(a.amount-total(bs,b=>b.amount))))
    related=<><Details fields={fields}/><h2 className="section-title">Assigned personnel</h2>{!archived&&canEdit(role,'personnel-allocations')&&<div className="section-actions"><Button onClick={()=>setEditor({module:'personnel-allocations',assignment:a.id})}>Add personnel allocation</Button></div>}
      <RecordTable module="personnel-allocations" rows={data['personnel-allocations'].filter(r=>r.assignment===a.id)}/>
      <h2 className="section-title">Subcontractor billing</h2>{!archived&&canEdit(role,'subcontractor-billing')&&<div className="section-actions"><Button onClick={()=>setEditor({module:'subcontractor-billing',assignment:a.id})}>New Subcontractor Billing</Button></div>}
      <RecordTable module="subcontractor-billing" rows={data['subcontractor-billing'].filter(r=>r.assignment===a.id)}/></>
  } else if(row&&key==='personnel-allocations') {
    const a=row as Allocation
    const parent=data.assignments.find(r=>r.id===a.assignment)
    fields.push(['Assignment',go('assignments',a.assignment)],['Project',go('projects',parent?.project??'')],['Subcontractor',go('subcontractors',parent?.subcontractor??'')],value('Work description',a.role),value('Start date',a.start),value('End date',a.due),value('Individual budget',money(a.amount)))
  } else if(row&&(key==='billing'||key==='subcontractor-billing')) {
    const b=row as Bill
    const billingKey=key
    const p=data.projects.find(p=>p.id===b.project)
    const a=data.assignments.find(a=>a.id===b.assignment)
    fields.push(value('Billing reference',b.reference),['Project',go('projects',b.project)],value('Billing type',b.type),
      ...(key==='billing'?[['Customer',go('clients',p?.client??'')] as [string,React.ReactNode],['Customer PO',go('customer-orders',b.customerOrder,data['customer-orders'].find(o=>o.id===b.customerOrder)?.reference)] as [string,React.ReactNode]]:[['Assignment',go('assignments',b.assignment)] as [string,React.ReactNode],['Subcontractor',go('subcontractors',a?.subcontractor??'')] as [string,React.ReactNode]]),
      value('Billing date',b.date),value('Payment due',b.due),value('Bill amount',money(b.amount)),value('Paid',money(paid(b))),value('Outstanding',money(outstanding(b))),value('Notes',b.notes))
    actions=<><Button variant="outline" onClick={()=>window.print()}>Print billing</Button>{permitted&&<>{b.status==='Draft'&&<Button onClick={()=>run(()=>bill(billingKey,b.id,'issue'))}>Issue billing</Button>}
      {outstanding(b)>0&&<Button onClick={()=>setPayment(true)}>Record payment</Button>}
      {b.status!=='Cancelled'&&!b.payments.length&&<Button variant="outline" onClick={()=>{if(window.confirm('Cancel this bill? Its record will be retained.'))run(()=>bill(billingKey,b.id,'cancel'))}}>Cancel billing</Button>}</>}</>
    related=<><CompanyHeading company={company} snapshot={b.snapshot}/><Details fields={fields}/><h2 className="section-title">Payment history</h2><Table rows={b.payments.map(p=>({...p,id:p.reference}))} columns={[
      {key:'reference',name:'Reference',value:p=>p.reference},...(key==='billing'?[{key:'customer',name:'Customer',value:()=>companyFor(data,b.project)?.name??''}]:[]),{key:'date',name:'Payment date',value:p=>p.date},{key:'amount',name:'Amount',value:p=>p.amount,render:p=>money(p.amount)},
    ]}/>{payment&&<Editor title="Record payment" fields={[field('reference','Payment reference'),calendar('date','Payment date'),numeric('amount','Amount (PHP)',.01,outstanding(b))]} defaults={{date:today()}}
      close={()=>setPayment(false)} submit={v=>{bill(billingKey,b.id,'pay',{reference:v.reference,date:v.date,amount:Number(v.amount)});setNotice('Payment recorded.');setError('')}}/>}</>
  } else if(row) {
    const r=row as Directory
    fields.push(value('Category',r.category),value('Contact',r.contact),value('Phone',r.phone),value('Email',r.email),value('Location',r.location),value('Notes',r.notes))
    if(key==='clients') {
      const projects=data.projects.filter(p=>p.client===r.id)
      related=<><Details fields={fields}/><h2 className="section-title">Projects</h2><RecordTable module="projects" rows={projects}/>
        <h2 className="section-title">Customer purchase orders</h2><RecordTable module="customer-orders" rows={data['customer-orders'].filter(o=>o.client===r.id)}/>
        <h2 className="section-title">Customer billing</h2><RecordTable module="billing" rows={data.billing.filter(b=>projects.some(p=>p.id===b.project))}/></>
    }
    else if(key==='suppliers') {
      const orders=data['purchase-orders'].filter(o=>o.supplier===r.id)
      fields.push(value('Open orders',orders.filter(o=>!['Completed','Cancelled'].includes(o.status)).length),value('Completed orders',orders.filter(o=>o.status==='Completed').length),value('Order value',money(total(orders.filter(o=>o.status!=='Cancelled'),orderTotal))),
        ['Related projects',Array.from(new Set(orders.map(o=>o.project))).map(p=><div key={p}>{go('projects',p)}</div>)])
    }
    if(key==='suppliers'||key==='subcontractors')related=<><Details fields={fields}/><h2 className="section-title">{key==='suppliers'?'Supplier purchase orders':'Project assignments'}</h2>
      {key==='suppliers'?<RecordTable module="purchase-orders" rows={data['purchase-orders'].filter(o=>o.supplier===r.id)}/>:<RecordTable module="assignments" rows={data.assignments.filter(a=>a.subcontractor===r.id)}/>}</>
  }

  const rows=data[key].filter(r=>(!isArchiveKey(key)||isArchived(archives,key,r.id)===showArchived)&&(module!=='collections'||'payments' in r&&issued(r))&&(!filter||statusOf(r)===filter)&&(!clientFilter||('client' in r&&r.client===clientFilter))&&(!projectFilter||('project' in r&&r.project===projectFilter))&&
    (!assignment||'assignment' in r&&r.assignment===assignment)&&(!fromDate||('date' in r?r.date:'start' in r?r.start:'')>=fromDate)&&(!toDate||('date' in r?r.date:'start' in r?r.start:'')<=toDate))
  const filterable=['customer-orders','purchase-requests','purchase-orders','projects','billing','subcontractor-billing','assignments'].includes(key)
  return <>
    {id&&<Link className="back-link" href={'/'+module}><ArrowLeft size={15}/> {phaseLabels[module]}</Link>}
    <div className="page-intro"><div><h1>{row?.name??phaseLabels[module]}</h1><p>{row?.id??descriptions[key]??'Review and maintain the records in this register.'}</p></div>
    <div className="page-actions">{actions}{row&&permitted&&isArchiveKey(key)&&<Button variant="outline" onClick={()=>{
      if(archived||window.confirm('Archive this record? Its related records will remain available.')) run(()=>setArchived(key,row.id,!archived))
    }}>{archived?'Restore record':'Archive record'}</Button>}{editable&&<Button variant="outline" onClick={()=>setEditor({module:key,row})}>Edit record</Button>}
      {!id&&module!=='collections'&&permitted&&<Button onClick={()=>setEditor({module:key,assignment,project})}><Plus size={16}/> New {registryNames[key]}</Button>}
      {!id&&module==='customer-orders'&&canEdit(role,'clients')&&<Button variant="outline" onClick={()=>setEditor({module:'clients'})}>Add customer</Button>}
    </div></div>
    {notice&&<p role="status" className="notice">{notice}</p>}{error&&<p role="alert" className="notice failed">{error}</p>}
    {id?(row?related??<Details fields={fields}/>:<p role="status" className="panel empty">This record is unavailable in the current demo dataset.</p>):<>
      <div className="filter-strip">
        {isArchiveKey(key)&&<select aria-label="Record visibility" value={showArchived?'archived':'current'} onChange={e=>setShowArchived(e.target.value==='archived')}><option value="current">Current records</option><option value="archived">Archived records</option></select>}
        <select aria-label="Filter by status" value={filter} onChange={e=>setFilter(e.target.value)}><option value="">All statuses</option>{Array.from(new Set(data[key].map(statusOf))).map(s=><option key={s}>{s}</option>)}</select>
        {(key==='projects'||key==='customer-orders')&&<select aria-label="Filter by customer" value={clientFilter} onChange={e=>setClientFilter(e.target.value)}><option value="">All customers</option>{data.clients.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select>}
        {filterable&&key!=='projects'&&<select className="project-filter" aria-label="Filter by project" value={projectFilter} onChange={e=>setProjectFilter(e.target.value)}><option value="">All projects</option>{data.projects.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select>}
        {filterable&&<><label className="inline-label">From <input type="date" value={fromDate} onChange={e=>setFromDate(e.target.value)}/></label><label className="inline-label">To <input type="date" value={toDate} onChange={e=>setToDate(e.target.value)}/></label></>}
      </div><RecordTable module={key} rows={rows}/>
    </>}
    {editor&&<PhaseEditor {...editor} close={()=>setEditor(null)} done={()=>{setNotice('Record saved.');setError('')}}/>}
  </>
}
