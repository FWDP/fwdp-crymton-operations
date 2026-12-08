'use client'

import { useEffect, useId, useMemo, useRef } from 'react'
import Link from 'next/link'
import { X, ChevronLeft, ChevronRight, Search, Download, Inbox } from 'lucide-react'
import { useReactTable, getCoreRowModel, getFilteredRowModel, getPaginationRowModel, getSortedRowModel, flexRender, type ColumnDef } from '@tanstack/react-table'
import { Button } from './ui/button'
import { href } from '@/lib/navigation'

export function Badge({ children }: { children: string }) {
  const tone = ['Completed','Paid','Received','Available','Active','Approved'].includes(children) ? 'green' :
    ['Overdue','Low stock','Cancelled','Void'].includes(children) ? 'red' :
    ['Pending Approval','On Hold','Partially Received','Partially Paid','In Maintenance'].includes(children) ? 'amber' :
    ['Ongoing','Issued','In Use','Scheduled','Unpaid'].includes(children) ? 'blue' : 'gray'
  return <span className={'badge '+tone}><i />{children}</span>
}
export function RecordLink({ route, id, children }: { route: string; id: string; children: React.ReactNode }) {
  return <Link className="record-link" href={href(route,id)}>{children}</Link>
}
export function Modal({ title, children, onClose }: { title: string; children: React.ReactNode; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  const label = useId()
  useEffect(() => {
    const dialog = ref.current
    dialog?.showModal()
    return () => { if (dialog?.open) dialog.close() }
  }, [])
  return <dialog ref={ref} aria-labelledby={label} onCancel={event => { event.preventDefault(); onClose() }}>
    <div className="modal-head"><h2 id={label}>{title}</h2><Button variant="ghost" aria-label="Close dialog" onClick={onClose}><X size={18}/></Button></div>
    {children}
  </dialog>
}
export async function spreadsheet(name: string, rows: object[], metadata?:Record<string,string>) {
  const XLSX = await import('xlsx')
  const book = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(book, XLSX.utils.json_to_sheet(rows), 'Records')
  if(metadata)XLSX.utils.book_append_sheet(book,XLSX.utils.json_to_sheet([metadata]),'Company')
  XLSX.writeFile(book, name + '.xlsx')
}
export function csv(name:string, rows:object[]) {
  const keys = Object.keys(rows[0]??{})
  const quote = (value:unknown) => {
    const text = String(value??'')
    const safe = typeof value==='string' && /^[=+@\-\t\r]/.test(text) ? "'"+text : text
    return '"'+safe.replaceAll('"','""')+'"'
  }
  const lines=[keys.map(quote).join(','), ...rows.map(row=>Object.values(row).map(quote).join(','))]
  const url=URL.createObjectURL(new Blob(['\uFEFF'+lines.join('\r\n')],{type:'text/csv;charset=utf-8'}))
  const link=document.createElement('a')
  link.href=url
  link.download=name+'.csv'
  link.click()
  setTimeout(()=>URL.revokeObjectURL(url),1000)
}
export type Column<T> = { key: string; name: string; value: (row: T) => string | number; render?: (row: T) => React.ReactNode; numeric?: boolean }

export function Table<T extends { id: string }>({ rows, columns, searchLabel = 'Search records', exportName, exportMetadata, onExport, compact = false }: { rows:T[]; columns:Column<T>[]; searchLabel?:string; exportName?:string; exportMetadata?:Record<string,string>; onExport?:(rows:T[])=>void; compact?:boolean }) {
  const definitions = useMemo<ColumnDef<T>[]>(() => columns.map(col => ({
    id:col.key, accessorFn:col.value, header:col.name,
    cell: ctx => col.render ? col.render(ctx.row.original) : ctx.getValue() === '' ? '—' : ctx.getValue(),
    meta:{ numeric: col.numeric },
  })),[columns])
  // TanStack returns a stateful table instance that is compatible without React Compiler.
  // eslint-disable-next-line react-hooks/incompatible-library
  const table = useReactTable({ data:rows, columns:definitions, getCoreRowModel:getCoreRowModel(), getFilteredRowModel:getFilteredRowModel(), getPaginationRowModel:getPaginationRowModel(), getSortedRowModel:getSortedRowModel(), initialState:{pagination:{pageIndex:0,pageSize:compact ? 5 : 10}}, getRowId:row=>row.id, globalFilterFn: 'includesString', getColumnCanGlobalFilter: () => true })
  const visible = table.getRowModel().rows
  const filtered = table.getFilteredRowModel().rows
  const exportRows = () => filtered.map(row=>Object.fromEntries(columns.map(c=>[c.name,c.value(row.original)])))
  return <div className={compact ? 'table-card compact' : 'table-card panel'}>
    {!compact && <div className="table-tools"><label className="search-box"><Search size={16}/><input aria-label={searchLabel} placeholder={searchLabel + '…'} value={table.getState().globalFilter ?? ''} onChange={e=>table.setGlobalFilter(e.target.value)}/></label>
      {exportName && <div className="page-actions"><Button variant="outline" onClick={()=>void spreadsheet(exportName,exportRows(),exportMetadata).then(()=>onExport?.(filtered.map(row=>row.original)))}><Download size={15}/> Export Excel</Button><Button variant="outline" onClick={()=>{csv(exportName,exportRows());onExport?.(filtered.map(row=>row.original))}}>Export CSV</Button></div>}</div>}
    <div className="table-scroll"><table><thead>{table.getHeaderGroups().map(group=><tr key={group.id}>{group.headers.map(header=><th key={header.id} className={columns.find(c=>c.key===header.id)?.numeric ? 'numeric' : ''}><button onClick={header.column.getToggleSortingHandler()}>{flexRender(header.column.columnDef.header,header.getContext())}{header.column.getIsSorted()==='asc'?' ↑':header.column.getIsSorted()==='desc'?' ↓':''}</button></th>)}</tr>)}</thead>
      <tbody>{visible.map(row=><tr key={row.id}>{row.getVisibleCells().map(cell=><td key={cell.id} className={columns.find(c=>c.key===cell.column.id)?.numeric ? 'numeric' : ''}>{flexRender(cell.column.columnDef.cell,cell.getContext())}</td>)}</tr>)}</tbody></table></div>
    {!visible.length && <div className="empty"><Inbox size={27}/><strong>No matching records</strong><span>Change your search or add a record to get started.</span></div>}
    {!compact && <div className="table-footer"><span>{filtered.length} {filtered.length===1?'record':'records'}</span><div><Button variant="ghost" aria-label="Previous page" disabled={!table.getCanPreviousPage()} onClick={()=>table.previousPage()}><ChevronLeft size={16}/></Button><span>{table.getState().pagination.pageIndex+1} / {Math.max(1,table.getPageCount())}</span><Button variant="ghost" aria-label="Next page" disabled={!table.getCanNextPage()} onClick={()=>table.nextPage()}><ChevronRight size={16}/></Button></div></div>}
  </div>
}
