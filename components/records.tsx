'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeft, ArrowRight, Plus, Pencil, Check } from 'lucide-react'
import { type BusinessData, type Project, type Order, type OrderLine, type Activity, type Bill, type Item, type Movement, type Expense, type Directory, type DirectoryKey, projectStatuses, financial, money, stock, total, today, billStatus, receivable, orderValue, orderTotals, orderNext, directories, round, contractorBalance } from '@/lib/domain'
import { href, labels } from '@/lib/navigation'
import { uid, useWorkspace } from '@/lib/repository'
import { Badge, RecordLink, Table, type Column } from './shared'
import { Editor, type Field, type Values, options, records } from './forms'
import { Button } from './ui/button'
import { ProjectImport } from './project-import'
import { Calendar } from './calendar'

type Key = Exclude<keyof BusinessData,'activity'>
const lookup = (rows:{id:string;name:string}[],id:string) => rows.find(row=>row.id===id)?.name ?? (id || '—')
const text = (key:string,label:string,optional=false):Field=>({key,label,optional})
const number = (key:string,label:string,min=0,step=.01,help?:string):Field=>({key,label,type:'number',min,step,help})
const date = (key:string,label:string,optional=false):Field=>({key,label,type:'date',optional})
const choose = (key:string,label:string,choices:Field['options'],optional=false):Field=>({key,label,options:choices,optional})
const notes = (key='notes',label='Notes'):Field=>({key,label,type:'textarea',optional:true})
const stringValues = (row:object):Values=>Object.fromEntries(Object.entries(row).filter(([,v])=>typeof v==='string'||typeof v==='number').map(([k,v])=>[k,String(v)]))
const column = <T,>(key:string,name:string,value:(r:T)=>string|number,render?:Column<T>['render'],numeric=false):Column<T>=>({key,name,value,render,numeric})
const statusColumn = <T,>(value:(r:T)=>string)=>column<T>('status','Status',value,r=><Badge>{value(r)}</Badge>)
const currency = <T,>(key:string,name:string,value:(r:T)=>number)=>column<T>(key,name,value,r=>money(value(r)),true)
const entry = <T extends {id:string;name:string},>(route:string,label:string)=>column<T>('name',label,r=>r.name,r=><div><RecordLink route={route} id={r.id}>{r.name}</RecordLink><small className="cell-sub">{r.id}</small></div>)
const projectColumn = <T extends {project:string},>(data:BusinessData)=>column<T>('project','Project',r=>lookup(data.projects,r.project),r=>r.project?<RecordLink route="projects" id={r.project}>{r.project}</RecordLink>:'—')
const ensureDates = (values:Values,start:string,end:string) => {if (values[start] && values[end] && values[end]<values[start]) throw Error('The end date must be on or after the start date.')}
const directoriesConfig: Record<DirectoryKey,{title:string;prefix:string;categories?:string[];statuses?:string[]}> = {
  clients:{title:'client',prefix:'CLI'}, suppliers:{title:'supplier',prefix:'SUP'}, subcontractors:{title:'subcontractor',prefix:'SUB'},
  personnel:{title:'person',prefix:'EMP'}, users:{title:'demo user',prefix:'USR',categories:['Administrator','Management','Operations Staff','Finance Staff']},
  equipment:{title:'equipment',prefix:'EQ',statuses:['Available','Assigned','In Use','In Maintenance','Retired']},
  vehicles:{title:'vehicle',prefix:'VEH',statuses:['Available','Assigned','In Use','In Maintenance','Retired']},
  maintenance:{title:'maintenance record',prefix:'MNT',categories:['Vehicle','Equipment'],statuses:['Scheduled','In Progress','Completed','Cancelled']},
  milestones:{title:'milestone',prefix:'MS',statuses:['Scheduled','In Progress','Completed']},
  documents:{title:'document link',prefix:'DOC'},
  assignments:{title:'subcontractor assignment',prefix:'ASN',statuses:['Scheduled','In Progress','Completed','Cancelled']},
  trips:{title:'vehicle trip',prefix:'TRIP',categories:['Service visit','Delivery','Site transport','Other'],statuses:['Scheduled','Completed','Cancelled']},
}
const descriptions:Record<string,string> = {
  projects:'Manage scopes, milestones, delivery dates, and project financials.',
  calendar:'Review start dates, upcoming deadlines, and overdue projects.',
  'purchase-orders':'Track supplier commitments, approvals, and material deliveries.',
  billing:'Create progress billings and record payments, withholding, and retention.',
  receivables:'Monitor open invoice balances and outstanding retention.',
  expenses:'Record operating expenses against projects.',
  inventory:'Review material availability, reorder thresholds, and unit costs.',
  'stock-transactions':'Audit receipts, issuances, and inventory adjustments.',
  issuances:'Assign stock to projects and recognize the associated material cost.',
  reports:'Review project financial performance and export source records.',
  activity:'Review changes made in the current workspace.',
}
const primary: Record<string,{key:Key; title:string}> = {
  projects:{key:'projects',title:'New project'}, 'purchase-orders':{key:'orders',title:'New purchase order'},
  billing:{key:'billing',title:'New billing'}, expenses:{key:'expenses',title:'New expense'},
  inventory:{key:'inventory',title:'New item'}, 'stock-transactions':{key:'movements',title:'New adjustment'},
  issuances:{key:'movements',title:'New issuance'},
}

