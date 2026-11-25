'use client'

import { useEffect, useState, type FormEvent } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeft, ArrowRight, Bell, CalendarDays, ChevronDown, ChevronRight, CircleHelp, Command, Compass, Hexagon, Menu, Moon, PanelLeftClose, PanelLeftOpen, Search, Sun, X } from 'lucide-react'
import { branding, roles, today, stock } from '@/lib/domain'
import { href, labels, navigation } from '@/lib/navigation'
import { useWorkspace } from '@/lib/repository'
import { Dashboard } from './dashboard'
import { RecordsPage } from './records'
import { Checklist, ContextHelp, DemoCenter, HelpCenter, SettingsPage, TutorialBanner } from './learning'
import { Modal } from './shared'
import { Button } from './ui/button'

const tour = [
  {target:'navigation',title:'Navigate the workspace',body:'Use the sidebar to switch between projects, procurement, finance, and inventory.',url:'/'},
  {target:'content',title:'Work with live demo records',body:'Each page draws from the current browser’s workspace. Dashboard cards link to the underlying records.',url:'/'},
  {target:'metrics',title:'Read the dashboard metrics',body:'Review contracts, actual collections, open receivables, and active projects. Select a card to see its records.',url:'/'},
  {target:'global-search',title:'Find a record',body:'Search by name, reference, material, or page. Use Ctrl or Command and K to open search.',url:'/'},
  {target:'content',title:'Find and filter projects',body:'Use status, month, and search to narrow the table. Select a project name to see its details.',url:'/projects'},
  {target:'content',title:'Review project detail',body:'Follow milestones, financials, billing, purchasing and costs using the section tabs.',url:'/projects/PRJ-101'},
  {target:'content',title:'Manage supplier orders',body:'Open purchase orders to move them through approval, issue, and receiving.',url:'/purchase-orders'},
  {target:'content',title:'Track project billing',body:'Progress Billing tracks issued invoices, collections, withholding, and retention.',url:'/billing'},
  {target:'content',title:'Monitor stock and assets',body:'Inventory Overview shows available stock and reorder thresholds. Equipment and Vehicles track assignments.',url:'/inventory'},
  {target:'content',title:'Review and export reports',body:'Choose a report and filter the data. Export the matching records to Excel or CSV.',url:'/reports'},
  {target:'notifications',title:'Review operational alerts',body:'The notifications button shows low-stock materials and purchase orders awaiting approval.'},
  {target:'profile',title:'Switch demo roles',body:'Use the profile control to explore Administrator, Management, Operations Staff, and Finance Staff views.'},
  {target:'context-help',title:'Get help where you work',body:'Select Page help for step-by-step instructions related to the open page.'},
  {target:'content',title:'Learn by doing',body:'Demo Center offers guided tutorials, a checklist, and an isolated practice dataset.',url:'/demo'},
  {target:'content',title:'Restore the original demo',body:'From Settings, reset synthetic data or reset learning progress. Both actions ask you to confirm.',url:'/settings'},
]

