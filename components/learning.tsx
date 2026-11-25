'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowRight, BookOpen, Check, Circle, Compass, GraduationCap, Play, Pause, RotateCcw, Search } from 'lucide-react'
import { articles, glossary, type Article } from '@/lib/help'
import { tutorials, type Tutorial, useWorkspace } from '@/lib/repository'
import { href, labels } from '@/lib/navigation'
import { Button } from './ui/button'
import { Modal, spreadsheet } from './shared'

const tutorialEntries = Object.entries(tutorials) as [Tutorial,typeof tutorials[Tutorial]][]
export function TutorialBanner({route}:{route:string}) {
  const {learning,learn}=useWorkspace()
  if (!learning.tutorial) return null
  const tutorial=tutorials[learning.tutorial as Tutorial]
  const step=tutorial.steps[learning.step]
  if (!step) return <div role="status" className="tutorial-banner"><Check size={17}/> {tutorial.name} completed.<Button variant="ghost" onClick={()=>learn({tutorial:''})}>Dismiss</Button></div>
  return <div className="tutorial-banner"><GraduationCap size={19}/><div><strong>{tutorial.name} · Step {learning.step+1} of {tutorial.steps.length}</strong><p>{learning.active?step[2]:'Tutorial paused. Resume when you are ready.'}</p></div>
    {learning.active&&route!==step[0]&&<Button asChild variant="outline"><Link href={href(step[0])}>Open {labels[step[0]]} <ArrowRight size={15}/></Link></Button>}
    <Button variant="ghost" onClick={()=>learn({active:!learning.active})}>{learning.active?<Pause size={15}/>:<Play size={15}/>} {learning.active?'Pause':'Resume'}</Button>
  </div>
}

export function Checklist({ startTour }: { startTour:()=>void }) {
  const { learning, data }=useWorkspace()
  const items=[
    {name:'Take the product tour',done:learning.toured, action:startTour},
    {name:'Open the Help Center',done:learning.visited,route:'/help'},
    {name:'Create a demo project',done:learning.completed.includes('project')||data.activity.some(a=>a.verb==='project-created'&&!a.id.startsWith('ACT-PRJ')),route:'/projects'},
    {name:'Approve a purchase order',done:data.activity.some(a=>a.verb==='order-approved'),route:'/purchase-orders'},
    {name:'Issue materials to a project',done:data.activity.some(a=>a.verb==='stock-issued'),route:'/issuances'},
    {name:'Record a client payment',done:data.activity.some(a=>a.verb==='payment-recorded'),route:'/billing'},
  ]
  const count=items.filter(i=>i.done).length
  return <section className="panel checklist"><div className="panel-head"><div><h2>Getting started</h2><p>{count} of {items.length} complete</p></div><Compass size={20}/></div><progress value={count} max={items.length}/><div>{items.map(i=>{
    const content=<>{i.done?<Check size={16}/>:<Circle size={16}/>}<span>{i.name}</span><ArrowRight size={14}/></>
    return i.action?<button key={i.name} className="checklist-row" onClick={i.action}>{content}</button>:<Link key={i.name} href={i.route!} className="checklist-row">{content}</Link>
  })}</div></section>
}

