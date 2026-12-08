'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Editor, type Field, type Values, options, records } from '../forms'
import { type Key, type PhaseData, type Order, type Bill, isArchived } from '@/lib/phase1/model'
import { newId, usePhase } from '@/lib/phase1/store'
import { projectStatuses, roles, today, type Project, round } from '@/lib/domain'
import { Button } from '../ui/button'

export const registryNames:Record<Key,string> = {
  projects:'Project', clients:'Customer', suppliers:'Supplier', subcontractors:'Subcontractor', users:'Demo User',
  'customer-orders':'Customer PO','purchase-requests':'Purchase Request','purchase-orders':'Supplier PO',
  assignments:'Subcontractor Assignment','personnel-allocations':'Personnel Allocation',
  'subcontractor-billing':'Subcontractor Billing',billing:'Customer Billing',
}
export const field=(key:string,label:string,optional=false):Field=>({key,label,optional})
export const calendar=(key:string,label:string,optional=false):Field=>({...field(key,label,optional),type:'date'})
export const numeric=(key:string,label:string,min=0,max?:number):Field=>({key,label,type:'number',min,max})
const pick=(key:string,label:string,choices:Field['options'],optional=false):Field=>({...field(key,label,optional),options:choices})
const note:Field={key:'notes',label:'Notes',type:'textarea',optional:true}

