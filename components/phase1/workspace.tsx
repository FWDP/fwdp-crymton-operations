'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowRight, Bell, BookOpen, ChevronRight, CircleHelp, Hexagon, LockKeyhole, Menu, Moon, PanelLeftClose, PanelLeftOpen, Search, Sun, X } from 'lucide-react'
import { phaseNavigation, phaseLabels, phaseFutureUpgrades } from '@/lib/edition'
import { navigation } from '@/lib/navigation'
import { roles, today } from '@/lib/domain'
import { usePhase } from '@/lib/phase1/store'
import { type Key, outstanding, companyFor } from '@/lib/phase1/model'
import { Button } from '../ui/button'
import { Modal } from '../shared'
import { CompanyLogo, CompanyProfileSettings } from './company-profile'
import { Registry } from './registry'
import { PhaseOverview, Reports } from './overview'
import { Checklist, DemoCenter, Help, LessonBanner } from './learning'

const iconByRoute=Object.fromEntries(navigation.flatMap(g=>g.links.map(l=>[l.route,l.icon])))
const alias:Record<string,string>={'customer-orders':'purchase-orders','purchase-requests':'expenses',assignments:'subcontractors','personnel-allocations':'personnel','subcontractor-billing':'billing',collections:'receivables'}
const pageHref=(route:string,id?:string)=>route==='dashboard'?'/':'/'+route+(id?'/'+encodeURIComponent(id):'')
const tourSteps=[
  ['Workspace navigation','Use the sidebar to move between projects, purchasing, billing and reports.','dashboard'],
  ['Dashboard','Review project status and progress, purchasing, subcontractor budgets, and customer collections.','dashboard'],
  ['Project monitoring','Open a project to see its dates, value, physical progress and linked records.','projects'],
  ['Customer purchase orders','Register orders received from customers and link them to projects.','customer-orders'],
  ['Purchase requests','Submit a request for approval, then convert it to a supplier order.','purchase-requests'],
  ['Supplier purchase orders','Review order lines, supplier, delivery and completion.','purchase-orders'],
  ['Supplier records','Review supplier contacts and their linked orders.','suppliers'],
  ['Subcontractors','Find subcontractor contacts and open their project assignments.','subcontractors'],
  ['Subcontractor assignments','Review assigned personnel, individual allocations, and billing from a project assignment.','assignments'],
  ['Personnel allocations','Review individual budgets within project assignments.','personnel-allocations'],
  ['Billing and collections','Issue a customer bill and record partial or full payments.','billing'],
  ['Payments and collections','See issued balances and open an invoice to review its payment history.','collections'],
  ['Reports','Filter a report and export the matching records.','reports'],
  ['Help & Learning','Find explanations here or practice the workflows in Demo Center.','help'],
]
const special=new Set(['dashboard','reports','help','demo','settings'])

