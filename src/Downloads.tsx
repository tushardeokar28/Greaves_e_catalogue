import {useEffect,useRef,useState} from 'react'
import {Download,FileText,Eye,Search,RotateCcw,Wrench,Zap,Megaphone,BookOpen,Check,ChevronDown,X} from 'lucide-react'
import {resources,types,fields,exportResources,type Resource} from './resources'
import './downloads.css'

const icons=[FileText,Wrench,Zap,Megaphone,BookOpen]
const labels=['Document Type','Engine Series','kVA Rating','Emission','Language','Year']
const values=(r:Resource)=>[types[r.kind],r.model,r.rating,r.emission,r.language,r.date.slice(-4)]
const options=labels.map((_,i)=>Array.from(new Set(resources.map(r=>values(r)[i]))))
const normalize=(s:string)=>s.toLowerCase().replace(/\s/g,'')
const logKey='greaves.downloadHistory'

export default function Downloads({back}:{back:()=>void}){
 const [filters,change]=useState<string[]>([])
 const [query,setQuery]=useState(''),[within,setWithin]=useState('')
 const [picked,pick]=useState<number[]>([])
 const [page,setPage]=useState(0),[limit,setLimit]=useState(10),[extra,extend]=useState(0)
 const [mobile,resize]=useState(window.innerWidth<=1024)
 const [preview,show]=useState<Resource>()
 const [log,setLog]=useState<string[]>(()=>JSON.parse(localStorage.getItem(logKey)||'[]'))
 const [busy,loading]=useState(false),[error,warn]=useState('')
 const modal=useRef<HTMLDialogElement>(null),results=useRef<HTMLDivElement>(null)
 function restart(){setPage(0);extend(0)}
 useEffect(()=>{
  const mq=matchMedia('(max-width:1024px)')
  function sync(){resize(mq.matches);restart()}
  mq.addEventListener('change',sync)
  return ()=>mq.removeEventListener('change',sync)
 },[])
 const matches=resources.filter(r=>{
  const text=normalize(fields(r).map(pair=>pair[1]).join(' '))
  return text.includes(normalize(query))&&text.includes(normalize(within))&&values(r).every((v,i)=>!filters[i]||filters[i]===v)
 })
 const size=mobile?6:limit,start=page*size,pages=Math.max(1,Math.ceil(matches.length/size))
 const visible=matches.slice(start,start+size+extra)
 const all=!!visible.length&&visible.every(r=>picked.includes(r.id))
 function toggle(ids:number[],remove:boolean){
  pick(remove?picked.filter(id=>!ids.includes(id)):[...new Set([...picked,...ids])])
 }
 function togglePage(){toggle(visible.map(r=>r.id),all)}
 function filter(i:number,v:string){const next=filters.slice();next[i]=v;change(next);restart()}
 function select(i:number){
  return <select aria-label={labels[i]} value={filters[i]||''} onChange={e=>filter(i,e.target.value)}>
   <option value="">{i===5?'Filter: All Years':mobile?labels[i]:'All'}</option>
   {options[i].map(v=><option key={v}>{v}</option>)}
  </select>
 }
 function open(r?:Resource){show(r);modal.current?.showModal()}
 async function save(list:Resource[],format:'pdf'|'xlsx'|'zip'){
  loading(true);warn('')
  try{
   await exportResources(list,format)
   const entry=new Date().toLocaleString()+' · '+format.toUpperCase()+' · '+list.map(r=>r.title).join(', ')
   const next=[entry,...log].slice(0,50)
   setLog(next);localStorage.setItem(logKey,JSON.stringify(next))
  }catch{warn('Could not complete the download or save its history. Please try again.')}
  finally{loading(false)}
 }
 function go(n:number){setPage(n);extend(0);results.current?.scrollIntoView()}
 return <div className="downloads" role="main">
  <div className="dlTrail"><button onClick={back}>Home</button> / Downloads / Technical Resources & Catalogues</div>
  <div className="dlBar">
   <div><h1>Genset Downloads & Technical Resources</h1>({resources.length} Manuals, Catalogues & Diagrams) · Demo summaries only</div>
   <button disabled={!picked.length||busy} onClick={()=>save(resources.filter(r=>picked.includes(r.id)),'zip')}><Download/>Download Selected (ZIP){picked.length?' · '+picked.length:''}</button>
   <button onClick={()=>open()}><FileText/>{mobile?'History':'View Download History'}</button>{select(5)}
  </div>
  {error&&<p role="alert">{error}</p>}
  <form onSubmit={e=>{e.preventDefault();restart();results.current?.scrollIntoView()}}>
   <label className="dlSearch"><Search/><input type="search" aria-label="Search downloads" placeholder={mobile?'Search downloads by document, engine, kVA…':'Search downloads by document title, engine model, SKU or kVA rating…'} value={query} onChange={e=>{setQuery(e.target.value);restart()}}/></label>
   <div className="dlFilters">
    {labels.slice(0,5).map((label,i)=>mobile&&i===0?null:<label key={label}>{!mobile&&label}{select(i)}</label>)}
    <button className="dlBlue"><Search/>Search</button>
    <button type="button" onClick={()=>{change([]);setQuery('');setWithin('');restart();pick([])}}><RotateCcw/>Reset</button>
   </div>
   <div className="dlTabs">{['',...types].map((t,i)=><button key={t} type="button" aria-pressed={(filters[0]||'')===t} onClick={()=>filter(0,t)}>{t?t+'s':'All Documents'} ({i?resources.filter(r=>r.kind===i-1).length:resources.length})</button>)}</div>
  </form>
  <div className="dlResults" ref={results}>
   <div className="dlBar"><b>All {mobile?'':'Available '}Documents ({matches.length} {mobile?'Found':'Records'})</b>
    {mobile?<button onClick={togglePage}><Check/>{all?'Deselect':'Select'} All</button>:<>Show<select aria-label="Entries per page" value={limit} onChange={e=>{setLimit(+e.target.value);restart()}}>{[10,20,50].map(n=><option key={n}>{n}</option>)}</select> entries</>}
    {(!mobile||within)&&<input type="search" placeholder="Search in results..." value={within} onChange={e=>{setWithin(e.target.value);restart()}}/>}
   </div>
   <table><thead><tr><th><input aria-label="Select all visible documents" type="checkbox" checked={all} onChange={togglePage}/></th>
    {['Sr.','Engine Model','Power Rating','Emission','Document Type','Document Title / File Name','Version & Date','File Size','Preview','Excel','PDF'].map(h=><th key={h}>{h}</th>)}
   </tr></thead><tbody>
    {visible.map((r,i)=>{
     const Icon=icons[r.kind]
     return <tr key={r.id}>
      <td><input type="checkbox" aria-label={'Select '+r.title} checked={picked.includes(r.id)} onChange={e=>toggle([r.id],!e.target.checked)}/></td>
      <td>{mobile?'Ref ':''}{start+i+1}</td><td>{r.model} ({r.rating}){mobile&&' · '+r.emission}</td><td>{r.rating}</td><td>{r.emission}</td>
      <td><span data-kind={r.kind}><Icon/>{types[r.kind]}</span></td><td>{r.title}</td><td>v{r.version} · {r.date}</td><td>{r.size}</td>
      <td><button onClick={()=>open(r)}><Eye/>Preview</button></td>
      <td>{r.kind===0?<button className="dlExcel" disabled={busy} onClick={()=>save([r],'xlsx')}><Download/>XLSX</button>:!mobile&&'—'}</td>
      <td><button className="dlPdf" disabled={busy} onClick={()=>save([r],'pdf')}><Download/>PDF</button></td>
     </tr>
    })}
   </tbody></table>
   {!visible.length&&<p>No matching documents. Try resetting the filters.</p>}
   <div className="dlBar"><div>Showing {visible.length?start+1:0} to {start+visible.length} of {matches.length} entries</div>
    {mobile&&start+visible.length<matches.length&&<button onClick={()=>extend(extra+size)}>Load More Documents <ChevronDown/></button>}
    <button disabled={!page} onClick={()=>go(page-1)}>Previous</button>
    {mobile?'Page '+(page+1)+' of '+pages:Array.from({length:pages},(_,n)=>n===0||n===pages-1||Math.abs(n-page)<=2||n<5?<button key={n} aria-current={n===page?'page':undefined} onClick={()=>go(n)}>{n+1}</button>:n===5||n===page+3?<span key={n}>…</span>:null)}
    <button disabled={start+visible.length>=matches.length} onClick={()=>go(page+1+extra/size)}>Next</button>
   </div>
  </div>
  <dialog ref={modal} aria-label={preview?'Document preview':'Download history'}>
   <button aria-label="Close" onClick={()=>modal.current?.close()}><X/></button>
   <b>{preview?'Document Preview · Demo Summary':'Download History'}</b>
   {preview?fields(preview).map(([label,value])=><p key={label}>{label} · {value}</p>):log.length?log.map((entry,i)=><p key={i}>{entry}</p>):<p>No downloads yet.</p>}
  </dialog>
 </div>
}