export function PhaseEditor({module,row,from,project,assignment,customerOrder,close,done}:{module:Key;row?:PhaseData[Key][number];from?:Order;project?:string;assignment?:string;customerOrder?:string;close:()=>void;done?:()=>void}) {
  const {data,archives,save,convert}=usePhase()
  const router=useRouter()
  const order=module==='purchase-requests'||module==='purchase-orders'
  const [lineCount,setLineCount]=useState((from??(order?row as Order:undefined))?.lines.length??1)
  const [lineDefaults]=useState(()=>(from??(order?row as Order:undefined))?.lines??[])
  const choices=(key:Key,current?:string)=>records(data[key].filter(r=>r.id===current||!isArchived(archives,key,r.id)))
  const current='project' in (row??{})?(row as {project?:string}).project:project
  const projectField=pick('project','Project',choices('projects',current))
  const linkedOrder=data['customer-orders'].find(o=>o.id===customerOrder)
  const client=pick('client','Customer',choices('clients',row&&'client' in row?row.client:linkedOrder?.client))
  const status=(values:readonly string[])=>pick('status','Status',options(values))
  const date=calendar('date','Record date')
  const due=calendar('due','Required by')
  const amount=numeric('amount','Amount (PHP)',.01)
  const defaults:Values={date:today(),due:today(),start:today(),status:'Draft',progress:'0',type:'Progress Billing',project:project??'',assignment:assignment??'',customerOrder:customerOrder??'',client:linkedOrder?.client??''}
  let fields:Field[]=[field('name','Name')]
  if(module==='projects') fields=[field('name','Project name'),client,field('scope','Scope of work'),field('location','Site or location'),field('manager','Project manager'),numeric('contract','Contract value (PHP)',.01),calendar('start','Start date'),calendar('due','Target completion'),calendar('completed','Actual completion',true),numeric('progress','Physical progress',0,100),status(projectStatuses),note]
  else if(module==='customer-orders') fields=[field('reference','Customer PO reference'),client,pick('project','Project',choices('projects',current),true),field('name','Scope or description'),calendar('date','PO date'),calendar('due','Expected completion',true),amount,status(['Received','Confirmed','In Progress','Completed','Cancelled']),note]
  else if(order) fields=[
    field('name',module==='purchase-requests'?'Purpose':'Order description'),
    ...(!from?[projectField]:[]),...(module==='purchase-requests'?[field('requester','Requested by')]:[]),date,due,
    pick('supplier',module==='purchase-requests'?'Preferred supplier':'Supplier',choices('suppliers',(row as Order|undefined)?.supplier),module==='purchase-requests'),note,
    ...Array.from({length:lineCount},(_,i)=>[field('description'+i,'Line '+(i+1)+' description'),field('unit'+i,'Unit '+(i+1)),numeric('quantity'+i,'Quantity '+(i+1),.01),numeric('price'+i,'Unit cost '+(i+1))]).flat(),
  ]
  else if(module==='assignments') fields=[field('name','Scope of work'),projectField,pick('subcontractor','Subcontractor',choices('subcontractors',row&&'subcontractor' in row?row.subcontractor:undefined)),calendar('start','Assignment start'),calendar('due','Assignment end'),numeric('amount','Assignment budget (PHP)',.01),status(['Scheduled','In Progress','Completed','Cancelled'])]
  else if(module==='personnel-allocations') fields=[field('name','Personnel name'),field('role','Work description'),pick('assignment','Assignment',choices('assignments',row&&'assignment' in row?row.assignment:assignment)),calendar('start','Assignment start'),calendar('due','Assignment end'),numeric('amount','Individual budget (PHP)',.01),status(['Active','Completed','Cancelled'])]
  else if(module==='billing'||module==='subcontractor-billing') fields=[
    field('reference','Billing reference'),field('name','Billing description'),...(module==='billing'?[projectField,pick('customerOrder','Customer PO',records(data['customer-orders'].map(o=>({...o,name:o.reference+' · '+o.name}))),true)]:[pick('assignment','Assignment',choices('assignments',row&&'assignment' in row?row.assignment:assignment))]),
    pick('type','Billing type',options(['Down Payment','Progress Billing','Final Billing'])),calendar('date','Billing date'),calendar('due','Payment due'),amount,note,
  ]
  else fields=[field('name',module==='clients'?'Company name':'Name'),module==='users'?pick('category','Demo role',options(roles)):field('category','Category or specialization',module==='clients'),field('contact','Contact person',true),field('phone','Phone',true),field('email','Email',true),field('location',module==='clients'?'Business address':'Location',true),status(['Active','Inactive']),note]
  if(!fields.find(f=>f.key==='status')?.options?.some(o=>o.value===defaults.status)) defaults.status=fields.find(f=>f.key==='status')?.options?.[0]?.value??'Draft'
  if(assignment) {
    const a=data.assignments.find(a=>a.id===assignment)
    if(a){defaults.start=a.start;defaults.due=a.due}
  }
  if(from) Object.assign(defaults,{name:from.name,supplier:from.supplier,due:from.due,notes:from.notes})
  if(row) Object.assign(defaults,Object.fromEntries(Object.entries(row).filter(([,v])=>typeof v==='string'||typeof v==='number').map(([k,v])=>[k,String(v)])))
  for(let i=0;i<lineCount;i++){
    const l=lineDefaults[i]
    Object.assign(defaults,{['description'+i]:l?.description??'',['unit'+i]:l?.unit??'Piece',['quantity'+i]:String(l?.quantity??1),['price'+i]:String(l?.price??0)})
  }
  const submit=(v:Values)=>{
    const id=row?.id??newId(module)
    const base={...v,id,name:v.name}
    const cash=round(Number(v.amount))
    if(v.email&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email))throw Error('Enter a valid email address.')
    if(module==='projects') {
      const value={...row,...base,contract:round(Number(v.contract)),progress:Number(v.progress),reference:'',priority:'Normal'} as Project
      if(linkedOrder&&linkedOrder.client!==value.client)throw Error('Use the customer on the linked purchase order.')
      save(module,value)
      if(linkedOrder) save('customer-orders',{...linkedOrder,project:id})
    } else if(order) {
      const value:Order={id,name:v.name,project:from?.project??v.project,supplier:v.supplier,date:v.date,due:v.due,notes:v.notes,
        requester:v.requester??'',request:(row as Order|undefined)?.request??'',order:'',status:'Draft',
        lines:Array.from({length:lineCount},(_,i)=>({description:v['description'+i],unit:v['unit'+i],quantity:Number(v['quantity'+i]),price:round(Number(v['price'+i]))}))}
      if(from)convert(from.id,value);else save(module,value)
    } else if(module==='billing'||module==='subcontractor-billing') {
      const selected=data.assignments.find(a=>a.id===v.assignment)
      save(module,{...base,reference:v.reference,project:module==='billing'?v.project:selected?.project??'',customerOrder:v.customerOrder??'',assignment:v.assignment??'',
        date:v.date,due:v.due,type:v.type,amount:cash,status:'Draft',notes:v.notes,payments:(row as Bill|undefined)?.payments??[]})
    } else save(module,{...base,...(['customer-orders','assignments','personnel-allocations'].includes(module)?{amount:cash}:{})} as PhaseData[typeof module][number])
    done?.()
    if(!row)router.push('/'+(module+'/'+id))
  }
  return <Editor title={from?'Convert to Supplier PO':(row?'Edit ':'New ')+registryNames[module]} fields={fields} defaults={defaults} close={close}
    submit={submit} extra={order?<div className="section-actions phase-lines">
      <Button type="button" variant="outline" onClick={()=>setLineCount(n=>n+1)}>Add line</Button>
      <Button type="button" variant="outline" disabled={lineCount<=1} onClick={()=>setLineCount(n=>n-1)}>Remove last line</Button>
    </div>:undefined}/>
}
