'use client'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { HelpCircle, Plus, Trash2 } from 'lucide-react'
import { Modal } from './shared'
import { Button } from './ui/button'
import { type OrderLine, type Item } from '@/lib/domain'

export type Values = Record<string,string>
export type Field = {
  key: string; label: string; type?: 'text'|'number'|'date'|'textarea'|'url';
  options?: { value:string; label:string }[]; optional?:boolean; min?:number; max?:number; step?:number; help?:string
}
export const options = (values: readonly string[]) => values.map(value=>({value,label:value}))
export const records = (values: {id:string;name:string}[]) => values.map(row=>({value:row.id,label:row.name}))

export function Editor({ title, fields, defaults, close, submit, items, orderLines, extra, submitLabel='Save record' }: {
  title:string; fields:Field[]; defaults?:Values; close:()=>void; submit:(values:Values,lines:OrderLine[])=>void; items?:Item[]; orderLines?:OrderLine[]; extra?:React.ReactNode; submitLabel?:string
}) {
  const { register, handleSubmit, setError, formState:{errors,isDirty} } = useForm<Values>({defaultValues:defaults})
  const [lines,setLines] = useState<OrderLine[]>(orderLines ?? [{item:'',quantity:1,cost:0,received:0}])
  const [dirtyLines,setDirtyLines] = useState(false)
  function dismiss() {
    if ((!isDirty&&!dirtyLines) || window.confirm('Discard unsaved changes?')) close()
  }
  function updateLine(index:number, patch:Partial<OrderLine>) {
    setDirtyLines(true)
    setLines(old=>old.map((line,i)=>i===index?{...line,...patch}:line))
  }
  const save = handleSubmit(values=>{
    try {
      const schema = z.object(Object.fromEntries(fields.map(field=>{
        let rule = z.string().trim()
        if (!field.optional) rule=rule.min(1,field.label+' is required.')
        if (field.options) return [field.key,rule.refine(value=>!value&&field.optional || field.options?.some(choice=>choice.value===value),'Select a valid '+field.label.toLowerCase()+'.')]
        if (field.type==='url') return [field.key,rule.refine(value=>!value&&field.optional||/^https?:\/\/[^\s]+$/i.test(value),'Enter an HTTP or HTTPS link.')]
        if (field.type==='number') return [field.key,rule.refine(value=>{
          if (!value&&field.optional) return true
          const number=Number(value)
          return Number.isFinite(number)&&number>=(field.min??0)&&number<=(field.max??Infinity)&&(field.step!==1||Number.isSafeInteger(number))
        },'Enter a valid '+field.label.toLowerCase()+'.')]
        return [field.key,rule]
      })))
      const result=schema.safeParse(Object.fromEntries(fields.map(field=>[field.key,values[field.key]??''])))
      if (!result.success) {
        result.error.issues.forEach(issue=>setError(String(issue.path[0]),{message:issue.message}))
        return
      }
      if (items && lines.some(line=>(!line.item&&!line.description?.trim()||!!line.item&&!items.some(i=>i.id===line.item))||!Number.isSafeInteger(line.quantity)||line.quantity<=0||!Number.isFinite(line.cost)||line.cost<0)) throw Error('Select materials and enter valid quantities and unit costs.')
      if (items && new Set(lines.filter(line=>line.item).map(line=>line.item)).size!==lines.filter(line=>line.item).length) throw Error('Combine repeated materials on a single line.')
      submit(result.data,items?lines:[])
      close()
    } catch(error) {
      setError('root',{message:error instanceof Error?error.message:'Could not save the record.'})
    }
  })
  return <Modal title={title} onClose={dismiss}><form noValidate onSubmit={save}>
    <div className="form-grid">{fields.map(field=><div className={'field '+(field.type==='textarea'?'wide':'')} key={field.key}>
      <label htmlFor={'field-'+field.key}>{field.label}{field.optional?'':' *'}{field.help&&<abbr title={field.help} aria-label={field.help}><HelpCircle size={13}/></abbr>}</label>
      {field.options?<select id={'field-'+field.key} {...register(field.key)}><option value="">Select {field.label.toLowerCase()}</option>{field.options.map(o=><option key={o.value} value={o.value}>{o.label}</option>)}</select>:field.type==='textarea'?<textarea id={'field-'+field.key} rows={3} {...register(field.key)}/>:<input id={'field-'+field.key} defaultValue={defaults?.[field.key]} type={field.type??'text'} min={field.min} max={field.max} step={field.step??(field.type==='number'?0.01:undefined)} {...register(field.key)}/>}
      {errors[field.key]?.message&&<small className="error">{errors[field.key]?.message}</small>}
    </div>)}</div>
    {items&&<div className="order-lines"><h3>Order line items</h3>{lines.map((line,i)=><div className="line-editor" key={i}>
      <label>Material<select aria-label={'Material for line '+(i+1)} value={line.item|| (line.description!==undefined?'non-stock':'')} onChange={e=>updateLine(i,{item:e.target.value==='non-stock'?'':e.target.value,description:e.target.value==='non-stock'?'':undefined,cost:items.find(item=>item.id===e.target.value)?.cost??0})}><option value="">Select material</option><option value="non-stock">Non-stock item or service</option>{items.map(item=><option key={item.id} value={item.id}>{item.id} · {item.name}</option>)}</select></label>
      <label>Quantity<input aria-label={'Quantity for line '+(i+1)} type="number" value={line.quantity} min={1} onChange={e=>updateLine(i,{quantity:Number(e.target.value)})}/></label>
      <label>Unit cost<input aria-label={'Unit cost for line '+(i+1)} type="number" value={line.cost} min={0} step=".01" onChange={e=>updateLine(i,{cost:Number(e.target.value)})}/></label>
      <Button aria-label="Remove line" variant="ghost" type="button" disabled={lines.length===1} onClick={()=>{setDirtyLines(true);setLines(lines.filter((_,j)=>i!==j))}}><Trash2 size={16}/></Button>
      {line.description!==undefined&&!line.item&&<label className="line-description">Item or service description<input value={line.description} onChange={e=>updateLine(i,{description:e.target.value})}/></label>}
    </div>)}<Button type="button" variant="outline"  onClick={()=>{setDirtyLines(true);setLines([...lines,{item:'',quantity:1,cost:0,received:0}])}}><Plus size={15}/> Add line</Button></div>}
    {extra}
    {errors.root?.message&&<p role="alert" className="error form-error">{errors.root.message}</p>}
    <div className="modal-footer"><Button type="button" variant="outline" onClick={dismiss}>Cancel</Button><Button type="submit">{submitLabel}</Button></div>
  </form></Modal>
}