export function PhaseWorkspace({route,id}:{route:string;id?:string}) {
  const {data,company,role,dark,practice,learning,learn,prefs,event,reset}=usePhase()
  const [ready,setReady]=useState(false)
  const [collapsed,setCollapsed]=useState(false)
  const [mobile,setMobile]=useState(false)
  const [panel,setPanel]=useState('')
  const [query,setQuery]=useState('')
  const router=useRouter()
  const tourOpen=ready&&learning.tourActive
  const [welcome,setWelcome]=useState(false)
  useEffect(()=>{void Promise.resolve(usePhase.persist.rehydrate()).then(()=>setReady(true))},[])
  useEffect(()=>{
    if(ready&&route==='dashboard')event({action:'view-dashboard',id:'',project:'',name:'Dashboard',route,date:today()})
    if(ready&&route==='projects'&&id&&data.projects.some(p=>p.id===id))event({action:'view-project',id,project:id,name:'Project',route,date:today()})
  },[ready,route,id,event,data.projects])
  useEffect(()=>{
    if(!ready)return
    const handler=(e:KeyboardEvent)=>{
      if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'){e.preventDefault();setPanel('search')}
    }
    window.addEventListener('keydown',handler)
    return ()=>window.removeEventListener('keydown',handler)
  },[ready])
  const step=tourSteps[learning.tour??0]
  const moveTour=(index:number)=>{learn({welcomed:true,tour:index,tourActive:true});router.push(pageHref(tourSteps[index][2]))}
  const beginTour=()=>{setWelcome(false);moveTour(learning.tour??0)}
  const spotlight=tourOpen&&route===step[2]
  const close=()=>setPanel('')
  const results=phaseNavigation.flatMap(g=>g.links.flatMap(([route,label])=>{
    const key=route==='collections'?'billing':route as Key
    const rows=query.trim()&&key in data?data[key].map(r=>({name:r.name,path:pageHref(route,r.id),subtitle:r.id,extra:['reference' in r?r.reference:'','client' in r?data.clients.find(c=>c.id===r.client)?.name:'','project' in r&&r.project?companyFor(data,r.project)?.name:'','payments' in r?r.payments.map(p=>p.reference).join(' '):''].filter(Boolean).join(' ')})):[]
    return [{name:label,path:pageHref(route),subtitle:'Page',extra:''},...rows]
  })).filter(r=>(r.name+' '+r.subtitle+' '+r.extra).toLowerCase().includes(query.toLowerCase().trim())).slice(0,15)
  const alerts=[
    ...data['purchase-requests'].filter(r=>r.status==='Submitted').map(r=>({name:r.name,path:pageHref('purchase-requests',r.id),detail:'Awaiting approval'})),
    ...data.billing.filter(b=>outstanding(b)>0&&b.due<today()).map(b=>({name:b.name,path:pageHref('billing',b.id),detail:'Overdue customer billing'})),
    ...data['subcontractor-billing'].filter(b=>outstanding(b)>0&&b.due<today()).map(b=>({name:b.name,path:pageHref('subcontractor-billing',b.id),detail:'Overdue subcontractor billing'})),
  ]
  const dismissWelcome=()=>{learn({welcomed:true});setWelcome(false)}
  return <div className={'app-shell'+(dark?' dark':'')+(collapsed?' collapsed':'')+(mobile?' mobile-open':'')}>
    {mobile&&<button className="mobile-backdrop" aria-label="Close navigation" onClick={()=>setMobile(false)}/>}
    <aside className="sidebar" aria-label="Workspace sidebar"><Link className="brand" href="/" onClick={()=>setMobile(false)}><span className="brand-mark">{company.logo?<CompanyLogo company={company}/>:<><Hexagon size={25}/><i/></>}</span><span className="phase-brand-name"><b title={company.name}>{company.name}</b><small>Operations Management System</small></span></Link>
      <div className="workspace-select"><span className="workspace-avatar">C</span><span><b>Phase 1 Demo</b><small>Powered by FWDP</small></span></div>
      <nav className="sidebar-nav" aria-label="Main navigation">{phaseNavigation.map(group=><section key={group.name}><h2>{group.name}</h2>{group.links.map(([key,label])=>{
        const Icon=iconByRoute[key]??iconByRoute[alias[key]]??BookOpen
        return <Link href={pageHref(key)} key={key} title={label} aria-label={label} aria-current={route===key?'page':undefined} className={(route===key?'active':'')+(spotlight&&key===route?' phase-tour-highlight':'')} onClick={()=>setMobile(false)}><Icon size={17}/><span>{label}</span>{route===key&&<i/>}</Link>
      })}</section>)}
        <section aria-label="Future Upgrades">
          <h2>Future Upgrades</h2>
          <span id="phase-upgrade-availability" hidden>Available as Future Upgrade</span>
          <ul className="phase-upgrade-list">
            {phaseFutureUpgrades.map(([key,label])=>{
              const Icon=iconByRoute[key]??BookOpen
              return <li key={key} title="Available as Future Upgrade" aria-label={label} aria-describedby="phase-upgrade-availability">
                <Icon size={17} aria-hidden="true"/>
                <span>{label}</span>
                <LockKeyhole className="phase-upgrade-lock" size={12} aria-hidden="true"/>
              </li>
            })}
          </ul>
        </section>
      </nav>
      <div className="sidebar-footer"><span className="online-dot"/><span>Phase 1 Demo</span><Button variant="ghost" aria-label={collapsed?'Expand sidebar':'Collapse sidebar'} onClick={()=>setCollapsed(!collapsed)}>{collapsed?<PanelLeftOpen size={16}/>:<PanelLeftClose size={16}/>}</Button></div>
    </aside>
    <div className="workspace-main">
      <header className="topbar"><div className="topbar-left"><Button className="mobile-toggle" variant="ghost" aria-label="Open navigation" onClick={()=>setMobile(!mobile)}><Menu size={22}/></Button><div className="breadcrumbs"><span>Workspace</span><ChevronRight size={13}/><strong>{phaseLabels[route]}</strong></div></div>
        <div className="header-actions"><button className="global-search" aria-label="Search workspace" onClick={()=>{setQuery('');setPanel('search')}}><Search size={17}/><span>Search workspace…</span></button>
        <Button variant="ghost" aria-label="Notifications" onClick={()=>setPanel('notifications')}><Bell size={18}/></Button><Button variant="ghost" aria-label="Page help" onClick={()=>setPanel('help')}><CircleHelp size={19}/></Button>
        <Button variant="ghost" aria-label="Switch theme" onClick={()=>prefs({dark:!dark})}>{dark?<Sun size={17}/>:<Moon size={17}/>}</Button>
        <button className="profile" aria-label="Demo role and profile" onClick={()=>setPanel('role')}><span>CR</span></button></div>
      </header>
      <main className={'content'+(spotlight?' phase-tour-content':'')}>
        {practice&&<div className="practice-banner">Practice mode is active. <Link href="/demo">Open Demo Center <ArrowRight size={14}/></Link></div>}
        <LessonBanner route={route} id={id}/>
        {route==='dashboard'&&<><PhaseOverview/><div className="dashboard-checklist"><Checklist/></div></>}
        {route==='reports'&&<Reports/>}
        {route==='help'&&<Help reopen={()=>setWelcome(true)}/>}
        {route==='demo'&&<DemoCenter tour={beginTour}/>}
        {route==='settings'&&<><div className="page-intro"><div><h1>Settings</h1><p>Manage the current browser’s Phase 1 demo.</p></div></div><h2 className="section-title">Company profile</h2><CompanyProfileSettings/><h2 className="section-title">Demo data and learning</h2><div className="panel settings">
          <div><div><h2>Reset learning progress</h2><p>Restore the first-run welcome and clear tutorial progress.</p></div><Button variant="outline" onClick={()=>setPanel('reset-learning')}>Reset learning progress</Button></div>
          <div><div><h2>Reset Phase 1 demo data</h2><p>Restore synthetic records and learning progress. In the main demo this also restores the default company profile.</p></div><Button variant="outline" onClick={()=>setPanel('reset-data')}>Reset demo data</Button></div>
        </div></>}
        {!special.has(route)&&<Registry key={route+'/'+(id??'')} module={route as Key|'collections'} id={id}/>}
      </main>
      <footer className="workspace-footer"><span>{company.name} Operations Management System · Phase 1 Demo</span><span>Powered by FWDP</span></footer>
    </div>
    {ready&&(!learning.welcomed||welcome)&&!panel&&<Modal title="Welcome to CRYMTON Phase 1" onClose={dismissWelcome}><div className="modal-body"><p>Explore project monitoring, purchasing, subcontractor budgets, billing, and reporting with synthetic records. Changes stay in this browser.</p></div>
      <div className="modal-footer"><Button variant="outline" onClick={dismissWelcome}>Explore on my own</Button><Button asChild variant="outline"><Link href="/demo" onClick={dismissWelcome}>Learn by doing</Link></Button><Button onClick={beginTour}>Start product tour</Button></div></Modal>}
    {tourOpen&&<section className="tour-card phase-tour" role="dialog" aria-label="Phase 1 product tour" onKeyDown={e=>{if(e.key==='Escape')learn({tourActive:false})}}>
      <div className="tour-heading"><span>Step {(learning.tour??0)+1} of {tourSteps.length}</span><Button aria-label="Close product tour" variant="ghost" onClick={()=>learn({tourActive:false})}><X size={16}/></Button></div>
      <progress aria-label="Tour progress" value={(learning.tour??0)+1} max={tourSteps.length}/><h2>{step[0]}</h2><p>{step[1]}</p>
      <div className="page-actions"><Button variant="outline" disabled={!learning.tour} onClick={()=>moveTour((learning.tour??0)-1)}>Back</Button>
      <Button variant="ghost" onClick={()=>learn({tourActive:false})}>Pause tour</Button><Button variant="ghost" onClick={()=>learn({tour:null,tourActive:false})}>Skip tour</Button><Button autoFocus onClick={()=>{if(learning.tour===tourSteps.length-1)learn({tour:null,tourActive:false,toured:true});else moveTour((learning.tour??0)+1)}}>{learning.tour===tourSteps.length-1?'Finish tour':'Next'}</Button></div></section>}
    {panel==='help'&&<Help route={route} close={close}/>}
    {panel==='search'&&<Modal title="Search workspace" onClose={close}><div className="modal-body"><label className="search-box"><Search size={17}/><input autoFocus aria-label="Global search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search pages or records…"/></label><div className="search-results">{results.map(r=><Link key={r.path} href={r.path} onClick={close}><div><strong>{r.name}</strong><small>{r.subtitle}</small></div><ArrowRight size={15}/></Link>)}{!results.length&&<p>No matching records.</p>}</div></div></Modal>}
    {panel==='notifications'&&<Modal title="Notifications" onClose={close}><div className="modal-body search-results">{alerts.slice(0,20).map(r=><Link key={r.path} href={r.path} onClick={close}><div><strong>{r.name}</strong><small>{r.detail}</small></div><ArrowRight size={15}/></Link>)}{!alerts.length&&<p>No open notifications.</p>}</div></Modal>}
    {panel==='role'&&<Modal title="Demo profile" onClose={close}><div className="modal-body"><label className="field">Demo role<select aria-label="Demo role" value={role} onChange={e=>prefs({role:e.target.value as typeof role})}>{roles.map(r=><option key={r}>{r}</option>)}</select></label><p>Switch roles to explore workflow permissions in the demo.</p></div><div className="modal-footer"><Button onClick={close}>Done</Button></div></Modal>}
    {panel.startsWith('reset-')&&<Modal title="Confirm Phase 1 reset" onClose={close}><p className="modal-body">{panel==='reset-learning'?'Clear Phase 1 onboarding and tutorial progress?':'Restore the original Phase 1 demo dataset and clear its learning progress?'}</p><div className="modal-footer"><Button variant="outline" onClick={close}><X size={16}/> Cancel</Button><Button onClick={()=>{reset(panel==='reset-learning');close()}}>Confirm reset</Button></div></Modal>}
  </div>
}