type Edit = { key:Key; row?:BusinessData[Key][number]; project?:string; asset?:string }
export function RecordsPage({ route, id }: {route:string;id?:string}) {
  const state=useWorkspace()
  const data=state.data
  const router=useRouter()
  const [importing,setImporting]=useState(false)
  const [editor,setEditor]=useState<Edit|null>(null)
  const [notice,setNotice]=useState('')
  const [problem,setProblem]=useState('')
  const [schedule,setSchedule]=useState(false)
  const [tab,setTab]=useState('Overview')
  const [status,setStatus]=useState('')
  const [filterProject,setFilterProject]=useState('')
  const [period,setPeriod]=useState('')
  const [operation,setOperation]=useState<{name:string;fields:Field[];defaults?:Values;act:(values:Values)=>void}|null>(null)
  const canWrite = state.role!=='Management'
  const canFinance = ['Administrator','Finance Staff'].includes(state.role)
  const isDirectory=directories.includes(route as DirectoryKey)
  const directoryKey=route as DirectoryKey
  const main=primary[route] ?? (isDirectory?{key:directoryKey,title:'New '+directoriesConfig[directoryKey].title}:undefined)
  const recordKey=route==='receivables'?'billing':route==='calendar'?'projects':main?.key
  const record=id&&recordKey?data[recordKey].find(r=>r.id===id):undefined
  const permits = (key:Key) => key==='users' ? state.role==='Administrator' : ['billing','expenses'].includes(key) ? canFinance : canWrite && (state.role==='Administrator'||state.role==='Operations Staff')
  const execute = (action:()=>void,message:string) => {
    try {action();setProblem('');setNotice(message)} catch(error){setProblem(error instanceof Error?error.message:'Could not complete the action.')}
  }
  const [filterClient,setFilterClient]=useState('')
  const [from,setFrom]=useState('')
  const [until,setUntil]=useState('')
  const [report,setReport]=useState('Project financials')
  const dateFilter=<label className="inline-label">Month <input aria-label="Filter by month" type="month" value={period} onChange={e=>setPeriod(e.target.value)}/></label>
  const projectFilter=<select className="project-filter" aria-label="Filter by project" value={filterProject} onChange={e=>setFilterProject(e.target.value)}><option value="">All projects</option>{data.projects.map(p=><option key={p.id} value={p.id}>{p.id} · {p.name}</option>)}</select>
  const statusFilter=(values:string[]) => <select aria-label="Filter by status" value={status} onChange={e=>setStatus(e.target.value)}><option value="">All statuses</option>{values.map(s=><option key={s}>{s}</option>)}</select>
  function projects(rows:Project[]) {
    return <Table rows={rows} exportName="projects" searchLabel="Search projects" columns={[
      entry<Project>('projects','Project'),column<Project>('client','Client',p=>lookup(data.clients,p.client)),column<Project>('location','Location',p=>p.location),statusColumn<Project>(p=>p.status),
      column<Project>('progress','Physical progress',p=>p.progress,p=><div className="progress-inline"><progress max={100} value={p.progress}/><span>{p.progress}%</span></div>),currency<Project>('contract','Contract value',p=>financial(data,p).contract),column<Project>('due','Target completion',p=>p.due),
    ]}/>
  }
  function orders(rows:Order[]) {
    return <Table rows={rows} searchLabel="Search purchase orders" exportName="purchase-orders" columns={[
      entry<Order>('purchase-orders','Purchase order'),projectColumn<Order>(data),column<Order>('supplier','Supplier',o=>lookup(data.suppliers,o.supplier)),statusColumn<Order>(o=>o.status),
      column<Order>('date','Order date',o=>o.date),column<Order>('due','Expected delivery',o=>o.due),currency<Order>('total','Total',orderValue),
    ]}/>
  }
  function bills(rows:Bill[]) {
    return <Table rows={rows} searchLabel="Search invoices" exportName="billing" columns={[
      entry<Bill>('billing','Billing'),projectColumn<Bill>(data),column<Bill>('type','Billing type',b=>b.type),statusColumn<Bill>(billStatus),column<Bill>('due','Due date',b=>b.due),
      currency<Bill>('amount','Billed',b=>b.amount),currency<Bill>('paid','Collected',b=>b.paid),currency<Bill>('retention','Retention outstanding',b=>b.retention-b.released),currency<Bill>('open','Receivable',receivable),
    ]}/>
  }
  function expenses(rows:Expense[]) {
    return <Table rows={rows} exportName="project-expenses" columns={[entry<Expense>('expenses','Expense'),projectColumn<Expense>(data),column<Expense>('category','Category',e=>e.category),column<Expense>('date','Date',e=>e.date),currency<Expense>('amount','Amount',e=>e.amount)]}/>
  }
  function movements(rows:Movement[]) {
    return <Table rows={rows} exportName="stock-movements" columns={[
      column<Movement>('date','Date',m=>m.date),column<Movement>('type','Movement',m=>m.type,m=><RecordLink route={m.type==='Issue'?'issuances':'stock-transactions'} id={m.id}>{m.type}</RecordLink>),column<Movement>('item','Material',m=>lookup(data.inventory,m.item),m=><RecordLink route="inventory" id={m.item}>{lookup(data.inventory,m.item)}</RecordLink>),
      projectColumn<Movement>(data),column<Movement>('quantity','Quantity',m=>m.quantity,undefined,true),currency<Movement>('cost','Movement value',m=>Math.abs(m.quantity)*m.cost),column<Movement>('reference','Reference',m=>m.reference,m=>m.order?<RecordLink route="purchase-orders" id={m.order}>{m.reference}</RecordLink>:m.reference),
    ]}/>
  }
  function directoriesTable(key:DirectoryKey, rows:Directory[]) {
    return <Table rows={rows} exportName={key} columns={[
      ...(directoriesConfig[key]&&['milestones','documents','assignments','trips'].includes(key) ? [column<Directory>('name','Name',r=>r.name,r=>key==='documents'&&/^https?:\/\//i.test(r.location)?<a className="record-link" href={r.location} target="_blank" rel="noreferrer">{r.name}</a>:<button className="text-link" disabled={!permits(key)} onClick={()=>setEditor({key,row:r})}>{r.name}</button>)] : [entry<Directory>(key,'Name')]),
      column<Directory>('category','Category',r=>r.category),column<Directory>('contact','Contact / custodian',r=>r.contact),statusColumn<Directory>(r=>r.status),
      column<Directory>('location','Location / reference',r=>r.location),column<Directory>('due','Due date',r=>r.due??''),...(key==='maintenance'||key==='assignments'?[currency<Directory>('amount',key==='assignments'?'Committed':'Cost',r=>r.amount??0)]:[]),...(key==='assignments'?[currency<Directory>('balance','Unpaid',r=>contractorBalance(data,r))]:[]),...(key==='trips'?[column<Directory>('mileage','Distance (km)',r=>r.mileage??'')]:[]),
    ]}/>
  }
  function details(values:[string,React.ReactNode][]) {
    return <dl className="panel details">{values.map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value===0?0:value||'—'}</dd></div>)}</dl>
  }
  function activity(rows:BusinessData['activity']) {
    return <Table rows={rows} exportName="activity-log" columns={[column<Activity>('date','Date',a=>a.date),column<Activity>('verb','Action',a=>a.verb.replaceAll('-',' ')),column<Activity>('name','Record',a=>a.name,a=><RecordLink route={a.route} id={a.linkRecord??a.record}>{a.name}</RecordLink>)]}/>
  }
  function projectFinancials(p:Project) {
    const f=financial(data,p)
    const by=(category:string)=>money(total(data.expenses.filter(e=>e.project===p.id&&e.category===category), e=>e.amount))
    return details([
      ['Original contract amount',money(p.contract)],['Approved adjustments',money(p.adjustment??0)],['Revised contract amount',money(f.contract)],
      ['Down payment billed',money(f.downPayment)],['Total billed',money(f.billed)],['Total collected',money(f.collections)],['Outstanding receivables',money(f.outstanding)],['Unbilled contract',money(f.unbilled)],
      ['Retention withheld',money(total(data.billing.filter(b=>b.project===p.id&&b.status==='Issued'),b=>b.retention))],['Retention outstanding',money(f.retention)],
      ['Subcontractor costs',by('Subcontractor')],['Materials issued',money(f.material)],['Direct material expenses',by('Materials')],['Labor',by('Labor')],['Other expenses',money(total(data.expenses.filter(e=>e.project===p.id&&!['Labor','Materials','Subcontractor','Commission'].includes(e.category)),e=>e.amount))],['Commission',by('Commission')],
      ['Withholding recorded',money(f.tax)],['Actual recorded cost',money(f.cost)],['Committed open POs',money(f.committed)],['Estimated profit',money(f.profit)],['Estimated margin',f.margin+'%'],
    ])
  }

  let body:React.ReactNode
  let actions:React.ReactNode
  if (record && recordKey==='projects') {
    const p=record as Project
    const tabs=['Overview','Milestones','Financial Summary','Progress Billing','Purchase Orders','Materials & Issuances','Subcontractors','Expenses','Equipment & Vehicles','Documents','Activity History']
    const linked = (key:DirectoryKey) => <>{permits(key)&&<div className="section-actions"><Button onClick={()=>setEditor({key,project:p.id})}><Plus size={16}/> Add {directoriesConfig[key].title}</Button></div>}{directoriesTable(key,data[key].filter(r=>r.project===p.id))}</>
    body=<><div className="project-hero panel"><div><Badge>{p.status}</Badge><p>{lookup(data.clients,p.client)} · {p.location}</p></div><div><small>Physical progress</small><div className="progress-inline"><progress max={100} value={p.progress}/>{p.progress}%</div></div><div><small>Contract value</small><strong>{money(financial(data,p).contract)}</strong></div><div><small>Target completion</small><strong>{p.due}</strong></div></div>
      <div className="tabs" aria-label="Project sections">{tabs.map(t=><button key={t} aria-pressed={tab===t} onClick={()=>setTab(t)}>{t}</button>)}</div>
      {tab==='Overview'&&details([['Scope of works',p.scope],['Client purchase order',p.reference],['Project manager',p.manager],['Contact person',p.contact],['Contact number',p.phone],['Assigned personnel',p.personnel],['Start date',p.start],['Actual completion',p.completed],['Priority',p.priority],['Notes',p.notes]])}
      {tab==='Milestones'&&linked('milestones')}{tab==='Financial Summary'&&projectFinancials(p)}
      {tab==='Progress Billing'&&bills(data.billing.filter(b=>b.project===p.id))}{tab==='Purchase Orders'&&orders(data.orders.filter(o=>o.project===p.id))}
      {tab==='Materials & Issuances'&&movements(data.movements.filter(m=>m.project===p.id&&m.type==='Issue'))}
      {tab==='Subcontractors'&&linked('assignments')}{tab==='Expenses'&&expenses(data.expenses.filter(e=>e.project===p.id))}
      {tab==='Equipment & Vehicles'&&<div className="stack">{directoriesTable('equipment',data.equipment.filter(r=>r.project===p.id))}{directoriesTable('vehicles',data.vehicles.filter(r=>r.project===p.id))}</div>}
      {tab==='Documents'&&linked('documents')}
      {tab==='Activity History'&&activity(data.activity.filter(a=>a.record===p.id||data.orders.some(o=>o.id===a.record&&o.project===p.id)||data.billing.some(b=>b.id===a.record&&b.project===p.id)||data.expenses.some(e=>e.id===a.record&&e.project===p.id)||data.movements.some(m=>m.id===a.record&&m.project===p.id)))}
    </>
  } else if(record && recordKey==='orders') {
    const o=record as Order
    const next=orderNext[o.status]
    const approval=next==='Approved'
    const canAdvance=approval?['Management','Administrator'].includes(state.role):permits('orders')
    const labelsByStatus:Partial<Record<Order['status'],string>>={'Pending Approval':'Submit for approval',Approved:'Approve order',Issued:'Issue order'}
    const receiving=['Issued','Partially Received'].includes(o.status)
    actions=<>{next&&canAdvance&&<Button onClick={()=>execute(()=>state.transition(o.id,'next'),'Purchase order updated.')}>{labelsByStatus[next]}</Button>}
      {receiving&&permits('orders')&&<Button onClick={()=>setOperation({name:'Receive delivery',fields:[text('reference','Delivery reference'),...o.lines.map((line,i)=>({...number('quantity'+i,(line.description||lookup(data.inventory,line.item))+' received',0,1),max:line.quantity-line.received}))],defaults:Object.fromEntries(o.lines.map((_,i)=>['quantity'+i,'0'])),act:v=>state.receive(o.id,o.lines.map((_,i)=>Number(v['quantity'+i])),v.reference)})}>Receive delivery</Button>}
      {o.status==='Received'&&permits('orders')&&<Button onClick={()=>execute(()=>state.transition(o.id,'close'),'Purchase order closed.')}>Close order</Button>}
      <Button variant="outline" onClick={()=>window.print()}>Print order</Button>
      {['Draft','Pending Approval','Approved','Issued'].includes(o.status)&&permits('orders')&&<Button variant="outline" onClick={()=>{if(window.confirm('Cancel this purchase order?'))execute(()=>state.transition(o.id,'cancel'),'Purchase order cancelled.')}}>Cancel order</Button>}</>
    body=<>{details([['Status',<Badge key="status">{o.status}</Badge>],['Supplier',<RecordLink key="supplier" route="suppliers" id={o.supplier}>{lookup(data.suppliers,o.supplier)}</RecordLink>],['Project',<RecordLink key="project" route="projects" id={o.project}>{lookup(data.projects,o.project)}</RecordLink>],['Order date',o.date],['Expected delivery',o.due],['Payment terms',o.terms],['Subtotal',money(orderTotals(o).subtotal)],['Discount',money(orderTotals(o).discount)],['VAT',money(orderTotals(o).tax)],['Order total',money(orderValue(o))],['Notes',o.notes]])}
      <h2 className="section-title">Order line items</h2>
      <Table rows={o.lines.map((l,i)=>({...l,id:String(i)}))} columns={[column<OrderLine>('item','Material',l=>l.description||lookup(data.inventory,l.item)),column<OrderLine>('qty','Ordered',l=>l.quantity,undefined,true),column<OrderLine>('received','Received',l=>l.received,undefined,true),column<OrderLine>('outstanding','Outstanding',l=>l.quantity-l.received,undefined,true),currency<OrderLine>('cost','Unit cost',l=>l.cost),currency<OrderLine>('value','Line total',l=>l.cost*l.quantity)]}/>
      <h2 className="section-title">Delivery history</h2>
      {o.deliveries?.length?<Table rows={o.deliveries.map(d=>({...d,id:d.reference}))} columns={[column<{date:string}>('date','Date',d=>d.date),column<{reference:string}>('reference','Delivery reference',d=>d.reference),column<{quantities:number[]}>('quantities','Units received',d=>d.quantities.reduce((n,q)=>n+q,0),undefined,true)]}/>:null}
      <h2 className="section-title">Stock receipts</h2>{movements(data.movements.filter(m=>m.order===o.id))}<h2 className="section-title">Order activity</h2>{activity(data.activity.filter(a=>a.record===o.id))}
    </>
  } else if(record && recordKey==='billing') {
    const b=record as Bill
    const moneyAction=(action:'pay'|'release',title:string,max:number)=>setOperation({name:title,fields:[{...number('amount','Amount',.01),max},text('reference','Reference')],act:v=>state.billAction(b.id,action,Number(v.amount),v.reference)})
    actions=canFinance&&<>{b.status==='Draft'&&<Button onClick={()=>execute(()=>state.billAction(b.id,'issue'),'Billing issued.')}>Issue billing</Button>}
      {receivable(b)>0&&<Button onClick={()=>moneyAction('pay','Record payment',receivable(b))}>Record payment</Button>}
      {b.status==='Issued'&&b.retention>b.released&&<Button variant="outline" onClick={()=>moneyAction('release','Release retention',b.retention-b.released)}>Release retention</Button>}
      {b.status!=='Void'&&!b.paid&&!b.released&&<Button variant="outline" onClick={()=>{if(window.confirm('Void this billing?'))execute(()=>state.billAction(b.id,'void'),'Billing voided.')}}>Void billing</Button>}</>
    body=<>{details([['Project',<RecordLink key="project" route="projects" id={b.project}>{lookup(data.projects,b.project)}</RecordLink>],['Status',<Badge key="status">{billStatus(b)}</Badge>],['Billing type',b.type],['Invoice date',b.date],['Payment due',b.due],['Billed amount',money(b.amount)],['EWT / withholding',money(b.tax)],['VAT recorded',money(b.vat??0)],['Other adjustments',money(b.other??0)],['Tax treatment',b.inclusive?'Tax-inclusive':'Tax-exclusive'],['Retention withheld',money(b.retention)],['Retention released',money(b.released)],['Cash collected',money(b.paid)],['Outstanding receivable',money(receivable(b))]])}
      {(b.payments?.length||b.releases?.length)?<><h2 className="section-title">Payment and retention history</h2><Table rows={[...(b.payments??[]).map(p=>({...p,type:'Payment'})),...(b.releases??[]).map(p=>({...p,type:'Retention release'}))].map((r,i)=>({...r,id:String(i)}))} columns={[column<{date:string}>('date','Date',r=>r.date),column<{type:string}>('type','Type',r=>r.type),column<{reference:string}>('reference','Reference',r=>r.reference),currency<{amount:number}>('amount','Amount',r=>r.amount)]}/></>:null}
    </>
  } else if(record && recordKey==='inventory') {
    const item=record as Item
    body=<>{details([['Available stock',stock(data,item)+' '+item.unit],['Reorder point',item.minimum],['Unit cost',money(item.cost)],['Category',item.category],['Warehouse',item.location]])}<h2 className="section-title">Stock history</h2>{movements(data.movements.filter(m=>m.item===item.id))}</>
  } else if(record && recordKey==='expenses') {
    const e=record as Expense
    body=details([['Project',<RecordLink key="project" route="projects" id={e.project}>{lookup(data.projects,e.project)}</RecordLink>],['Category',e.category],['Expense date',e.date],['Amount',money(e.amount)],['Reference',e.reference]])
  } else if(record && recordKey==='movements') {
    const m=record as Movement
    if(m.type==='Issue'&&permits('movements'))actions=<Button onClick={()=>setOperation({name:'Return materials',fields:[number('quantity','Quantity returned',1,1),text('reference','Return reference')],act:v=>state.issue({id:uid('MOV'),name:'Material returned',type:'Return',source:m.id,item:m.item,project:m.project,date:today(),quantity:Number(v.quantity),cost:m.cost,reference:v.reference})})}>Return materials</Button>
    body=details([['Type',m.type],['Material',lookup(data.inventory,m.item)],['Project',lookup(data.projects,m.project)],['Date',m.date],['Quantity',m.quantity],['Unit cost',money(m.cost)],['Reference',m.reference]])
  } else if(record && isDirectory) {
    const r=record as Directory
    body=<>{details([['Category',r.category],['Contact / custodian',r.contact],['Location',r.location],['Status',<Badge key="status">{r.status}</Badge>],['Due date',r.due],['Project',r.project?<RecordLink key="project" route="projects" id={r.project}>{lookup(data.projects,r.project)}</RecordLink>:null],['Recorded cost',r.amount===undefined?'':money(r.amount)],...(r.phone?[['Phone',r.phone] as [string,string]]:[]),...(r.email?[['Email',r.email] as [string,string]]:[]),
      ...(route==='equipment'?[['Serial number',r.serial],['Acquisition date',r.acquired],['Condition',r.condition]] as [string,React.ReactNode][]:[]),
      ...(route==='vehicles'?[['Plate number',r.plate],['Make and model',[r.make,r.model].filter(Boolean).join(' ')],['Mileage',r.mileage],['Registration expiration',r.registration&&r.registration<=today()?<Badge key="registration">Overdue</Badge>:r.registration]] as [string,React.ReactNode][]:[]),
      ...(route==='maintenance'?[['Asset / vehicle',lookup([...data.equipment,...data.vehicles],r.asset??'')],['Completed date',r.completed],['Next service',r.nextService]] as [string,React.ReactNode][]:[]),['Notes',r.notes]])}
      {route==='clients'&&<><h2 className="section-title">Client financials</h2>{details((['contract','billed','collections','outstanding'] as const).map((key,i)=>[['Contract value','Total billed','Total collected','Outstanding balances'][i],money(total(data.projects.filter(p=>p.client===r.id),p=>financial(data,p)[key]))]))}<h2 className="section-title">Client projects</h2>{projects(data.projects.filter(p=>p.client===r.id))}<h2 className="section-title">Client billing history</h2>{bills(data.billing.filter(b=>data.projects.some(p=>p.id===b.project&&p.client===r.id)))}</>}
      {route==='suppliers'&&<><h2 className="section-title">Supplier purchase orders</h2>{orders(data.orders.filter(o=>o.supplier===r.id))}</>}
      {(route==='equipment'||route==='vehicles')&&<><h2 className="section-title">Maintenance history</h2>{directoriesTable('maintenance',data.maintenance.filter(m=>m.asset===r.id))}<h2 className="section-title">Asset activity</h2>{activity(data.activity.filter(a=>a.record===r.id))}{route==='vehicles'&&<><h2 className="section-title">Vehicle expenses</h2>{expenses(data.expenses.filter(e=>e.vehicle===r.id))}
      <h2 className="section-title">Trip records</h2>{permits('trips')&&<div className="section-actions"><Button onClick={()=>setEditor({key:'trips',asset:r.id,project:r.project})}><Plus size={16}/> Add vehicle trip</Button></div>}{directoriesTable('trips',data.trips.filter(t=>t.asset===r.id))}</>}</>}
      {route==='subcontractors'&&<><h2 className="section-title">Project assignments</h2>{directoriesTable('assignments',data.assignments.filter(a=>a.contact===r.id))}</>}
    </>
  } else if(id) {
    body=<div className="panel empty"><strong>Record unavailable</strong><span>It may belong to another demo session or have been reset.</span><Link className="text-link" href={href(route)}>Back to {labels[route]}</Link></div>
  } else if(route==='projects'||route==='calendar') {
    const rows=data.projects.filter(p=>(!status||p.status===status)&&(!period||p.due.startsWith(period)))
    body=<><div className="filter-strip">{statusFilter([...projectStatuses])}{route==='projects'&&dateFilter}</div>{route==='calendar'?<Calendar route="projects" entries={rows.map(p=>({id:p.id,name:p.name,date:p.due,status:p.due<today()&&!['Completed','Cancelled'].includes(p.status)?'Overdue':p.status}))}/>:projects(rows)}</>
  } else if(route==='purchase-orders') {
    body=<><div className="filter-strip">{statusFilter([...new Set(data.orders.map(o=>o.status))])}{projectFilter}{dateFilter}</div>{orders(data.orders.filter(o=>(!status||o.status===status)&&(!filterProject||o.project===filterProject)&&(!period||o.date.startsWith(period))))}</>
  } else if(route==='billing'||route==='receivables') {
    body=<><div className="filter-strip">{statusFilter([...new Set(data.billing.map(billStatus))])}{projectFilter}{dateFilter}</div>{bills(data.billing.filter(b=>(route==='billing'||b.status==='Issued'&&(receivable(b)>0||b.retention>b.released))&&(!status||billStatus(b)===status)&&(!filterProject||b.project===filterProject)&&(!period||b.date.startsWith(period))))}</>
  } else if(route==='expenses') {
    body=<><div className="filter-strip">{projectFilter}{dateFilter}</div>{expenses(data.expenses.filter(e=>(!filterProject||e.project===filterProject)&&(!period||e.date.startsWith(period))))}</>
  } else if(route==='inventory') {
    body=<><div className="filter-strip">{statusFilter(['In stock','Low stock'])}</div><Table rows={data.inventory.filter(i=>!status||(stock(data,i)<=i.minimum?'Low stock':'In stock')===status)} columns={[entry<Item>('inventory','Material'),column<Item>('category','Category',i=>i.category),column<Item>('unit','Unit',i=>i.unit),column<Item>('stock','Available',i=>stock(data,i),undefined,true),column<Item>('minimum','Reorder point',i=>i.minimum,undefined,true),statusColumn<Item>(i=>stock(data,i)<=i.minimum?'Low stock':'In stock'),currency<Item>('cost','Unit cost',i=>i.cost)]} exportName="inventory" searchLabel="Search inventory"/></>
  } else if(route==='issuances'||route==='stock-transactions') {
    body=<><div className="filter-strip">{projectFilter}{dateFilter}</div>{movements(data.movements.filter(m=>(route!=='issuances'||m.type==='Issue')&&(!filterProject||m.project===filterProject)&&(!period||m.date.startsWith(period))))}</>
  } else if(route==='reports') {
    const kinds=['Project financials','Project status','Project profitability','Consolidated project tracker','Purchase orders','Billing','Accounts receivable','Retention','Expenses','Suppliers','Subcontractor payments','Inventory balance','Stock movements','Material issuances','Equipment utilization','Vehicle maintenance']
    const matchingProject=(id:string)=>data.projects.some(p=>p.id===id&&(!filterProject||p.id===filterProject)&&(!filterClient||p.client===filterClient))
    const matchingDate=(value:string)=>!from&&!until||Boolean(value&&(!from||value>=from)&&(!until||value<=until))
    const projectRows=data.projects.filter(p=>matchingProject(p.id)&&matchingDate(p.start)&&(!status||p.status===status))
    const billRows=data.billing.filter(b=>matchingProject(b.project)&&matchingDate(b.date)&&(!status||billStatus(b)===status))
    const orderRows=data.orders.filter(o=>matchingProject(o.project)&&matchingDate(o.date)&&(!status||o.status===status))
    const expenseRows=data.expenses.filter(e=>matchingProject(e.project)&&matchingDate(e.date))
    const movementRows=data.movements.filter(m=>(m.project?matchingProject(m.project):!filterProject&&!filterClient)&&matchingDate(m.date))
    const financialColumns = [
      entry<Project>('projects','Project'),column<Project>('client','Client',p=>lookup(data.clients,p.client)),currency<Project>('contract','Contract',p=>financial(data,p).contract),currency<Project>('billed','Billed',p=>financial(data,p).billed),currency<Project>('collected','Collected',p=>financial(data,p).collections),currency<Project>('receivable','Receivable',p=>financial(data,p).outstanding),currency<Project>('retention','Retention outstanding',p=>financial(data,p).retention),currency<Project>('cost','Actual cost',p=>financial(data,p).cost),currency<Project>('profit','Estimated profit',p=>financial(data,p).profit),column<Project>('margin','Margin',p=>financial(data,p).margin,p=>financial(data,p).margin+'%',true),statusColumn<Project>(p=>p.status),
    ]
    const reportStatuses=report==='Purchase orders'?[...new Set(data.orders.map(o=>o.status))]:['Billing','Accounts receivable','Retention'].includes(report)?[...new Set(data.billing.map(billStatus))]:report.startsWith('Project')||report==='Consolidated project tracker'?[...projectStatuses]:report==='Equipment utilization'?[...new Set(data.equipment.map(r=>r.status))]:report==='Vehicle maintenance'?[...new Set(data.maintenance.map(r=>r.status))]:[]
    const noProject=['Inventory balance','Suppliers'].includes(report)
    const hasDates=!['Inventory balance','Suppliers','Subcontractor payments','Equipment utilization'].includes(report)
    body=<><div className="filter-strip"><select aria-label="Report type" value={report} onChange={e=>{setStatus('');setReport(e.target.value)}}>{kinds.map(value=><option key={value}>{value}</option>)}</select>{!noProject&&<>{projectFilter}<select aria-label="Filter by client" value={filterClient} onChange={e=>setFilterClient(e.target.value)}><option value="">All clients</option>{data.clients.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></>}{reportStatuses.length>0&&statusFilter(reportStatuses)}{hasDates&&<><label className="inline-label">From <input type="date" value={from} onChange={e=>setFrom(e.target.value)}/></label><label className="inline-label">To <input type="date" value={until} onChange={e=>setUntil(e.target.value)}/></label></>}</div>
      {['Project financials','Project profitability'].includes(report)&&<Table key={report} rows={projectRows} exportName={report.toLowerCase().replaceAll(' ','-')} columns={financialColumns}/>}
      {report==='Project status'&&projects(projectRows)}
      {report==='Consolidated project tracker'&&<Table rows={projectRows} exportName="consolidated-project-tracker" columns={[
        ...financialColumns.slice(0,2),column<Project>('scope','Scope of works',p=>p.scope),column<Project>('reference','Client PO',p=>p.reference),
        ...financialColumns.slice(2,8),currency<Project>('down','Down payment billed',p=>financial(data,p).downPayment),
        currency<Project>('subcontract','Subcontractor payments',p=>total(data.expenses.filter(e=>e.project===p.id&&e.category==='Subcontractor'),e=>e.amount)),
        ...Array.from({length:12},(_,i)=>currency<Project>('month'+i,new Intl.DateTimeFormat('en',{month:'long',timeZone:'UTC'}).format(new Date(Date.UTC(2026,i,1))),p=>total(data.expenses.filter(e=>e.project===p.id&&matchingDate(e.date)&&Number(e.date.slice(5,7))===i+1),e=>e.amount))),
        currency<Project>('tax','Withholding',p=>financial(data,p).tax),...financialColumns.slice(8),column<Project>('complete','Date done',p=>p.completed??''),
      ]}/>}
      {report==='Purchase orders'&&orders(orderRows)}
      {report==='Billing'&&bills(billRows)}
      {report==='Accounts receivable'&&bills(billRows.filter(b=>receivable(b)>0))}
      {report==='Retention'&&bills(billRows.filter(b=>b.status==='Issued'&&b.retention>b.released))}
      {report==='Expenses'&&expenses(expenseRows)}
      {report==='Suppliers'&&directoriesTable('suppliers',data.suppliers)}
      {report==='Subcontractor payments'&&directoriesTable('assignments',data.assignments.filter(a=>a.project&&matchingProject(a.project)))}
      {report==='Inventory balance'&&<Table rows={data.inventory} exportName="inventory-balance" columns={[entry<Item>('inventory','Material'),column<Item>('category','Category',i=>i.category),column<Item>('stock','Available',i=>stock(data,i),undefined,true),currency<Item>('value','Standard stock value',i=>stock(data,i)*i.cost)]}/>}
      {report==='Stock movements'&&movements(movementRows)}
      {report==='Material issuances'&&movements(movementRows.filter(m=>m.type==='Issue'))}
      {report==='Equipment utilization'&&directoriesTable('equipment',data.equipment.filter(r=>(!filterProject&&!filterClient||r.project&&matchingProject(r.project))&&(!status||r.status===status)))}
      {report==='Vehicle maintenance'&&directoriesTable('maintenance',data.maintenance.filter(r=>r.category==='Vehicle'&&matchingDate(r.due??'')&&(!filterProject&&!filterClient||r.project&&matchingProject(r.project))&&(!status||r.status===status)))}
    </>
  } else if(route==='activity') body=activity(data.activity)
  else if(isDirectory) {
    const rows=data[directoryKey].filter(r=>(!status||r.status===status)&&(!period||r.due?.startsWith(period)))
    body=<><div className="filter-strip">{statusFilter([...new Set(data[directoryKey].map(r=>r.status))])}{['maintenance','equipment','vehicles'].includes(route)&&!schedule&&dateFilter}{route==='maintenance'&&<Button variant="outline" onClick={()=>{setPeriod('');setSchedule(!schedule)}}>{schedule?'Show records':'Maintenance calendar'}</Button>}</div>
    {schedule?<Calendar route="maintenance" entries={rows.filter(r=>r.due).map(r=>({id:r.id,date:r.due??'',name:r.name,status:r.status}))}/>:directoriesTable(directoryKey,rows)}</>
  }

  const editAllowed = record&&recordKey&&permits(recordKey)&&recordKey!=='movements'&&(recordKey!=='orders'||(record as Order).status==='Draft')&&(recordKey!=='billing'||(record as Bill).status==='Draft')
  return <>
    {id&&<Link className="back-link" href={href(route)}><ArrowLeft size={15}/> {labels[route]}</Link>}
    <div className="page-intro"><div><h1>{record?.name??labels[route]}</h1><p>{record?record.id:descriptions[route]??('Manage '+labels[route].toLowerCase()+' records.')}</p></div>
      <div className="page-actions">{actions}{!id&&route==='projects'&&permits('projects')&&<Button variant="outline" onClick={()=>setImporting(true)}>Import Excel</Button>}{route==='reports'&&<Button variant="outline" onClick={()=>window.print()}>Print report</Button>}{editAllowed&&<Button variant="outline" onClick={()=>setEditor({key:recordKey,row:record})}><Pencil size={15}/> Edit record</Button>}
      {!id&&main&&permits(main.key)&&<Button onClick={()=>setEditor({key:main.key})}><Plus size={17}/> {main.title}</Button>}</div>
    </div>
    {notice&&<div role="status" className="notice"><Check size={16}/>{notice}<button onClick={()=>setNotice('')} aria-label="Dismiss success message">×</button></div>}
    {problem&&<div role="alert" className="notice failed">{problem}<button onClick={()=>setProblem('')} aria-label="Dismiss error message">×</button></div>}
    {body}
    {importing&&<ProjectImport close={()=>setImporting(false)} done={count=>setNotice(count+' projects imported.')}/>}
    {editor&&<RecordEditor edit={editor} route={route} close={()=>setEditor(null)} saved={(recordId,key,existing)=>{
      setNotice('Record saved.')
      if (!existing&&primary[route]?.key===key&&!['movements'].includes(key)) router.push(href(route,recordId))
    }}/>}
    {operation&&<Editor title={operation.name} fields={operation.fields} defaults={operation.defaults} close={()=>setOperation(null)} submitLabel={operation.name} submit={v=>{operation.act(v);setProblem('');setNotice(operation.name+' saved.')}}/>}
    {route==='projects'&&!id&&<Link href="/calendar" className="text-link after-table">View project calendar <ArrowRight size={14}/></Link>}
  </>
}

function RecordEditor({edit,route,close,saved}: {edit:Edit;route:string;close:()=>void;saved:(id:string,key:Key,existing:boolean)=>void}) {
  const {data,save,issue}=useWorkspace()
  const {key,row,project,asset}=edit
  let title=primary[route]?.title??'New record'
  let fields:Field[]=[]
  let defaults:Values={}
  let prefix='REC'
  const projectField=choose('project','Project',records(data.projects))
  const category=(key:string,items:string[])=>choose(key,'Category',options(items))
  const smallName=text('name','Name')
  if(key==='projects') {
    prefix='PRJ';title='New project'
    fields=[text('name','Project name'),choose('client','Client',records(data.clients)),text('location','Site or location'),text('reference','Client PO reference',true),text('manager','Project manager'),text('contact','Contact person',true),text('phone','Contact number',true),text('personnel','Assigned personnel',true),
      number('contract','Contract price',.01),{...number('adjustment','Approved adjustment',-Infinity),optional:true},date('start','Start date'),date('due','Target completion'),date('completed','Actual completion',true),{...number('progress','Physical progress',0,1,'Percentage of work completed on site.'),max:100},choose('status','Project status',options(projectStatuses)),choose('priority','Priority',options(['Low','Normal','High','Urgent'])),{...notes('scope','Scope of works'),optional:false},notes()]
    defaults={status:'Draft',priority:'Normal',progress:'0',start:today(),due:today()}
  } else if(key==='orders') {
    prefix='PO';title='New purchase order'
    fields=[text('name','Order description'),projectField,choose('supplier','Supplier',records(data.suppliers)),date('date','Order date'),date('due','Expected delivery'),text('terms','Payment terms',true),{...number('discount','Order discount'),optional:true},{...number('vatRate','VAT rate (%)'),max:100,optional:true},notes()]
    defaults={date:today(),due:today()}
  } else if(key==='inventory') {
    prefix='SKU';title='New item'
    fields=[text('name','Material name'),text('category','Category'),text('unit','Unit of measure'),...(row?[]:[number('stock','Opening stock',0,1)]),number('minimum','Reorder point',0,1),number('cost','Standard unit cost'),text('location','Warehouse',true)]
    defaults={stock:'0',minimum:'0',cost:'0'}
  } else if(key==='billing') {
    prefix='INV';title='New billing'
    fields=[text('name','Billing description'),projectField,choose('type','Billing type',options(['Down payment','Progress billing','Final billing'])),date('date','Invoice date'),date('due','Payment due'),number('amount','Billed amount',.01),{...number('retention','Retention withheld',0,.01,'Optional. Defaults to 10% of the gross billed amount.'),optional:true},number('tax','Withholding amount',0,.01,'Enter the actual withholding for this bill.'),{...number('vat','VAT amount'),optional:true},{...number('other','Other adjustment',-Infinity),optional:true},choose('inclusive','Tax treatment',options(['Tax-inclusive','Tax-exclusive']))]
    defaults={date:today(),due:today(),type:'Progress billing',tax:'0',inclusive:'Tax-inclusive'}
  } else if(key==='expenses') {
    prefix='EXP';title='New expense'
    fields=[text('name','Expense description'),projectField,date('date','Expense date'),category('category',['Labor','Subcontractor','Materials','Transport','Fuel','Commission','Other']),choose('assignment','Subcontractor assignment',records(data.assignments),true),choose('vehicle','Vehicle',records(data.vehicles),true),number('amount','Amount',.01),text('reference','Reference',true)]
    defaults={date:today()}
  } else if(key==='movements') {
    prefix='MOV';title=route==='issuances'?'New issuance':'New adjustment'
    fields=[choose('item','Material',data.inventory.map(i=>({value:i.id,label:i.name+' · '+stock(data,i)+' available'}))),{...projectField,optional:route!=='issuances'},date('date','Transaction date'),number('quantity',route==='issuances'?'Quantity':'Stock change',route==='issuances'?1:-Infinity,1),text('reference','Reference')]
    defaults={date:today()}
  } else {
    const config=directoriesConfig[key]
    const nested=['milestones','documents','assignments'].includes(key)
    prefix=config.prefix;title='New '+config.title
    fields=[smallName,config.categories?category('category',config.categories):text('category','Category'),key==='assignments'?choose('contact','Subcontractor',records(data.subcontractors)):text('contact','Contact / custodian',true),key==='documents'?{key:'location',label:'Document link',type:'url'}:text('location','Location / reference',true),
      choose('status','Status',options(config.statuses??['Active','Inactive'])),...(nested||['equipment','vehicles','maintenance','trips'].includes(key)?[{...projectField,optional:!nested},date('due','Due date',true)]:[]),...(['maintenance','assignments'].includes(key)?[{...number('amount','Recorded cost'),optional:true}]:[]),notes()]
    if(['clients','suppliers','subcontractors'].includes(key))fields.push(text('phone','Phone',true),text('email','Email',true))
    if(key==='equipment')fields.push(text('serial','Serial number',true),date('acquired','Acquisition date',true),text('condition','Condition',true),{...number('amount','Acquisition cost'),optional:true})
    if(key==='vehicles')fields.push(text('plate','Plate number',true),text('make','Make',true),text('model','Model',true),{...number('mileage','Current mileage',0,1),optional:true},date('registration','Registration expiration',true))
    if(key==='trips')fields.push(choose('asset','Vehicle',records(data.vehicles)),{...number('mileage','Distance (km)',0),optional:true})
    if(key==='maintenance')fields.push(choose('asset','Asset or vehicle',records([...data.equipment,...data.vehicles])),date('completed','Completed date',true),date('nextService','Next service',true))
    defaults={status:config.statuses?.[0]??'Active',project:project??'',asset:asset??''}
  }
  return <Editor title={row?'Edit '+title.slice(4):title} fields={fields} close={close} defaults={{...defaults,...(row?stringValues(row):{}),...(row&&key==='billing'?{inclusive:(row as Bill).inclusive===false?'Tax-exclusive':'Tax-inclusive'}:{})}} items={key==='orders'?data.inventory:undefined} orderLines={key==='orders'?(row as Order|undefined)?.lines:undefined} submit={(v,lines)=>{
    const id=row?.id??uid(prefix)
    const format=(key:string)=>round(Number(v[key]||0))
    const base={id,name:v.name}
    if (key==='projects') {
      ensureDates(v,'start','due');ensureDates(v,'start','completed')
      if (format('contract')+format('adjustment')<0) throw Error('The revised contract cannot be negative.')
      if (row&&format('contract')+format('adjustment')<financial(data,row as Project).billed) throw Error('The revised contract cannot be below the amount already billed.')
      save(key,{...v,...base,client:v.client,location:v.location,scope:v.scope,reference:v.reference,manager:v.manager,contract:format('contract'),adjustment:format('adjustment'),start:v.start,due:v.due,progress:Number(v.progress),priority:v.priority,status:v.status as Project['status']})
    } else if(key==='orders') {
      ensureDates(v,'date','due');save(key,{...base,project:v.project,supplier:v.supplier,date:v.date,due:v.due,notes:v.notes,status:'Draft',terms:v.terms,discount:format('discount'),vatRate:format('vatRate'),lines})
    } else if(key==='inventory') save(key,{...base,category:v.category,unit:v.unit,stock:row?(row as Item).stock:Number(v.stock),minimum:Number(v.minimum),cost:format('cost'),location:v.location})
    else if(key==='billing') {
      ensureDates(v,'date','due');save(key,{...base,project:v.project,type:v.type,date:v.date,due:v.due,amount:format('amount'),retention:v.retention?format('retention'):round(format('amount')*.10),tax:format('tax'),vat:format('vat'),other:format('other'),inclusive:v.inclusive==='Tax-inclusive',paid:0,released:0,status:'Draft'})
    } else if(key==='expenses') save(key,{...base,project:v.project,category:v.assignment?'Subcontractor':v.category,date:v.date,amount:format('amount'),reference:v.reference,assignment:v.assignment,vehicle:v.vehicle})
    else if(key==='movements') issue({id,name:route==='issuances'?'Material issued':'Stock adjustment',type:route==='issuances'?'Issue':'Adjustment',item:v.item,project:v.project,date:v.date,quantity:Number(v.quantity)*(route==='issuances'?-1:1),cost:0,reference:v.reference})
    else save(key,{...base,category:v.category,contact:v.contact,location:v.location,status:v.status,project:v.project,due:v.due,amount:v.amount?format('amount'):undefined,notes:v.notes,phone:v.phone,email:v.email,asset:v.asset,serial:v.serial,acquired:v.acquired,condition:v.condition,plate:v.plate,make:v.make,model:v.model,mileage:v.mileage?Number(v.mileage):undefined,registration:v.registration,completed:v.completed,nextService:v.nextService})
    saved(id,key,!!row)
  }}/>
}
