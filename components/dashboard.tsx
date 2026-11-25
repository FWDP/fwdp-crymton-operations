'use client'

import Link from 'next/link'
import { ArrowDownRight, ArrowRight, ArrowUpRight, Banknote, BriefcaseBusiness, CalendarDays, ChartNoAxesCombined, CircleDollarSign, Clock3, FolderKanban, Package, ShoppingCart, Truck, Wrench } from 'lucide-react'
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { useMemo, useState } from 'react'
import { type Project, financial, money, receivable, stock, total, today } from '@/lib/domain'
import { useWorkspace } from '@/lib/repository'
import { Badge, RecordLink, Table } from './shared'

const palette = ['#3d63e6','#27aa80','#f5aa47','#9b7ae5','#9aa6ba','#de6e77','#69a5df']
const monthName = (month: string) => new Intl.DateTimeFormat('en', { month:'short', timeZone:'UTC' }).format(new Date(month+'-01T00:00:00Z'))
const shortMoney = (value:number) => value >= 1000000 ? '₱'+(value/1000000).toFixed(2)+'M' : value >= 1000 ? '₱'+(value/1000).toFixed(0)+'K' : money(value)
const axisMoney = (value:number) => value === 0 ? '₱0' : '₱'+Math.round(value/1000)+'k'

