import {useState,useSyncExternalStore,type ReactNode} from 'react'
import {Ellipsis,ArrowRight,ArrowUpDown,ChevronLeft,ChevronRight,Download,LayoutGrid,List,Search,Settings} from 'lucide-react'
import './gensets.css'

const compact=matchMedia('(max-width:900px)')
const phone=matchMedia('(max-width:600px)')
function subscribePhone(fn:()=>void){
 phone.addEventListener('change',fn)
 return ()=>phone.removeEventListener('change',fn)
}
function subscribe(fn:()=>void){
 compact.addEventListener('change',fn)
 return ()=>compact.removeEventListener('change',fn)
}
const ratings=['All Ratings','10kVA - 30kVA','40kVA - 75kVA','80kVA - 250kVA','320kVA - 2000kVA','ISPL Engines']
const models=[10,15,20,25,30,40,45,50,62.5,75,80,82.5,100,125,160,180,200,250,320,380,500,1010,1250,1500,1750,2000,null].map((k,i)=>({
 k,name:k?k+'KVA GENSET':'ISPL 3G11TAG',
 engine:!k?'3G11TAG':k===10?'G-12-II':(k<=30?'G-':'APB ')+k+'-II',
 group:!k?5:k<=30?1:k<=75?2:k<=250?3:4,
 image:k?'/genset-'+[30,50,82.5,125,160,250,320,500,1010,2000].findIndex(max=>k<=max)+'.png':'/model-g12.png',
 capacity:k?k+' kVA / '+(k*.8).toFixed(1)+' kW':'—',
 enclosure:k?'Silent Canopy':'Open Engine',
 plates:[18,20,20,22,22,24,24,24,26,26][i]??18
}))
const headings=['Sr.','Thumbnail','Model Name','Engine Model','Capacity (kVA)','Emission Norms','Enclosure Type','Assembly Plates','Status','Action']
async function download(items:typeof models){
 const {Workbook}=await import('exceljs')
 const book=new Workbook()
 const sheet=book.addWorksheet('CPCB-II Diesel Gensets')
 sheet.addRow(headings.slice(2,-1))
 items.forEach(m=>sheet.addRow([m.name,m.engine,m.capacity,'CPCB-II',m.enclosure,m.plates,m.k===10?'Active Catalog':'Demo Preview']))
 sheet.columns.forEach(c=>c.width=23)
 sheet.getRow(1).font={bold:true}
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([await book.xlsx.writeBuffer()]))
 a.download='CPCB-II-Gensets.xlsx';a.click()
 setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
