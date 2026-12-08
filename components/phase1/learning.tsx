'use client'

import { useState } from 'react'
import Link from 'next/link'
import { BookOpen, Check, Circle, GraduationCap, Play } from 'lucide-react'
import { Button } from '../ui/button'
import { Modal } from '../shared'
import { paths, usePhase, type Path } from '@/lib/phase1/store'

const names:Record<Path,string> = {
  companies:'Add, Rename and Use a Customer Company',profile:'Configure the Company Profile',restore:'Restore Demo Data',
  dashboard:'Explore the Management Dashboard',project:'Create and Monitor a Project',customer:'Register a Customer Purchase Order',
  request:'Create a Purchase Request',conversion:'Convert a Purchase Request into a Supplier PO',assignment:'Assign Subcontractors and Allocate Personnel Budgets',
  contractor:'Monitor Subcontractor Billing and Payments',billing:'Create Customer Progress Billing',collection:'Record Customer Collections',
  reports:'Generate Management Reports',lifecycle:'Complete Phase 1 Business Lifecycle',
}
const steps:Record<string,[string,string]> = {
  'new-clients':['clients','Open Customers, select New Customer, enter the Company name and contact details, then Save record.'],
  'edit-clients':['clients','Open the company you added, select Edit record, change the Company name or contact details, and select Save record.'],
  'edit-company-profile':['settings','As Administrator, open Settings → Edit company profile. Change the operating Company name, Business address, Phone or Email. To add a logo, select a PNG, JPEG or WebP under 512 KB. Select Save record.'],
  'reset-demo-data':['settings','Try this in practice mode. Open Settings → Reset demo data, read the confirmation and choose Confirm reset to restore the sample records. Choose Cancel to keep your records.'],
  'view-dashboard':['dashboard','Open Dashboard. Compare billed, collected, and uncollected amounts. Open a project from Recent projects.'],
  'view-project':['projects','Open an existing project and check its timeline and physical progress.'],
  'new-projects':['projects','Select New Project and choose the company you just registered, or an existing customer if you are practicing project setup. Enter the scope, contract value, dates and physical progress.'],
  'new-customer-orders':['customer-orders','Select New Customer PO. Choose a customer, enter the PO reference and amount, and save. For the complete lifecycle, leave Project blank so you can create it in the next step.'],
  'link-project':['customer-orders','Open the customer PO you just saved. Select Create linked project, complete the project details, and save.'],
  'new-purchase-requests':['purchase-requests','Select New Purchase Request. Choose your project and enter goods or services, quantities, unit costs and the required date.'],
  'submit-request':['purchase-requests','Open your draft purchase request and select Submit request.'],
  'approve-request':['purchase-requests','Open a submitted request. With Administrator or Management selected, choose Approve request.'],
  'convert-request':['purchase-requests','Open the approved request and select Convert to Supplier PO. Confirm the supplier and line prices, then save.'],
  'order-ordered':['purchase-orders','Open the converted supplier PO. Approve the order, then select Mark ordered.'],
  'new-assignments':['assignments','Select New Subcontractor Assignment, choose your project and subcontractor, and enter the scope, dates and budget.'],
  'new-personnel-allocations':['assignments','Open your project assignment. Select Add personnel allocation, enter the person’s work description and individual budget, and save.'],
  'issue-subcontractor-billing':['subcontractor-billing','Create a bill linked to your subcontractor assignment. Use an amount within its budget, open the draft, and select Issue billing.'],
  'pay-subcontractor-billing':['subcontractor-billing','Open the issued bill and record a partial or full payment with a date and reference. Review the remainder.'],
  'issue-billing':['billing','Create a customer bill using your project and, where available, its customer PO. Open the draft and select Issue billing.'],
  'pay-billing':['billing','Open the issued customer bill and record a payment with a date and reference. Check how much is still uncollected.'],
  'export-report':['reports','Open Reports, select Consolidated project report, and filter to your project if desired. Export Excel or Print report.'],
}
const checklist=['view-dashboard','view-project','new-projects','new-customer-orders','new-purchase-requests','convert-request','new-assignments','new-personnel-allocations','issue-subcontractor-billing','pay-subcontractor-billing','issue-billing','pay-billing','export-report']
const checklistLabels=['Explore the dashboard','Open an existing project','Create a project','Register a customer PO','Create a purchase request','Convert a request to a supplier PO','Assign a subcontractor','Allocate a personnel budget','Issue a subcontractor bill','Record a subcontractor payment','Issue a customer bill','Record a customer payment','Generate a management report']
const learningHref=(route:string)=>route==='dashboard'?'/':'/'+route
const sections=[
  {title:'Add, edit or archive a customer company',routes:['clients','projects','customer-orders','billing','collections'],actions:['new-clients','edit-clients','new-projects'],result:'Search in Customers or filter by status and record visibility. Open a company and choose Archive record to remove it from new customer selections. Related records stay linked. Choose Archived records to find and restore it.'},
  {title:'Change the operating company profile',routes:['settings','reports'],actions:['edit-company-profile'],result:'Branding and new document previews use the saved profile. Issued documents can retain the company and party names and addresses captured at issue.'},
  {title:'Edit records and restore sample data',routes:['settings','projects','purchase-requests','purchase-orders','suppliers','subcontractors','assignments','personnel-allocations','billing','subcontractor-billing','users'],actions:['reset-demo-data'],result:'Open a record and select Edit record when available. For submitted or finalized transactions use the workflow actions on the record. Issued bills with payments retain their recorded values. Reset learning progress separately from demo data.'},
  {title:'Track projects and customer orders',routes:['projects','customer-orders'],actions:['new-projects','new-customer-orders','link-project'],result:'The customer PO appears under the project. Its amount and project contract value are shown separately.'},
  {title:'Request goods and services',routes:['purchase-requests','purchase-orders','suppliers'],actions:['new-purchase-requests','submit-request','approve-request','convert-request','order-ordered'],result:'The request keeps a link to the one resulting supplier order. Mark delivered as the supplier completes delivery.'},
  {title:'Assign subcontractors and allocate personnel budgets',routes:['subcontractors','assignments','personnel-allocations'],actions:['new-assignments','new-personnel-allocations'],result:'The assignment shows its budget, individual allocations and the remaining amount.'},
  {title:'Monitor subcontractor billing and payments',routes:['subcontractor-billing','assignments'],actions:['issue-subcontractor-billing','pay-subcontractor-billing'],result:'Paid amounts reduce issued bill balances. Unbilled budget appears separately.'},
  {title:'Issue customer bills and record collections',routes:['billing','collections'],actions:['issue-billing','pay-billing'],result:'An issued bill increases billed and uncollected amounts. Payments increase collections and reduce the remaining balance.'},
  {title:'Read the dashboard and export reports',routes:['dashboard','reports'],actions:['view-dashboard','export-report'],result:'Reports show matching operational records. The consolidated report separates contract value, purchase orders, billing, collections and subcontractor amounts.'},
  {title:'Switch roles and practice safely',routes:['users','settings','demo','help'],actions:[],result:'Use the demo profile to switch roles. The Demo Center offers a separate practice dataset, and Settings can reset the current Phase 1 demo.'},
]
const terms=[
  ['Customer PO','An order received from a customer for agreed work.'],
  ['Purchase Request','An internal request for goods or services before creating a supplier order.'],
  ['Supplier PO','An order sent to a supplier for goods or services.'],
  ['Project Duration','Calendar days from start to target completion.'],
  ['Physical Progress','The percentage of work completed on the project.'],
  ['Personnel Budget Allocation','Part of a subcontractor assignment budget assigned to one person.'],
  ['Subcontractor Billing','A subcontractor’s request for payment under an assignment.'],
  ['Progress Billing','A bill for a portion of the agreed work.'],
  ['Collected Amount','Payments already recorded against issued customer bills.'],
  ['Uncollected Amount','Issued customer billing still outstanding after payments.'],
]
const faq=[
  ['Can I keep exploring after refresh?','The current browser saves Phase 1 records and learning progress.'],
  ['Can I add more than one customer order to a project?','Yes. Each customer PO must belong to the same customer as the project it links to.'],
  ['Do I need a live account to explore?','The profile lets you switch demo roles. Use Administrator to complete the entire lifecycle.'],
]
const rolePaths:Record<string,Path[]> = {
  Management:['dashboard','conversion','reports'], 'Operations Staff':['companies','project','customer','request','conversion','assignment'],
  'Finance Staff':['contractor','billing','collection','reports'],
}
export function Help({route,close,reopen}:{route?:string;close?:()=>void;reopen?:()=>void}) {
  const [search,setSearch]=useState('')
  const matches=(words:string)=>words.toLowerCase().includes(search.trim().toLowerCase())
  const glossary=terms.filter(pair=>matches(pair.join(' ')))
  const questions=faq.filter(pair=>matches(pair.join(' ')))
  const visible=sections.filter(s=>(!route||s.routes.includes(route))&&[s.title,s.result,...s.actions.map(a=>steps[a][1])].join(' ').toLowerCase().includes(search.toLowerCase()))
  const body=<><label className="search-box"><input aria-label="Search help" placeholder="Search workflow help…" value={search} onChange={e=>setSearch(e.target.value)}/></label><div className="help-grid phase-help-grid">
    {visible.map(section=><details key={section.title} className="panel article help-content"><summary>{section.title}</summary><ol className="article-steps">{section.actions.map(a=><li key={a}>{steps[a][1]}</li>)}</ol><p>{section.result}</p></details>)}
    {!visible.length&&<p>No matching help articles.</p>}</div>
    {!route&&glossary.length>0&&<><h2 className="section-title">Glossary</h2><dl className="panel details">{glossary.map(([term,definition])=><div key={term}><dt>{term}</dt><dd>{definition}</dd></div>)}</dl></>}
    {!route&&questions.length>0&&<><h2 className="section-title">Frequently asked questions</h2><section className="panel article help-content">{questions.map(([question,answer])=><details key={question}><summary>{question}</summary><p>{answer}</p></details>)}</section></>}
    <div className="section-actions"><Button asChild variant="outline"><Link href={route?'/help':'/demo'} onClick={close}><BookOpen size={16}/> {route?'Open Help & Learning':'Open guided tutorials'}</Link></Button>{reopen&&<Button variant="outline" onClick={reopen}>Reopen welcome</Button>}</div></>
  return close?<Modal title="Page help" onClose={close}><div className="modal-body">{body}</div></Modal>:<><div className="page-intro"><div><h1>Help &amp; Learning</h1><p>Find guidance for Phase 1 workflows.</p></div></div>{body}</>
}
export function Checklist() {
  const actions=usePhase(s=>s.learning.actions)
  const count=checklist.filter(c=>actions.includes(c)).length
  return <section className="panel checklist"><div className="panel-head"><div><h2>Getting started</h2><p>{count} of {checklist.length} complete</p></div></div><progress aria-label="Checklist progress" value={count} max={checklist.length}/>
    {checklist.map((c,i)=><Link key={c} className="checklist-row" href={learningHref(steps[c][0])}>{actions.includes(c)?<Check size={16}/>:<Circle size={16}/>}<span>{checklistLabels[i]}</span></Link>)}</section>
}
export function LessonBanner({route,id}:{route:string;id?:string}) {
  const {learning,learn}=usePhase()
  const l=learning.lesson
  if(!l)return null
  const action=paths[l.path][l.index]
  const [target,instruction]=steps[action]
  const detail=['edit-clients','link-project','submit-request','approve-request','convert-request','order-ordered','new-personnel-allocations','pay-billing','pay-subcontractor-billing'].includes(action)?l.record:''
  return <div className="tutorial-banner"><GraduationCap size={20}/><div><strong>{names[l.path]} · Step {l.index+1} of {paths[l.path].length}</strong>
    <p>{l.paused?'Tutorial paused. Resume when you are ready.':instruction}</p></div>
    {!l.paused&&(target!==route||detail&&detail!==id)&&<Button asChild variant="outline"><Link href={learningHref(target)+(detail?'/'+detail:'')}>Open step</Link></Button>}
    <Button variant="ghost" onClick={()=>learn({lesson:{...l,paused:!l.paused}})}>{l.paused?'Resume tutorial':'Pause tutorial'}</Button>
    <Button variant="ghost" onClick={()=>learn({lesson:null})}>Exit tutorial</Button>
  </div>
}
export function DemoCenter({tour}:{tour:()=>void}) {
  const {practice,practiceMode,learning,start}=usePhase()
  const [role,setRole]=useState('')
  const available=rolePaths[role]??(Object.keys(paths) as Path[])
  return <><div className="page-intro"><div><h1>Demo Center</h1><p>Try the Phase 1 workflows with synthetic records.</p></div>
    <div className="page-actions"><Button variant="outline" onClick={tour}>{learning.tour===null?'Start product tour':'Resume product tour'}</Button>
    <Button variant="outline" onClick={()=>{if(!practice||window.confirm('Exit practice and discard its changes?'))practiceMode()}}>{practice?'Exit practice mode':'Enter practice mode'}</Button></div></div>
    <div className="learning-grid"><Checklist/><section><div className="learning-head"><h2>Guided business tutorials</h2><select aria-label="Learning path" value={role} onChange={e=>setRole(e.target.value)}><option value="">All learning paths</option>{Object.keys(rolePaths).map(role=><option key={role}>{role}</option>)}</select></div><div className="help-grid">
      {available.map(p=><div key={p} className="panel tutorial-card"><GraduationCap size={19}/><h3>{names[p]}</h3><p>{paths[p].length} {paths[p].length===1?'step':'steps'}{learning.completed.includes(p)?' · Completed':''}</p>
        <Button asChild variant="outline"><Link href={learningHref(steps[paths[p][0]][0])} onClick={()=>{if(p==='restore'&&!practice)practiceMode();start(p)}}><Play size={14}/> Start tutorial</Link></Button></div>)}
    </div></section></div></>
}
