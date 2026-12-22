import {useEffect,useRef,useState} from 'react'
import {Download,Search,RotateCcw,ChevronDown} from 'lucide-react'
import {resources,fields,exportResources,type Resource} from './resources'
import './downloads.css'

const normalize=(s:string)=>s.toLowerCase().replace(/\s/g,'')

export default function Downloads({back}:{back:()=>void}){
 const [query,setQuery]=useState('')
 const [page,setPage]=useState(0),[limit,setLimit]=useState(10),[extra,extend]=useState(0)
 const [mobile,resize]=useState(window.innerWidth<=1024)
 const [busy,loading]=useState(false),[error,warn]=useState('')
 const results=useRef<HTMLDivElement>(null)
 function restart(){setPage(0);extend(0)}
 useEffect(()=>{
  const mq=matchMedia('(max-width:1024px)')
  function sync(){resize(mq.matches);restart()}
  mq.addEventListener('change',sync)
  return ()=>mq.removeEventListener('change',sync)
 },[])
 const matches=resources.filter(r=>{
  const text=normalize(fields(r).map(pair=>pair[1]).join(' '))
  return text.includes(normalize(query))
 })
 const size=mobile?6:limit,start=page*size,pages=Math.max(1,Math.ceil(matches.length/size))
 const visible=matches.slice(start,start+size+extra)
 async function save(resource:Resource){
  loading(true);warn('')
  try{await exportResources([resource],'pdf')}
  catch{warn('Could not download this document. Please try again.')}
  finally{loading(false)}
 }
 function go(n:number){setPage(n);extend(0);results.current?.scrollIntoView()}
 return <div className="downloads" role="main">
  <div className="dlTrail"><button onClick={back}>Home</button> / Downloads / Technical Resources & Catalogues</div>
  <div className="dlBar">
   <div><h1>Genset Downloads & Technical Resources</h1>({resources.length} Manuals, Catalogues & Diagrams) · Demo summaries only</div>
  </div>
  {error&&<p role="alert">{error}</p>}
  <form onSubmit={e=>{e.preventDefault();restart();results.current?.scrollIntoView()}}>
   <label className="dlSearch"><Search/><input type="search" aria-label="Search downloads" placeholder={mobile?'Search…':'Search downloads by document title, engine model, SKU or kVA rating…'} value={query} onChange={e=>{setQuery(e.target.value);restart()}}/></label>
   <button className="dlBlue"><Search/>Search</button>
   <button type="button" onClick={()=>{setQuery('');restart()}}><RotateCcw/>Reset</button>
  </form>
  <div className="dlResults" ref={results}>
   <div className="dlBar"><b>All {mobile?'':'Available '}Documents ({matches.length} {mobile?'Found':'Records'})</b>
    {!mobile&&<>Show<select aria-label="Entries per page" value={limit} onChange={e=>{setLimit(+e.target.value);restart()}}>{[10,20,50].map(n=><option key={n}>{n}</option>)}</select> entries</>}
   </div>
   <table><thead><tr>
    {['Sr.','Document Title / File Name','Published On','Modified On','File Size','Download'].map(h=><th key={h}>{h}</th>)}
   </tr></thead><tbody>
    {visible.map((r,i)=>{
     return <tr key={r.id}>
      <td>{mobile?'Ref ':''}{start+i+1}</td>
      <td>{r.title}</td><td data-label="Published On">{r.date}</td><td data-label="Modified On">{r.modifiedOn??'—'}</td><td>{r.size}</td>
      <td><button className="dlFile" title="Download PDF" aria-label={'Download '+r.title} disabled={busy} onClick={()=>save(r)}><Download/></button></td>
     </tr>
    })}
   </tbody></table>
   {!visible.length&&<p>No matching documents. Try another search.</p>}
   <div className="dlBar"><div>Showing {visible.length?start+1:0} to {start+visible.length} of {matches.length} entries</div>
    {mobile&&start+visible.length<matches.length&&<button onClick={()=>extend(extra+size)}>Load More Documents <ChevronDown/></button>}
    <button disabled={!page} onClick={()=>go(page-1)}>Previous</button>
    {mobile?'Page '+(page+1)+' of '+pages:Array.from({length:pages},(_,n)=>n===0||n===pages-1||Math.abs(n-page)<=2||n<5?<button key={n} aria-current={n===page?'page':undefined} onClick={()=>go(n)}>{n+1}</button>:n===5||n===page+3?<span key={n}>…</span>:null)}
    <button disabled={start+visible.length>=matches.length} onClick={()=>go(page+1+extra/size)}>Next</button>
   </div>
  </div>
 </div>
}
