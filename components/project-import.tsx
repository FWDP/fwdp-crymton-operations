'use client'
import { useState } from 'react'
import { useWorkspace, uid } from '@/lib/repository'
import { type Project, today, money, projectStatuses } from '@/lib/domain'
import { Modal } from './shared'
import { Button } from './ui/button'

const mapping = [
  { key:'name', label:'Project name', aliases:['Project name','Scope of works','Project'] },
  { key:'client', label:'Client', aliases:['Client','Company name'] },
  { key:'contract', label:'Contract price', aliases:['Contract price','Contract value','Contract'] },
  { key:'reference', label:'Client PO reference', aliases:['Client PO reference','Purchased order number'] },
  { key:'location', label:'Location', aliases:['Location','Site or location'] },
  { key:'status', label:'Status', aliases:['Status','Project status'] },
]

export function ProjectImport({ close, done }: { close:()=>void; done:(count:number)=>void }) {
  const {data,importProjects}=useWorkspace()
  const [sheet,setSheet]=useState<string[][]>([])
  const [header,setHeader]=useState(0)
  const [selection,setSelection]=useState<Record<string,number>>({})
  const [error,setError]=useState('')
  const [reading,setReading]=useState(false)
  function mapHeader(grid:string[][], index:number) {
    setHeader(index)
    setSelection(Object.fromEntries(mapping.map(field=>[field.key,grid[index]?.findIndex(col=>field.aliases.some(alias=>alias.toLowerCase()===col.toLowerCase()))??-1])))
  }
  const selected = (row:string[],key:string) => (row[selection[key]]??'').trim()
  const seen = new Set(data.projects.map(p=>p.client+'|'+p.name.toLowerCase()))
  const preview=sheet.slice(header+1).map((row,i)=>{
    const name=selected(row,'name')
    const clientName=selected(row,'client')
    const client=data.clients.find(c=>[c.name,c.id].some(value=>value.toLowerCase()===clientName.toLowerCase()))
    const contract=Number(selected(row,'contract').replace(/[₱, ]/g,''))
    const reference=selected(row,'reference')
    const rawStatus=selected(row,'status')
    const status=projectStatuses.find(value=>value.toLowerCase()===rawStatus.toLowerCase())??'Draft'
    if (!name&&!clientName&&!selected(row,'contract')) return null
    const key=client?.id+'|'+name.toLowerCase()
    const reason=!name?'Project name is required.':!client?'Match an existing demo client by name or ID.':!Number.isFinite(contract)||contract<=0?'Contract price must be positive.':seen.has(key)?'Duplicate project name for this client.':''
    if(!reason)seen.add(key)
    return {line:header+i+2,name,client:clientName,contract,reason,project:{id:'',name,client:client?.id??'',contract,reference,status,location:selected(row,'location')||client?.location||'',scope:name,manager:'Unassigned',start:today(),due:today(),progress:0,priority:'Normal'} satisfies Project}
  }).filter(row=>row!==null)
  const good=preview.filter(row=>!row.reason)
  return <Modal title="Preview Excel project import" onClose={close}><div className="modal-body">
    <p>Choose an .xlsx file, identify the header row, and map columns to project fields. Create demo clients before importing their projects.</p>
    <label className="field">Excel workbook<input type="file" accept=".xlsx" disabled={reading} onChange={async event=>{
      const file=event.target.files?.[0]
      if(!file)return
      setError('');setSheet([])
      if(file.size>5_000_000){setError('Choose a workbook smaller than 5 MB.');return}
      setReading(true)
      try {
        const {readSheet}=await import('read-excel-file/browser')
        const values=await readSheet(file)
        const rows=values.slice(0,1001).map(row=>row.map(cell=>String(cell??'').trim()))
        if(!rows.length)throw Error('The workbook has no rows.')
        setSheet(rows);mapHeader(rows,0)
      } catch(ex) {setError(ex instanceof Error?ex.message:'Could not read workbook.')}
      finally {setReading(false)}
    }}/></label>
    {sheet.length>0&&<>
      <label className="field import-field">Header row<select value={header} onChange={event=>mapHeader(sheet,Number(event.target.value))}>{sheet.slice(0,10).map((_,i)=><option key={i} value={i}>Row {i+1}</option>)}</select></label>
      <div className="form-grid import-mapping">{mapping.map(field=><label key={field.key} className="field">{field.label}<select value={selection[field.key]??-1} onChange={event=>setSelection({...selection,[field.key]:Number(event.target.value)})}><option value={-1}>Unmapped</option>{sheet[header].map((value,i)=><option key={i} value={i}>{value||'Column '+(i+1)}</option>)}</select></label>)}</div>
      <p>{good.length} valid of {preview.length} preview rows. Review up to the first 1,000 source rows.</p>
      <div className="table-scroll import-preview"><table><thead><tr><th>Row</th><th>Project</th><th>Client</th><th>Contract</th><th>Validation</th></tr></thead><tbody>{preview.map(row=><tr key={row.line}><td>{row.line}</td><td>{row.name}</td><td>{row.client}</td><td>{Number.isFinite(row.contract)?money(row.contract):'—'}</td><td className={row.reason?'error':''}>{row.reason||'Ready'}</td></tr>)}</tbody></table></div>
    </>}
    {error&&<p role="alert" className="error">{error}</p>}
  </div><div className="modal-footer"><Button variant="outline" onClick={close}>Cancel</Button><Button disabled={!good.length||good.length!==preview.length} onClick={()=>{
    try {importProjects(good.map(row=>({...row.project,id:uid('PRJ')})));done(good.length);close()}catch(ex){setError(ex instanceof Error?ex.message:'Could not import projects.')}
  }}>Import projects</Button></div></Modal>
}