type Props={home:()=>void,categories:()=>void,renderIndex:(name:string,back:()=>void)=>ReactNode}
export default function Gensets({home,categories,renderIndex}:Props){
 const collapseRatings=useSyncExternalStore(subscribePhone,()=>phone.matches)
 const mobile=useSyncExternalStore(subscribe,()=>compact.matches)
 const [query,search]=useState('')
 const [rating,filter]=useState(0)
 const [list,setList]=useState(false)
 const [reverse,sort]=useState(false)
 const [more,expand]=useState(false)
 const [limit,size]=useState(10)
 const [page,go]=useState(0)
 const [selected,select]=useState<typeof models[number]>()
 const [failed,fail]=useState(false)
 const normalize=(s:string)=>s.toLowerCase().replace(/[\s-]/g,'')
 const results=models.filter(m=>(!rating||m.group===rating)&&normalize(m.name+' '+m.engine).includes(normalize(query)))
 if(reverse)results.reverse()
 const start=page*limit
 const pages=Math.max(1,Math.ceil(results.length/limit))
 const cards=results.slice(0,more?results.length:mobile?14:24)
 function reset(){go(0);expand(false)}
 const ratingButtons=ratings.map((r,i)=><button key={r} aria-pressed={rating===i} onClick={e=>{
  filter(i)
  reset()
  const menu=e.currentTarget.closest('details')
  if(menu){
   menu.open=false
   menu.querySelector('summary')?.focus()
  }
 }}>{r}</button>)
 function open(m:typeof models[number]){
  select(m)
  window.scrollTo(0,0)
 }
 if(selected)return renderIndex(selected.k===10?'APB Diesel Generator':selected.name+' · '+selected.engine,()=>{select(undefined);window.scrollTo(0,0)})
 return <div className="gensets" role="main">
 <div className="gpath">{mobile&&<><button onClick={home}>Home</button>/</>}<button onClick={categories}>Engine Parts Search</button><ChevronRight/><button onClick={categories}>APB Diesel Generator</button><ChevronRight/> CPCB-II</div>
 <div className="gpanel">
 <div className="gtitle"><h1>CPCB-II Diesel Gensets</h1><span>({models.length} Models Available)</span>{collapseRatings&&rating>0&&<span className="activeRating">{ratings[rating]}</span>}
 <label><Search/><input type="search" aria-label="Search genset model" placeholder="Search genset model..." value={query} onChange={e=>{search(e.target.value);reset()}}/></label></div>
 <div className="gtools">
 <div className="gmodes"><button aria-label="Grid View" title="Grid View" aria-pressed={!list} onClick={()=>setList(false)}><LayoutGrid/>{!collapseRatings&&"Grid View"}</button><button aria-label="List View" title="List View" aria-pressed={list} onClick={()=>setList(true)}><List/>{!collapseRatings&&"List View"}</button></div>
 <div className="gratings">
  {ratingButtons[0]}
  {collapseRatings?<>
  <details className="ratingMenu" onBlur={e=>{
   if(!e.currentTarget.contains(e.relatedTarget))e.currentTarget.open=false
  }} onKeyDown={e=>{
   if(e.key==='Escape'){
    e.currentTarget.open=false
    e.currentTarget.querySelector('summary')?.focus()
   }
  }}>
   <summary aria-label="More ratings"><Ellipsis/></summary>
   <div>{ratingButtons.slice(1)}</div>
  </details>

  </>:ratingButtons.slice(1)}
 </div>
 <label><ArrowUpDown/><select aria-label="Sort capacity" value={Number(reverse)} onChange={e=>{sort(e.target.value==='1');reset()}}>
 <option value="0">Capacity (Low to High)</option><option value="1">Capacity (High to Low)</option></select></label>
 <button disabled={!results.length} onClick={()=>{fail(false);download(results).catch(()=>fail(true))}}><Download/>Export Directory (Excel)</button>
 </div></div>
 {failed&&<p role="alert">Export failed. Please try again.</p>}
 {!results.length?<div role="status">No matching models. <button onClick={()=>{search('');filter(0);reset()}}>Clear filters</button></div>:
 list?<div className="gpanel">
 <div className="gpages"><b>All Matching Models</b> ({results.length} Models Found)
 <div><button aria-label="Previous page" disabled={!page} onClick={()=>go(page-1)}><ChevronLeft/></button>Page {page+1} of {pages}
 <button aria-label="Next page" disabled={page+1>=pages} onClick={()=>go(page+1)}><ChevronRight/></button></div>
 {start+1} to {Math.min(start+limit,results.length)} of {results.length}
 <select aria-label="Models per page" value={limit} onChange={e=>{size(+e.target.value);go(0)}}>{[10,20,27].map(n=><option key={n} value={n}>Show {n}</option>)}</select></div>
 <table><thead><tr>{headings.map(h=><th key={h}>{h}</th>)}</tr></thead>
 <tbody>{results.slice(start,start+limit).map((m,i)=><tr key={m.name} onClick={()=>open(m)}>
 <td>{start+i+1}</td><td><img src={m.image} alt=""/></td><td><b>{m.name}</b></td><td>{m.engine}</td><td>{m.capacity}</td><td>CPCB-II</td><td>{m.enclosure}</td>
 <td>{m.plates} Assembly Plates</td><td><span>{m.k===10?'Active Catalog':'Demo Preview'}</span></td><td><button><Settings/>View Parts Catalog</button></td></tr>)}</tbody></table>
 </div>:<>
 <div className="gcards">{cards.map(m=><button key={m.name} onClick={()=>open(m)}><img src={m.image} alt=""/><div><b>{m.name}</b><span>CPCB-II · {m.enclosure}</span></div></button>)}</div>
 {cards.length<results.length&&<div className="gmore">Showing {cards.length} of {results.length} Models　•　<button onClick={()=>expand(true)}>Load More <ArrowRight/></button></div>}
 </>}
 </div>
}
