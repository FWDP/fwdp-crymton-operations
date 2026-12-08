'use client'

import { useState } from 'react'
import Image from 'next/image'
import { usePhase } from '@/lib/phase1/store'
import type { CompanyProfile, DocumentSnapshot } from '@/lib/phase1/model'
import { Editor } from '../forms'
import { Button } from '../ui/button'
import { field } from './editor'

export function CompanyLogo({company,size=36}:{company:CompanyProfile;size?:number}) {
  return company.logo?<Image className="phase-company-logo" alt={company.name+' logo'} src={company.logo} width={size} height={size} unoptimized/>:null
}

export function CompanyHeading({company,snapshot}:{company:CompanyProfile;snapshot?:DocumentSnapshot}) {
  const identity=snapshot?.company??company
  return <section className="panel phase-company-heading" aria-label="Document company">
    <CompanyLogo company={company} size={45}/>
    <div><strong>{identity.name}</strong>
      {identity.address&&<div>{identity.address}</div>}
      {(identity.phone||identity.email)&&<div>{[identity.phone,identity.email].filter(Boolean).join(' · ')}</div>}
      <small>Powered by FWDP</small>
    </div>
    {snapshot?.counterparty&&<div className="phase-snapshot"><strong>Party at issue</strong><div>{snapshot.counterparty.name}</div>
      {snapshot.counterparty.address&&<div>{snapshot.counterparty.address}</div>}
    </div>}
  </section>
}

export function CompanyProfileSettings() {
  const { company,role,updateCompany }=usePhase()
  const [editing,setEditing]=useState(false)
  const [saved,setSaved]=useState(false)
  return <><CompanyHeading company={company}/>{role==='Administrator'&&<div className="section-actions"><Button onClick={()=>{setEditing(true);setSaved(false)}}>Edit company profile</Button></div>}
    {saved&&<p role="status" className="notice">Company profile saved.</p>}
    {editing&&<ProfileEditor company={company} close={()=>setEditing(false)} save={value=>{updateCompany(value);setSaved(true)}}/>}
  </>
}

function ProfileEditor({company,close,save}:{company:CompanyProfile;close:()=>void;save:(value:CompanyProfile)=>void}) {
  const [logo,setLogo]=useState(company.logo)
  const [error,setError]=useState('')
  const [reading,setReading]=useState(false)
  async function select(file:File) {
    setError('')
    if(file.size>512*1024||!['image/png','image/jpeg','image/webp'].includes(file.type)){setError('Choose a PNG, JPEG or WebP image under 512 KB.');return}
    setReading(true)
    try {
      const encoded=await new Promise<string>((resolve,reject)=>{
        const reader=new FileReader()
        reader.onload=()=>resolve(String(reader.result))
        reader.onerror=()=>reject(Error('The logo could not be read.'))
        reader.readAsDataURL(file)
      })
      const image=new window.Image()
      image.src=encoded
      await image.decode()
      setLogo(encoded)
    } catch {setError('The logo could not be opened as an image.')}
    finally {setReading(false)}
  }
  return <Editor title="Edit company profile" close={()=>{
    if(logo===company.logo||window.confirm('Discard unsaved logo changes?'))close()
  }} defaults={{...company}} fields={[field('name','Company name'),field('address','Business address',true),field('phone','Phone',true),field('email','Email',true)]}
    submit={v=>{
      if(reading)throw Error('Wait for the logo to finish loading.')
      if(error)throw Error(error)
      if(v.email&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email))throw Error('Enter a valid email address.')
      save({name:v.name,address:v.address,phone:v.phone,email:v.email,logo})
    }}
    extra={<div className="modal-body phase-logo-editor"><CompanyLogo company={{...company,logo}} size={52}/>
      <label className="field">Company logo<input type="file" accept="image/png,image/jpeg,image/webp" disabled={reading} onChange={e=>{const file=e.target.files?.[0];if(file)void select(file)}}/></label>
      {logo&&<Button type="button" variant="outline" disabled={reading} onClick={()=>{setLogo('');setError('')}}>Remove logo</Button>}
      {error&&<p role="alert" className="error">{error}</p>}
    </div>}/>
}