function ArticleContent({article}:{article:Article}) {
  const {learning,learn}=useWorkspace()
  const [helpful,setHelpful]=useState<boolean|null>(null)
  const [comment,setComment]=useState('')
  const [sent,setSent]=useState(false)
  return <><p>{article.summary}</p><ol className="article-steps">{article.steps.map(step=><li key={step}>{step}</li>)}</ol><h3>Verify the result</h3><p>{article.checks}</p>
    {article.tutorial&&<Button asChild variant="outline"><Link href="/demo"><GraduationCap size={17}/> Open guided tutorials</Link></Button>}
    <div className="feedback"><strong>Was this article helpful?</strong>{sent?<p role="status">Feedback saved in this browser.</p>:<><div className="page-actions"><Button variant={helpful===true?'default':'outline'} onClick={()=>setHelpful(true)}>Yes</Button><Button variant={helpful===false?'default':'outline'} onClick={()=>setHelpful(false)}>No</Button></div>
    {helpful!==null&&<><label className="field">Comment (optional)<textarea value={comment} onChange={e=>setComment(e.target.value)} maxLength={1000}/></label><Button onClick={()=>{learn({feedback:[...learning.feedback,{article:article.id,helpful,comment:comment.trim(),date:new Date().toISOString()}]});setSent(true)}}>Save feedback locally</Button></>}</>}</div></>
}
export function ContextHelp({route, close}:{route:string;close:()=>void}) {
  const matches=articles.filter(article=>article.routes.includes(route))
  return <Modal title={'Help with '+labels[route]} onClose={close}><div className="modal-body help-content">{matches.map((article,i)=><details key={article.id} open={i===0||undefined}><summary>{article.title}</summary><ArticleContent article={article}/></details>)}{!matches.length&&<p>Find task instructions, field definitions, and guided tutorials in Help Center.</p>}<div className="section-actions"><Button asChild variant="outline"><Link onClick={close} href="/help"><BookOpen size={16}/> Open Help Center</Link></Button></div></div></Modal>
}
export function HelpCenter({reopenWelcome}:{reopenWelcome:()=>void}) {
  const [query,setQuery]=useState('')
  const [category,setCategory]=useState('')
  const categories=[...new Set(articles.map(a=>a.category))]
  const matches=(value:string)=>value.toLowerCase().includes(query.trim().toLowerCase())
  const results=articles.filter(a=>(!category||a.category===category)&&matches([a.title,a.category,a.summary,...a.steps,a.checks].join(' ')))
  const feedback=useWorkspace(s=>s.learning.feedback)
  return <><div className="page-intro"><div><h1>Help Center</h1><p>Find guidance for everyday operations and finance tasks.</p></div><div className="page-actions"><Button variant="outline" onClick={reopenWelcome}>Reopen welcome</Button><Button asChild variant="outline"><Link href="/demo"><GraduationCap size={17}/> Guided tutorials</Link></Button></div></div>
    <div className="filter-strip"><label className="search-box"><Search size={17}/><input aria-label="Search help" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search help articles…"/></label><select aria-label="Help category" value={category} onChange={e=>setCategory(e.target.value)}><option value="">All categories</option>{categories.map(c=><option key={c}>{c}</option>)}</select></div>
    <div className="help-grid">{results.map(a=><details key={a.id} className="panel article help-content"><summary><small>{a.category}</small>{a.title}</summary><ArticleContent article={a}/></details>)}</div>
    {!results.length&&<div className="panel empty">No matching articles. Try a broader search.</div>}
    {!category&&<><h2 className="section-title">Glossary</h2><dl className="panel details">{glossary.filter(g=>matches(g.join(' '))).map(([word,definition])=><div key={word}><dt>{word}</dt><dd>{definition}</dd></div>)}</dl>
    <h2 className="section-title">Frequently asked questions</h2><div className="panel article help-content">
      {[['Does data survive a refresh?','Records and learning progress are stored in the current browser.'],['Does a purchase order immediately add stock?','Only receipt transactions increase stock.'],['Can I test without changing the main demo?','Enter practice mode in Demo Center.'],['Can the system file taxes?','The demo records withholding amounts for internal monitoring. Filing is outside the demo.']].filter(f=>matches(f.join(' '))).map(([q,a])=><details key={q}><summary>{q}</summary><p>{a}</p></details>)}</div></>}
    <div className="section-actions"><Button variant="outline" disabled={!feedback.length} onClick={()=>void spreadsheet('help-feedback',feedback)}>Export local feedback ({feedback.length})</Button></div></>
}
export function DemoCenter({startTour}:{startTour:()=>void}) {
  const {practice,togglePractice,learning,startTutorial,learn,role}=useWorkspace()
  const router=useRouter()
  const [path,setPath]=useState('')
  const choices=path==='Operations Staff'?['project','purchasing','receiving','issuance']:path==='Finance Staff'?['billing']:path==='Management'?['purchasing','lifecycle']:Object.keys(tutorials)
  return <><div className="page-intro"><div><h1>Demo Center</h1><p>Learn with the same records and actions you use in the workspace.</p></div><div className="page-actions"><Button variant="outline" onClick={startTour}><Compass size={16}/> {learning.tourStep!==undefined?'Resume product tour':'Start product tour'}</Button><Button asChild variant="outline"><Link href="/settings">Demo settings</Link></Button><Button onClick={togglePractice}>{practice?'Exit practice mode':'Enter practice mode'}</Button></div></div>
    <div className="learning-grid"><Checklist startTour={startTour}/><section><div className="learning-head"><div><h2>Guided tutorials</h2><p>Current role · {role}</p></div><select aria-label="Learning path" value={path} onChange={e=>setPath(e.target.value)}><option value="">All learning paths</option>{['Administrator','Management','Operations Staff','Finance Staff'].map(r=><option key={r}>{r}</option>)}</select></div>
      <div className="help-grid">{tutorialEntries.filter(([id])=>choices.includes(id)).map(([id,tutorial])=><div className="panel tutorial-card" key={id}><div className="metric-icon indigo"><GraduationCap size={18}/></div><h3>{tutorial.name}</h3><p>{tutorial.steps.length} {tutorial.steps.length===1?'step':'steps'}{learning.completed.includes(id)?' · Completed':''}</p><Button variant="outline" onClick={()=>{
        const resume=learning.tutorial===id&&learning.step<tutorial.steps.length
        if(resume)learn({active:true});else startTutorial(id)
        router.push(href(tutorial.steps[resume?learning.step:0][0]))
      }}><Play size={14}/> {learning.tutorial===id&&learning.step<tutorial.steps.length?'Resume':'Start tutorial'}</Button></div>)}</div>
    </section></div></>
}
export function SettingsPage() {
  const {reset,resetLearning,dark,toggleDark,practice,togglePractice}=useWorkspace()
  const [confirm,setConfirm]=useState<'data'|'learning'|null>(null)
  return <><div className="page-intro"><div><h1>Settings</h1><p>Manage the current browser’s demo workspace.</p></div><Button asChild variant="outline"><Link href="/demo">Open Demo Center</Link></Button></div>
    <div className="panel settings"><div><div><h2>Appearance</h2><p>{dark?'Dark':'Light'} mode</p></div><Button variant="outline" onClick={toggleDark}>Switch theme</Button></div>
    <div><div><h2>Practice mode</h2><p>{practice?'Using a separate practice dataset.':'Using the main demo dataset.'}</p></div><Button variant="outline" onClick={togglePractice}>{practice?'Exit practice mode':'Enter practice mode'}</Button></div>
    <div><div><h2>Reset learning progress</h2><p>Clear the tour, guided tutorials, checklist preferences, and article feedback.</p></div><Button variant="outline" onClick={()=>setConfirm('learning')}>Reset learning progress</Button></div><div><div><h2>Reset demo data</h2><p>Restore the original synthetic records and clear learning progress and feedback.</p></div><Button variant="outline" onClick={()=>setConfirm('data')}><RotateCcw size={15}/> Reset demo data</Button></div></div>
    {confirm&&<Modal title={confirm==='data'?'Reset demo data?':'Reset learning progress?'} onClose={()=>setConfirm(null)}><p className="modal-body">{confirm==='data'?'Changes made to the demo and practice datasets in this browser will be removed.':'Business records will be kept. Learning progress and feedback will be cleared.'}</p><div className="modal-footer"><Button variant="outline" onClick={()=>setConfirm(null)}>Cancel</Button><Button onClick={()=>{if(confirm==='data')reset();else resetLearning();setConfirm(null)}}>{confirm==='data'?'Restore original data':'Clear learning progress'}</Button></div></Modal>}
  </>
}