export function Workspace({route,id}:{route:string;id?:string}) {
  const {data,role,setRole,dark,toggleDark,practice,learning,learn}=useWorkspace()
  const router=useRouter()
  const [hydrated,setHydrated]=useState(false)
  const [collapsed,setCollapsed]=useState(false)
  const [mobile,setMobile]=useState(false)
  const [open,setOpen]=useState<'search'|'notification'|'help'|'profile'|null>(null)
  const [welcomeOpen,setWelcomeOpen]=useState(false)
  const [query,setQuery]=useState('')
  const tourStep=hydrated&&learning.tourActive ? learning.tourStep??0 : null
  const [tourRect,setTourRect]=useState<DOMRect|null>(null)
  useEffect(()=>{
    void Promise.resolve(useWorkspace.persist.rehydrate()).then(()=>setHydrated(true))
  },[])
  useEffect(()=>{
    if(hydrated&&route==='help'&&!learning.visited) learn({visited:true})
  },[hydrated,route,learning.visited,learn])
  useEffect(()=>{
    const handle=(event:KeyboardEvent)=>{
      if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==='k') {
        event.preventDefault()
        setOpen('search')
      }
    }
    document.addEventListener('keydown',handle)
    return ()=>document.removeEventListener('keydown',handle)
  },[])
  useEffect(()=>{
    if(tourStep===null)return
    const step=tour[tourStep]
    const target=document.querySelector<HTMLElement>('[data-tour="'+step.target+'"]')
    target?.scrollIntoView({block:'nearest',inline:'nearest'})
    const measure=()=>setTourRect(target?.getBoundingClientRect()??null)
    const frame=requestAnimationFrame(measure)
    window.addEventListener('resize',measure)
    window.addEventListener('scroll',measure,true)
    return ()=>{cancelAnimationFrame(frame);window.removeEventListener('resize',measure);window.removeEventListener('scroll',measure,true)}
  },[tourStep,route,id])
  const showTourStep=(index:number)=>{
    learn({welcomed:true,tourStep:index,tourActive:true})
    const url=tour[index].url
    if(url&&url!==href(route,id))router.push(url)
  }
  const startTour=()=>{setWelcomeOpen(false);showTourStep(learning.tourStep??0)}
  const finishTour=()=>learn({toured:true,tourStep:undefined,tourActive:false})
  const skipTour=()=>learn({tourStep:undefined,tourActive:false})
  const tourPending=tourStep!==null&&Boolean(tour[tourStep].url&&tour[tourStep].url!==href(route,id))
  const low=data.inventory.filter(item=>stock(data,item)<=item.minimum)
  const registrations=data.vehicles.filter(vehicle=>vehicle.registration&&vehicle.registration<=today())
  const pending=data.orders.filter(order=>order.status==='Pending Approval')
  const searchRecords=[
    ...navigation.flatMap(g=>g.links.map(link=>({id:link.route,name:link.name,label:'Page',url:href(link.route)}))),
    ...([
      ['projects','projects','Project'],['orders','purchase-orders','Purchase order'],['inventory','inventory','Material'],['billing','billing','Billing'],['clients','clients','Client'],['suppliers','suppliers','Supplier'],
    ] as const).flatMap(([key,path,label])=>data[key].map(row=>({id:row.id,name:row.name,label,url:href(path,row.id)}))),
  ].filter(item=>!query.trim()||[item.id,item.name,item.label].some(value=>value.toLowerCase().includes(query.trim().toLowerCase()))).slice(0,12)
  const displayDate = new Intl.DateTimeFormat('en-PH',{year:'numeric',month:'short',day:'numeric',timeZone:'Asia/Manila'}).format(new Date(today()+'T12:00:00Z'))
  const close=()=>setOpen(null)
  const navigate=(event:FormEvent)=>{event.preventDefault();if(searchRecords[0]){router.push(searchRecords[0].url);close()}}

  return <div className={'app-shell'+(dark?' dark':'')+(collapsed?' collapsed':'')+(mobile?' mobile-open':'')}>
    {mobile&&<button className="mobile-backdrop" aria-label="Close navigation" onClick={()=>setMobile(false)}/>}
    <aside className="sidebar" data-tour="navigation" aria-label="Workspace sidebar">
      <Link className="brand" href="/" onClick={()=>setMobile(false)}>
        <span className="brand-mark"><Hexagon size={25} strokeWidth={2.4}/><i /></span><span><b>{branding.name}</b><small>{branding.workspace}</small></span>
      </Link>
      <div className="workspace-select"><span className="workspace-avatar">C</span><span><b>{branding.name} Workspace</b><small>Powered by {branding.partner}</small></span><ChevronDown size={14}/></div>
      <nav aria-label="Main navigation" className="sidebar-nav">{navigation.map(group=><section key={group.name}><h2>{group.name}</h2>{group.links.map(link=><Link data-tour={link.route==='demo'?'demo-link':undefined} title={link.name} aria-label={link.name} key={link.route} className={route===link.route?'active':''} aria-current={route===link.route?'page':undefined} href={href(link.route)} onClick={()=>setMobile(false)}><link.icon size={17} strokeWidth={1.9}/><span>{link.name}</span>{route===link.route&&<i />}</Link>)}</section>)}</nav>
      <div className="sidebar-footer"><span className="online-dot"/><span>Demo environment</span><Button variant="ghost" aria-label={collapsed?'Expand sidebar':'Collapse sidebar'} onClick={()=>setCollapsed(!collapsed)}>{collapsed?<PanelLeftOpen size={16}/>:<PanelLeftClose size={16}/>}</Button></div>
    </aside>
    <div className="workspace-main">
      <header className="topbar"><div className="topbar-left"><Button className="mobile-toggle" variant="ghost" aria-label="Open navigation" onClick={()=>setMobile(!mobile)}><Menu size={22}/></Button><div className="breadcrumbs"><span>Workspace</span><ChevronRight size={13}/><strong>{labels[route]}</strong>{id&&<><ChevronRight size={13}/><span>{id}</span></>}</div></div>
        <div className="header-actions">
          <button data-tour="global-search" className="global-search" onClick={()=>{setQuery('');setOpen('search')}}><Search size={17}/><span>Search anything…</span><kbd><Command size={11}/> K</kbd></button>
          <span className="header-date"><CalendarDays size={15}/>{displayDate}</span>
          <Button variant="ghost" aria-label="Notifications" data-tour="notifications" className="notification-toggle" onClick={()=>setOpen('notification')}><Bell size={19}/>{(pending.length>0||low.length>0||registrations.length>0)&&<i/>}</Button>
          <Button variant="ghost" data-tour="context-help" aria-label="Page help" onClick={()=>setOpen('help')}><CircleHelp size={19}/></Button>
          <Button variant="ghost" aria-label="Switch theme" onClick={toggleDark}>{dark?<Sun size={18}/>:<Moon size={18}/>}</Button>
          <button className="profile" data-tour="profile" aria-label="Demo role and profile" onClick={()=>setOpen('profile')}><span>CR</span><ChevronDown size={13}/></button>
        </div>
      </header>
      <main className="content" data-tour="content">
        {practice&&<div className="practice-banner">Practice mode is active. Changes apply to the practice dataset. <Link href="/demo">Open Demo Center <ArrowRight size={14}/></Link></div>}
        <TutorialBanner route={route}/>
        {route==='dashboard'||route==='sales'?<Dashboard key={route} mode={route}/>:route==='help'?<HelpCenter reopenWelcome={()=>setWelcomeOpen(true)}/>:route==='demo'?<DemoCenter startTour={startTour}/>:route==='settings'?<SettingsPage/>:<RecordsPage key={route+'/'+(id??'')} route={route} id={id}/>}
        {route==='dashboard'&&learning.welcomed&&!learning.toured&&<div className="dashboard-checklist"><Checklist startTour={startTour}/></div>}
      </main>
      <footer className="workspace-footer"><span>{branding.name} Operations Management System</span><span>Powered by {branding.partner}</span></footer>
    </div>
    {hydrated&&(!learning.welcomed||welcomeOpen)&&open===null&&<Modal title={'Welcome to '+branding.name} onClose={()=>{learn({welcomed:true});setWelcomeOpen(false)}}><div className="modal-body welcome"><span className="metric-icon indigo"><Compass size={25}/></span><p>Explore projects, procurement, billing, and inventory using synthetic records. Your changes stay in this browser.</p><p>Powered by FWDP. Explore a guided tour in about two minutes or complete a business tutorial at your own pace.</p></div><div className="modal-footer"><Button variant="outline" onClick={()=>{learn({welcomed:true});setWelcomeOpen(false)}}>Explore on my own</Button><Button asChild variant="outline"><Link href="/demo" onClick={()=>{learn({welcomed:true});setWelcomeOpen(false)}}>Learn by doing</Link></Button><Button onClick={startTour}>Start product tour <ArrowRight size={16}/></Button></div></Modal>}
    {open==='help'&&<ContextHelp route={route} close={close}/>}
    {open==='search'&&<Modal title="Search workspace" onClose={close}><form className="modal-body" onSubmit={navigate}><label className="search-box"><Search size={18}/><input autoFocus aria-label="Global search" placeholder="Search pages, projects, materials…" value={query} onChange={event=>setQuery(event.target.value)}/></label><div className="search-results">{searchRecords.map(item=><Link key={item.url} href={item.url} onClick={close}><div><strong>{item.name}</strong><small>{item.label}{item.label!=='Page'?' · '+item.id:''}</small></div><ArrowRight size={15}/></Link>)}{!searchRecords.length&&<p>No records match your search.</p>}</div></form></Modal>}
    {open==='notification'&&<Modal title="Notifications" onClose={close}><div className="modal-body search-results">{pending.map(o=><Link key={o.id} href={href('purchase-orders',o.id)} onClick={close}><div><strong>{o.id} · {o.name}</strong><small>Pending approval</small></div><ArrowRight size={15}/></Link>)}{low.map(i=><Link key={i.id} href={href('inventory',i.id)} onClick={close}><div><strong>{i.name}</strong><small>{stock(data,i)} available · minimum {i.minimum}</small></div><ArrowRight size={15}/></Link>)}{registrations.map(v=><Link key={v.id} href={href('vehicles',v.id)} onClick={close}><div><strong>{v.name} · {v.plate}</strong><small>Registration renewal due · {v.registration}</small></div><ArrowRight size={15}/></Link>)}{!pending.length&&!low.length&&!registrations.length&&<p>You’re all caught up.</p>}</div></Modal>}
    {open==='profile'&&<Modal title="Demo profile" onClose={close}><div className="modal-body"><label className="field">Demo role<select value={role} onChange={event=>setRole(event.target.value as typeof role)}>{roles.map(r=><option key={r}>{r}</option>)}</select></label><p className="muted">Roles demonstrate workflow permissions in this browser.</p></div><div className="modal-footer"><Button onClick={close}>Done</Button></div></Modal>}
    {tourStep!==null&&<div className="tour-layer">
      {tourRect&&tourRect.width>0&&<div className="tour-spot" style={{left:Math.max(4,tourRect.left-4),top:Math.max(4,tourRect.top-4),width:Math.min(tourRect.width+8,typeof window==='undefined'?tourRect.width:window.innerWidth-8),height:Math.min(tourRect.height+8,110)}}/>}
      <div className="tour-card" role="dialog" aria-modal="true" aria-label="Product tour" onKeyDown={e=>{if(e.key==='Escape')learn({tourActive:false})}}>
        <div className="tour-heading"><span>Product tour · {tourStep+1} of {tour.length}</span><Button variant="ghost" aria-label="Close product tour" onClick={()=>learn({tourActive:false})}><X size={17}/></Button></div>
        <progress aria-label="Tour progress" value={tourStep+1} max={tour.length}/><h2>{tour[tourStep].title}</h2><p>{tour[tourStep].body}</p><div className="page-actions">
        <Button variant="outline" disabled={!tourStep||tourPending} onClick={()=>showTourStep(tourStep-1)}><ArrowLeft size={15}/> Back</Button>
        <Button variant="ghost" onClick={skipTour}>Skip tour</Button><Button autoFocus disabled={tourPending} onClick={()=>tourStep===tour.length-1?finishTour():showTourStep(tourStep+1)}>{tourStep===tour.length-1?'Finish tour':'Next'} <ArrowRight size={15}/></Button></div>
      </div>
    </div>}
  </div>
}
