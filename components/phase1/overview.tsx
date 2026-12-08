'use client'

import { useState } from 'react'
import Link from 'next/link'
import { ArrowRight, ArrowUpRight, BriefcaseBusiness, FileText, ShoppingCart } from 'lucide-react'
import { usePhase } from '@/lib/phase1/store'
import { type PhaseData, issued, outstanding, paid, total, orderTotal, budgetUsed, billStatus, companyFor, isArchived } from '@/lib/phase1/model'
import { money, today, type Project } from '@/lib/domain'
import { Badge, Table, type Column } from '../shared'
import { CompanyHeading } from './company-profile'
import { Button } from '../ui/button'

const isActive = (p:Project) => ['Ongoing','On Hold','Scheduled'].includes(p.status)
export function projectSummary(d:PhaseData,p:Project) {
  const customerOrders=d['customer-orders'].filter(r=>r.project===p.id&&r.status!=='Cancelled')
  const supplierOrders=d['purchase-orders'].filter(r=>r.project===p.id&&r.status!=='Cancelled')
  const bills=d.billing.filter(r=>r.project===p.id&&issued(r))
  const assignments=d.assignments.filter(r=>r.project===p.id&&r.status!=='Cancelled')
  const contractorBills=d['subcontractor-billing'].filter(r=>r.project===p.id&&issued(r))
  return {
    customerOrder:total(customerOrders,r=>r.amount), supplierOrder:total(supplierOrders,orderTotal),
    billed:total(bills,r=>r.amount), collected:total(bills,paid), uncollected:total(bills,outstanding),
    budget:total(assignments,r=>r.amount), allocated:total(assignments,r=>budgetUsed(d,r.id)),
    contractorBilled:total(contractorBills,r=>r.amount), contractorPaid:total(contractorBills,paid), contractorOpen:total(contractorBills,outstanding),
  }
}
const short = (value:number) => value>=1000000?'₱'+(value/1000000).toFixed(2)+'M':money(value)
function List({title,rows}:{title:string;rows:{id:string;name:string;detail:string;url:string}[]}) {
  return <section className="panel"><div className="panel-head"><h2>{title}</h2></div>
    {rows.length?rows.slice(0,4).map(r=><Link className="attention-row" href={r.url} key={r.id}><span className="phase-list-icon"><FileText size={16}/></span><span><b>{r.name}</b><small>{r.detail}</small></span><ArrowRight size={14}/></Link>):<p className="empty">No matching records.</p>}
  </section>
}
export function PhaseOverview() {
  const {data,activity,archives}=usePhase()
  const [status,setStatus]=useState('')
  const [from,setFrom]=useState('')
  const [until,setUntil]=useState('')
  const projects=data.projects.filter(p=>(!status||p.status===status)&&(!from||p.due>=from)&&(!until||p.start<=until))
  const ids=new Set(projects.map(p=>p.id))
  const summaries=projects.map(p=>projectSummary(data,p))
  const requests=data['purchase-requests'].filter(p=>ids.has(p.project)&&p.status==='Submitted')
  const orders=data['purchase-orders'].filter(p=>ids.has(p.project)&&!['Completed','Cancelled'].includes(p.status))
  const active=projects.filter(p=>isActive(p)&&!isArchived(archives,'projects',p.id))
  const values=[
    ['Active projects',String(active.length),projects.length+' projects · '+projects.filter(p=>p.status==='Completed').length+' completed','/projects',BriefcaseBusiness,'indigo'],
    ['Customer billing',short(total(summaries,s=>s.billed)),short(total(summaries,s=>s.collected))+' collected','/billing',FileText,'emerald'],
    ['Uncollected billing',short(total(summaries,s=>s.uncollected)),'Open customer balances','/collections',FileText,'orange'],
    ['Open supplier orders',String(orders.length),requests.length+' requests pending approval','/purchase-orders',ShoppingCart,'violet'],
  ] as const
  const groups=[
    {title:'Customer billing and collections', rows:[['Issued',total(summaries,s=>s.billed)],['Collected',total(summaries,s=>s.collected)],['Uncollected',total(summaries,s=>s.uncollected)]]},
    {title:'Project value and purchasing', rows:[['Project contracts',total(projects,p=>p.contract)],['Customer PO value',total(summaries,s=>s.customerOrder)],['Supplier PO value',total(summaries,s=>s.supplierOrder)]]},
    {title:'Subcontractor allocation', rows:[['Assignment budget',total(summaries,s=>s.budget)],['Personnel allocation',total(summaries,s=>s.allocated)],['Issued bills',total(summaries,s=>s.contractorBilled)],['Paid',total(summaries,s=>s.contractorPaid)],['Outstanding bills',total(summaries,s=>s.contractorOpen)]]},
  ] satisfies {title:string;rows:[string,number][]}[]
  const list=(rows:{id:string;name:string;status:string}[],key:string)=>rows.map(r=>({...r,detail:r.status,url:'/'+key+'/'+r.id}))
  return <>
    <div className="page-intro"><div><h1>Management Dashboard</h1><p>Track project delivery, purchasing, subcontractors and collections.</p></div></div>
    <div className="filter-strip"><select aria-label="Project status" value={status} onChange={e=>setStatus(e.target.value)}><option value="">All project statuses</option>{Array.from(new Set(data.projects.map(p=>p.status))).map(s=><option key={s}>{s}</option>)}</select>
      <label className="inline-label">Projects active from <input type="date" value={from} onChange={e=>setFrom(e.target.value)}/></label><label className="inline-label">Through <input type="date" value={until} onChange={e=>setUntil(e.target.value)}/></label>
    </div>
    <section className="metric-grid" data-tour="metrics" aria-label="Key performance indicators">{values.map(([name,value,detail,href,Icon,tone])=><Link href={href} className="panel metric" key={name}><div className="metric-top"><span className={'metric-icon '+tone}><Icon size={18}/></span><ArrowUpRight className="metric-arrow" size={16}/></div><span className="metric-label">{name}</span><strong>{value}</strong><small>{detail}</small></Link>)}</section>
    <div className="phase-summary-grid">{groups.map(group=><section className="panel phase-summary" key={group.title}><div className="panel-head"><h2>{group.title}</h2></div>{group.rows.map(([name,value])=><div className="phase-bar" key={name}><span>{name}</span><strong>{money(value)}</strong><progress aria-label={name} value={value} max={Math.max(1,...group.rows.map(([,v])=>v))}/></div>)}</section>)}</div>
    <div className="activity-grid"><section className="panel"><div className="panel-head"><h2>Recent projects and progress</h2><Link className="text-link" href="/projects">All projects <ArrowRight size={14}/></Link></div>
      {[...projects].sort((a,b)=>b.start.localeCompare(a.start)).slice(0,5).map(p=><div key={p.id} className="dashboard-event"><Link className="record-link" href={'/projects/'+p.id}>{p.name}</Link><Badge>{p.status}</Badge><span>{companyFor(data,p.id)?.name}</span><small className="progress-inline"><progress aria-label="Physical progress" max={100} value={p.progress}/>{p.progress}%</small></div>)}
    </section><section className="panel"><div className="panel-head"><h2>Project status summary</h2></div>{Array.from(new Set(projects.map(p=>p.status))).map(s=><div className="phase-bar" key={s}><span>{s}</span><strong>{projects.filter(p=>p.status===s).length}</strong><progress aria-label={s} max={Math.max(projects.length,1)} value={projects.filter(p=>p.status===s).length}/></div>)}</section></div>
    <div className="phase-summary-grid">
      <List title="Overdue projects" rows={list(projects.filter(p=>!['Completed','Cancelled'].includes(p.status)&&p.due<today()),'projects')}/>
      <List title="Approaching deadlines" rows={list(projects.filter(p=>isActive(p)&&p.due>=today()).sort((a,b)=>a.due.localeCompare(b.due)).map(p=>({...p,status:p.due})),'projects')}/>
      <List title="Pending purchase requests" rows={list(requests,'purchase-requests')}/>
      <List title="Open supplier purchase orders" rows={list(orders,'purchase-orders')}/>
      <List title="Outstanding customer bills" rows={list(data.billing.filter(b=>ids.has(b.project)&&outstanding(b)>0).map(b=>({...b,status:[companyFor(data,b.project)?.name,money(outstanding(b))].filter(Boolean).join(' · ')})),'billing')}/>
      <List title="Pending subcontractor payments" rows={list(data['subcontractor-billing'].filter(b=>ids.has(b.project)&&outstanding(b)>0).map(b=>({...b,status:money(outstanding(b))})),'subcontractor-billing')}/>
      <List title="Recent activity" rows={activity.filter(a=>!a.project||ids.has(a.project)).map((a,i)=>({id:String(i),name:a.name,detail:a.action.replaceAll('-',' ')+' · '+a.date,url:'/'+a.route+'/'+a.id}))}/>
    </div>
  </>
}
type ReportRow = {clientId:string;id:string;label:string;project:string;status:string;date:string;data:Record<string,string|number>}
export function Reports() {
  const {data,company,event}=usePhase()
  const [report,setReport]=useState('Consolidated project report')
  const [project,setProject]=useState('')
  const [client,setClient]=useState('')
  const [status,setStatus]=useState('')
  const [from,setFrom]=useState('')
  const [until,setUntil]=useState('')
  const reports=['Consolidated project report','Project registry','Project status','Project progress','Customer purchase orders','Purchase requests','Supplier purchase orders','Supplier purchase summary','Subcontractor allocations','Subcontractor billing','Customer billing','Customer collections']
  const make=(id:string,label:string,project:string,status:string,date:string,values:ReportRow['data'],clientId=companyFor(data,project)?.id??''):ReportRow=>({clientId,id,label,project,status,date,data:{...(clientId?{Customer:data.clients.find(c=>c.id===clientId)?.name??''}:{}),...values}})
  let rows:ReportRow[]
  switch(report) {
    case 'Customer purchase orders':rows=data['customer-orders'].map(r=>make(r.id,r.reference,r.project,r.status,r.date,{Amount:r.amount},r.client));break
    case 'Purchase requests':case 'Supplier purchase orders':rows=data[report==='Purchase requests'?'purchase-requests':'purchase-orders'].map(r=>make(r.id,r.name,r.project,r.status,r.date,{Supplier:data.suppliers.find(s=>s.id===r.supplier)?.name??'',Amount:orderTotal(r)}));break
    case 'Supplier purchase summary':rows=data['purchase-orders'].filter(r=>r.status!=='Cancelled').map(r=>make(r.id,data.suppliers.find(s=>s.id===r.supplier)?.name??r.supplier,r.project,r.status,r.date,{Amount:orderTotal(r)}));break
    case 'Subcontractor allocations':rows=data['personnel-allocations'].flatMap(r=>{
      const a=data.assignments.find(a=>a.id===r.assignment)
      return a?[make(r.id,r.name,a.project,r.status,r.start,{Subcontractor:data.subcontractors.find(s=>s.id===a.subcontractor)?.name??'',Assignment:a.id,'Individual budget':r.amount})]:[]
    });break
    case 'Subcontractor billing':case 'Customer billing':case 'Customer collections':
      rows=data[report==='Subcontractor billing'?'subcontractor-billing':'billing'].filter(r=>report!=='Customer collections'||r.payments.length).map(r=>make(r.id,r.reference,r.project,billStatus(r),r.date,{Billed:issued(r)?r.amount:0,Paid:paid(r),Outstanding:outstanding(r)}));break
    default:rows=data.projects.map(p=>{
      const s=projectSummary(data,p)
      return make(p.id,p.name,p.id,p.status,p.start,{'Target completion':p.due,'Physical progress (%)':p.progress,'Contract value':p.contract,...(report!=='Consolidated project report'?{}:{'Customer PO':s.customerOrder,'Supplier PO':s.supplierOrder,Billed:s.billed,Collected:s.collected,Uncollected:s.uncollected,'Subcontract budget':s.budget,'Personnel allocation':s.allocated,'Subcontract billed':s.contractorBilled,'Subcontract paid':s.contractorPaid,'Subcontract outstanding':s.contractorOpen})})
    })
  }
  const matched=rows.filter(r=>(!project||r.project===project)&&(!client||r.clientId===client)&&(!status||status===r.status)&&(!from||r.date>=from)&&(!until||r.date<=until))
  const visible=report==='Supplier purchase summary'?Array.from(new Set(matched.map(r=>r.label))).map(label=>{
    const orders=matched.filter(r=>r.label===label)
    const supplier=data.suppliers.find(s=>s.name===label)
    return make(supplier?.id??label,label,'','','',{'Orders':orders.length,'Total PO value':total(orders,r=>Number(r.data.Amount))})
  }):matched
  const linkRoute=report==='Customer purchase orders'?'customer-orders':report==='Purchase requests'?'purchase-requests':report==='Supplier purchase summary'?'suppliers':report==='Supplier purchase orders'?'purchase-orders':report==='Subcontractor allocations'?'personnel-allocations':report==='Subcontractor billing'?'subcontractor-billing':report.startsWith('Customer')?'billing':'projects'
  const columns:Column<ReportRow>[]=[
    {key:'label',name:'Record',value:r=>r.label,render:r=><Link className="record-link" href={'/'+linkRoute+'/'+r.id}>{r.label}</Link>},
    ...(report==='Supplier purchase summary'?[]:[{key:'project',name:'Project',value:(r:ReportRow)=>r.project},{key:'status',name:'Status',value:(r:ReportRow)=>r.status},{key:'date',name:'Date',value:(r:ReportRow)=>r.date}]),
    ...Array.from(new Set((report==='Supplier purchase summary'?visible:rows).flatMap(row=>Object.keys(row.data)))).map(key=>({key,name:key,value:(r:ReportRow)=>r.data[key]??'',render:(r:ReportRow)=>typeof r.data[key]==='number'&&!key.includes('%')&&key!=='Orders'?money(r.data[key]):r.data[key]})),
  ]
  const recordReport=(exported:ReportRow[])=>event({action:report==='Consolidated project report'?'export-report':'export-other-report',id:'',project,date:today(),name:report,route:'reports',projects:[...new Set(exported.map(r=>r.project))]})
  return <><div className="page-intro"><div><h1>Management Reports</h1><p>Review operational totals and export the filtered records.</p></div><div className="page-actions">
    <Button variant="outline" onClick={()=>{recordReport(visible);window.print()}}>Print report</Button></div></div>
    <CompanyHeading company={company}/>
    <div className="filter-strip"><select aria-label="Report type" value={report} onChange={e=>{setReport(e.target.value);setStatus('')}}>{reports.map(r=><option key={r}>{r}</option>)}</select>
      <select aria-label="Filter by project" className="project-filter" value={project} onChange={e=>setProject(e.target.value)}><option value="">All projects</option>{data.projects.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select>
      <select aria-label="Filter by customer" value={client} onChange={e=>setClient(e.target.value)}><option value="">All customers</option>{data.clients.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select>
      <select aria-label="Filter by status" value={status} onChange={e=>setStatus(e.target.value)}><option value="">All statuses</option>{Array.from(new Set(rows.map(r=>r.status))).map(s=><option key={s}>{s}</option>)}</select>
      <label className="inline-label">From <input type="date" value={from} onChange={e=>setFrom(e.target.value)}/></label><label className="inline-label">To <input type="date" value={until} onChange={e=>setUntil(e.target.value)}/></label>
    </div><Table key={report} rows={visible} columns={columns} exportName={'crymton-'+report.toLowerCase().replaceAll(' ','-')} exportMetadata={{Company:company.name,Address:company.address,Phone:company.phone,Email:company.email,Provider:'Powered by FWDP'}} onExport={recordReport}/></>
}
