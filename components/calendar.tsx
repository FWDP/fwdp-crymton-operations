'use client'

import { useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import { today } from '@/lib/domain'
import { href } from '@/lib/navigation'
import { Button } from './ui/button'
import { Badge } from './shared'

interface Entry { id:string; date:string; name:string; status:string }
export function Calendar({entries,route}:{entries:Entry[];route:string}) {
  const [month,setMonth]=useState(today().slice(0,7))
  const first=new Date(month+'-01T12:00:00Z')
  const offset=(first.getUTCDay()+6)%7
  const count=new Date(Date.UTC(first.getUTCFullYear(),first.getUTCMonth()+1,0)).getUTCDate()
  const days=Array.from({length:Math.ceil((count+offset)/7)*7},(_,index)=>{
    const n=index-offset+1
    return n>0&&n<=count?n:null
  })
  const rows=entries.filter(entry=>entry.date.startsWith(month)).sort((a,b)=>a.date.localeCompare(b.date))
  const change=(increment:number)=>{
    const date=new Date(first)
    date.setUTCMonth(date.getUTCMonth()+increment)
    setMonth(date.toISOString().slice(0,7))
  }
  const formatted=new Intl.DateTimeFormat('en-PH',{month:'long',year:'numeric',timeZone:'UTC'}).format(first)
  return <section className="panel schedule">
    <div className="panel-head"><div><h2>{formatted}</h2><p>{rows.length} scheduled {rows.length===1?'record':'records'}</p></div><div className="page-actions"><Button variant="outline" aria-label="Previous month" onClick={()=>change(-1)}><ArrowLeft size={16}/></Button><Button variant="outline" onClick={()=>setMonth(today().slice(0,7))}>This month</Button><Button variant="outline" aria-label="Next month" onClick={()=>change(1)}><ArrowRight size={16}/></Button></div></div>
    <div className="calendar-month">{['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map(day=><div className="calendar-day-label" key={day}>{day}</div>)}{days.map((day,i)=>{
      const dayRows=day?rows.filter(entry=>Number(entry.date.slice(-2))===day):[]
      return <div className="calendar-day" key={i}>{day&&<><time dateTime={month+'-'+String(day).padStart(2,'0')}>{day}</time>{dayRows.map(entry=><Link title={entry.name} key={entry.id} href={href(route,entry.id)}>{entry.name}</Link>)}</>}</div>
    })}</div>
    <div className="calendar-agenda">{rows.map(entry=><Link key={entry.id} className="calendar-entry" href={href(route,entry.id)}><strong>{entry.date}</strong><span>{entry.name}</span><Badge>{entry.status}</Badge></Link>)}{!rows.length&&<p className="empty">No records scheduled this month.</p>}</div>
  </section>
}