export function Dashboard({ mode = 'dashboard' }: { mode?: 'dashboard' | 'sales' }) {
  const data = useWorkspace(s=>s.data)
  const [project,setProject] = useState('')
  const [range,setRange] = useState('all')
  const [graph,setGraph] = useState('Revenue & expenses')
  const projects = useMemo(()=>data.projects.filter(p=>!project||p.id===project),[data.projects,project])
  const summaries = projects.map(p=>financial(data,p))
  const active = projects.filter(p=>p.status==='Ongoing')
  const po = data.orders.filter(o=>o.status==='Pending Approval'&&(!project||o.project===project))
  const low = data.inventory.filter(i=>stock(data,i)<=i.minimum)
  const due = projects.filter(p=>!['Completed','Cancelled'].includes(p.status)).sort((a,b)=>a.due.localeCompare(b.due)).slice(0,3)
  const openBills = data.billing.filter(b=>receivable(b)>0&&(!project||b.project===project))
  const status = Object.entries(projects.reduce<Record<string,number>>((map,p)=>({...map,[p.status]:(map[p.status]??0)+1}),{})).map(([name,value])=>({name,value}))
  const dates = [...data.billing.map(b=>b.date),...data.expenses.map(e=>e.date),...data.movements.map(m=>m.date)].filter(Boolean).sort()
  const last = dates.at(-1)?.slice(0,7) ?? today().slice(0,7)
  const months = Array.from({length:range==='quarter'?3:6},(_,i)=>{
    const date = new Date(last+'-01T00:00:00Z')
    date.setUTCMonth(date.getUTCMonth()-((range==='quarter'?2:5)-i))
    return date.toISOString().slice(0,7)
  })
  const trend = months.map(month=>{
    const bills=data.billing.filter(b=>b.status==='Issued'&&b.date.startsWith(month)&&(!project||b.project===project))
    const expenses=data.expenses.filter(e=>e.date.startsWith(month)&&(!project||e.project===project))
    const movements=data.movements.filter(m=>m.date.startsWith(month)&&(!project||m.project===project))
    return { month:monthName(month), Revenue:total(bills,b=>b.amount), Expenses:total(expenses,e=>e.amount)+total(movements.filter(m=>['Issue','Return'].includes(m.type)),m=>-m.quantity*m.cost), Collections:total(bills,b=>b.paid), Orders:data.orders.filter(o=>o.date.startsWith(month)&&(!project||o.project===project)).length, Receipts:total(movements.filter(m=>m.type==='Receipt'),m=>m.quantity), Issuances:total(movements.filter(m=>m.type==='Issue'),m=>-m.quantity) }
  })
  const series: Record<string,string[]> = {'Revenue & expenses':['Revenue','Expenses'],'Billings & collections':['Revenue','Collections'],'Purchase orders':['Orders'],'Inventory movement':['Receipts','Issuances'],'Project profitability':['Profit'],'Expense breakdown':['Cost'],'Equipment utilization':['Assets']}
  const values: Record<string, string | number>[] = graph==='Project profitability' ? projects.map(p=>({month:p.id,Profit:financial(data,p).profit})) : graph==='Expense breakdown' ? [...new Set(data.expenses.map(e=>e.category))].map(category=>({month:category,Cost:total(data.expenses.filter(e=>e.category===category&&(!project||e.project===project)),e=>e.amount)})) : graph==='Equipment utilization' ? ['Available','In Use','In Maintenance'].map(status=>({month:status,Assets:data.equipment.filter(e=>e.status===status&&(!project||e.project===project)).length})) : trend
  const numeric = ['Purchase orders','Inventory movement','Equipment utilization'].includes(graph)
  const metrics = [
    {label:'Total contract value',value:shortMoney(total(summaries,s=>s.contract)),note:projects.length+' total projects',icon:BriefcaseBusiness,tone:'indigo',link:'/projects'},
    {label:'Total collections',value:shortMoney(total(summaries,s=>s.collections)),note:'Across issued invoices',icon:CircleDollarSign,tone:'emerald',link:'/sales'},
    {label:'Outstanding receivables',value:shortMoney(total(summaries,s=>s.outstanding)),note:openBills.length+' open invoices',icon:WalletIcon,tone:'orange',link:'/receivables'},
    {label:'Active projects',value:String(active.length),note:projects.filter(p=>p.status==='Completed').length+' projects completed',icon:FolderKanban,tone:'violet',link:'/projects'},
  ]
  return <>
    <div className="page-intro"><div><div className="eyebrow"><span/> {mode==='dashboard'?'OPERATIONS OVERVIEW':'SALES & FINANCE'}</div><h1>{mode==='dashboard'?'Operations Dashboard':'Sales Monitoring'}</h1><p>{mode==='dashboard'?'Monitor project delivery, cash flow, and day-to-day operations.':'Track contract value, billing, collections, and project profitability.'}</p></div><div className="dashboard-filters"><label className="filter-control"><CalendarDays size={15}/><select aria-label="Chart date range" value={range} onChange={e=>setRange(e.target.value)}><option value="all">Last 6 months</option><option value="quarter">Last 3 months</option></select></label><select aria-label="Filter by project" value={project} onChange={e=>setProject(e.target.value)}><option value="">All projects</option>{data.projects.map(p=><option key={p.id} value={p.id}>{p.id} · {p.name}</option>)}</select></div></div>
    <section className="metric-grid" aria-label="Key performance indicators" data-tour="metrics">{metrics.map(m=><Link href={m.link} className="panel metric" key={m.label}><div className="metric-top"><span className={'metric-icon '+m.tone}><m.icon size={18}/></span><ArrowUpRight size={16} className="metric-arrow"/></div><span className="metric-label">{m.label}</span><strong>{m.value}</strong><small>{m.note}</small></Link>)}</section>
    <div className="chart-grid">
      <section className="panel chart-panel"><div className="panel-head"><div><h2>{graph}</h2><p>{graph==='Revenue & expenses'?'Billed revenue and recorded project costs':'Based on workspace records'}</p></div><select aria-label="Financial chart" value={graph} onChange={e=>setGraph(e.target.value)}>{Object.keys(series).map(name=><option key={name}>{name}</option>)}</select></div>
        <div className="chart-legend">{series[graph].map((key,i)=><span key={key}><i style={{background:palette[i]}}/>{key}</span>)}</div>
        <div className="chart-area"><ResponsiveContainer width="100%" height="100%" minWidth={0}>
          {graph==='Revenue & expenses'||graph==='Billings & collections' ? <AreaChart data={values} margin={{left:1,right:14,top:10,bottom:3}}>
            <defs>{series[graph].map((key,i)=><linearGradient key={key} id={'fill'+i} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={palette[i]} stopOpacity={.2}/><stop offset="100%" stopColor={palette[i]} stopOpacity={.015}/></linearGradient>)}</defs>
            <CartesianGrid vertical={false} stroke="var(--line)" strokeDasharray="4 4"/><XAxis dataKey="month" axisLine={false} tickLine={false} tickMargin={12} tick={{fill:'var(--muted)',fontSize:11}}/><YAxis width={57} tickFormatter={axisMoney} axisLine={false} tickLine={false} tick={{fill:'var(--muted)',fontSize:11}}/><Tooltip formatter={value=>money(Number(value))}/>
            {series[graph].map((key,i)=><Area key={key} type="monotone" dataKey={key} stroke={palette[i]} strokeWidth={2.5} fill={`url(#fill${i})`} isAnimationActive={false}/>)}</AreaChart> :
          <BarChart data={values}><CartesianGrid vertical={false} stroke="var(--line)" strokeDasharray="4 4"/><XAxis dataKey="month" tickLine={false} tick={{fill:'var(--muted)',fontSize:10}}/><YAxis width={57} tickFormatter={numeric?String:axisMoney} tick={{fill:'var(--muted)',fontSize:11}}/><Tooltip formatter={value=>numeric?Number(value):money(Number(value))}/>{series[graph].map((key,i)=><Bar key={key} dataKey={key} fill={palette[i]} radius={[4,4,0,0]} maxBarSize={52}/>)}</BarChart>}
        </ResponsiveContainer></div>
      </section>
      <section className="panel status-panel"><div className="panel-head"><div><h2>Project status</h2><p>Distribution across all stages</p></div><Link className="icon-link" href="/projects" aria-label="View projects"><ArrowUpRight size={17}/></Link></div>
        <div className="donut"><ResponsiveContainer width="100%" height="100%" minWidth={0}><PieChart><Pie data={status} dataKey="value" nameKey="name" innerRadius={61} outerRadius={81} paddingAngle={4} stroke="none" cornerRadius={4} isAnimationActive={false}>{status.map((s,i)=><Cell key={s.name} fill={palette[i%palette.length]}/>)}</Pie><Tooltip/></PieChart></ResponsiveContainer><div className="donut-center"><strong>{projects.length}</strong><span>Total projects</span></div></div>
        <div className="status-legend">{status.map((s,i)=><div key={s.name}><span><i style={{background:palette[i%palette.length]}}/>{s.name}</span><b>{s.value}</b></div>)}</div>
      </section>
    </div>
    <div className="activity-grid"><section className="panel"><div className="panel-head"><div><h2>Recent projects</h2><p>Project activity and delivery progress</p></div><Link href="/projects" className="text-link">View all <ArrowRight size={14}/></Link></div>
      <Table<Project> compact rows={[...projects].sort((a,b)=>b.start.localeCompare(a.start))} columns={[{key:'name',name:'Project',value:p=>p.name,render:p=><div><RecordLink route="projects" id={p.id}>{p.name}</RecordLink><small className="cell-sub">{p.id} · {p.location}</small></div>},{key:'status',name:'Status',value:p=>p.status,render:p=><Badge>{p.status}</Badge>},{key:'progress',name:'Progress',value:p=>p.progress,render:p=><div className="progress-inline"><progress value={p.progress} max={100}/><small>{p.progress}%</small></div>} ]}/>
    </section><section className="panel attention"><div className="panel-head"><div><h2>Needs attention</h2><p>Operational items to review</p></div></div>
      {[
        {label:'Pending PO approvals',note:po.length+' orders awaiting review',icon:ShoppingCart,tone:'orange',link:'/purchase-orders'},
        {label:'Low-stock materials',note:low.length+' items at or below minimum',icon:Package,tone:'violet',link:'/inventory'},
        {label:'Upcoming project deadlines',note:due[0]?due[0].id+' · '+due[0].due:'No open deadlines',icon:Clock3,tone:'indigo',link:'/calendar'},
        {label:'Outstanding client payments',note:openBills.length+' open invoices',icon:Banknote,tone:'emerald',link:'/receivables'},
      ].map(item=><Link className="attention-row" href={item.link} key={item.label}><span className={'metric-icon '+item.tone}><item.icon size={17}/></span><span><b>{item.label}</b><small>{item.note}</small></span><ArrowRight size={15}/></Link>)}
    </section></div>
    <div className="metric-grid secondary-metrics">{[
      {name:'Estimated profit',value:shortMoney(total(summaries,s=>s.profit)),icon:ChartNoAxesCombined,link:'/reports'},
      {name:'Pending retention',value:shortMoney(total(summaries,s=>s.retention)),icon:ArrowDownRight,link:'/receivables'},
      {name:'Available equipment',value:data.equipment.filter(a=>a.status==='Available').length,icon:Wrench,link:'/equipment'},
      {name:'Vehicles due for service',value:data.vehicles.filter(v=>v.due&&v.due<=today()).length,icon:Truck,link:'/maintenance'},
    ].map(m=><Link key={m.name} href={m.link} className="panel secondary-metric"><m.icon size={18}/><span>{m.name}</span><strong>{m.value}</strong></Link>)}</div>
    <div className="activity-grid"><section className="panel"><div className="panel-head"><h2>Recent activity</h2><Link className="text-link" href="/activity">Activity log <ArrowRight size={14}/></Link></div>{data.activity.slice(0,4).map(a=><div className="dashboard-event" key={a.id}><span>{a.verb.replaceAll('-',' ')}</span><RecordLink route={a.route} id={a.linkRecord??a.record}>{a.name}</RecordLink><small>{a.date}</small></div>)}</section>
    <section className="panel"><div className="panel-head"><h2>Scheduled maintenance</h2><Link className="text-link" href="/maintenance">View schedule <ArrowRight size={14}/></Link></div>{data.maintenance.filter(a=>a.status!=='Completed').slice(0,4).map(a=><div className="dashboard-event" key={a.id}><RecordLink route="maintenance" id={a.id}>{a.name}</RecordLink><small>{a.due}</small></div>)}</section></div>
  </>
}
const WalletIcon = Banknote
