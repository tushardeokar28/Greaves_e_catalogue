import Detail from "./Detail"
import { useRef, useState, useSyncExternalStore } from 'react'
import { Download, LayoutGrid, List, Search, Star, ZoomIn, ShoppingCart, ChevronDown, Fuel, Snowflake, Boxes, X, Funnel, ArrowDownWideNarrow, Frame } from 'lucide-react'
import './plates.css'

const engines=['Air Filter & Intake Manifold','Alternator & Starter Motor','Piston & Connecting Rod','Crankshaft & Pulley','Cylinder Block, Liner & Sump','Cylinder Head','Fuel Filter Assembly','Engine Mounting & Solenoid','Fuel Supply System','Flywheel & Housing','Timing Gear Cover & Sealings','Camshaft & Timing Gears','Lubrication Oil Pump','Oil Filter Assembly','Radiator & Cooling Assembly','Thermostat Assembly','Water Pump & Fan','Alternator Hardware & Wiring']
const counts=[14,18,12,16,26,18,12,12,21,11,13,18,10,8,19,9,14,12]
const frames=['Base Frame','Engine Supports','Fuel Tank','Control Panel','Acoustic Enclosure','Exhaust Support','Battery Tray','Access Panels']
const groups=['Power Block & Assembly','Fuel & Lubrication','Cooling & Auxiliary']
const icons=[Boxes,Fuel,Snowflake]
export function plates(frame:boolean){
 return (frame?frames:engines).map((name,i)=>({
  name,n:i+1,count:frame?null:counts[i],
  type:frame?'Frame':i===1||i===17?'Electrical':i===0?'Intake System':i<4?'Power Block':i<8?'Cylinder':i===12||i===13?'Lubrication':'Cooling',
  image:!frame&&i<16?'/plate-'+(i+1)+'.png':''
 }))
}
type Plate=ReturnType<typeof plates>[number]
export async function exportPDF(items:Plate[],book:boolean){
 const {jsPDF}=await import('jspdf')
 const pdf=new jsPDF()
 for(const [i,p] of items.entries()){
  const slot=book?0:i%3
  if(i&&slot===0)pdf.addPage()
  const y=18+slot*90
  pdf.setFontSize(11).text('APB Diesel Generator / G-12-II / '+p.type+' / Plate '+p.n,15,y)
  pdf.setFontSize(14).text(p.name,15,y+8)
  if(p.image){
   const img=new Image()
   img.src=p.image
   await img.decode()
   pdf.addImage(img,'PNG',book?15:54,y+13,book?180:102,book?113:64)
  }else pdf.text('Illustration unavailable',15,y+24)
 }
 pdf.save(book?'G-12-II-booklet.pdf':'G-12-II-plates.pdf')
}
// Column breakpoints mirror the pictorial grid in plates.css.
const layouts=[900,1024,1250].map(width=>matchMedia('(max-width: '+width+'px)'))
function subscribe(fn:()=>void){
 layouts.forEach(layout=>layout.addEventListener('change',fn))
 return ()=>layouts.forEach(layout=>layout.removeEventListener('change',fn))
}
function layoutIndex(){return layouts.filter(layout=>!layout.matches).length}
export default function Plates({category,target,back,stars,star,add,returnToModels}:{category:string,target?:{n:number,frame:boolean,ref?:number},back:()=>void,stars:string[],star:(s:string)=>void,add:(s:string|string[])=>void,returnToModels?:()=>void}){
 const demo=category!=='APB Diesel Generator'
 const layout=useSyncExternalStore(subscribe,layoutIndex)
 const narrow=layout===0
 const columns=narrow?2:layout===3?4:3
 const initialRows=layout<=1?4:3
 const [frame,setFrame]=useState(target?.frame??false)
 const [search,setSearch]=useState('')
 const [side,setSide]=useState('')
 const [sort,setSort]=useState('Plate Number')
 const [filter,setFilter]=useState('All Spares')
 const [listView,setListView]=useState(false)
 const showList=!narrow&&listView
 const [more,setMore]=useState(false)
 const [active,setActive]=useState<number | null>(target?.n??null)
 const [detail,setDetail]=useState(!!target)
 const modal=useRef<HTMLDialogElement>(null)
 const all=plates(frame)
 const current=active===null?null:all[active-1]
 const matches=(p:Plate,q:string)=>('plate '+String(p.n).padStart(2,'0')+' '+p.name+' '+p.type+' '+p.n).toLowerCase().includes(q.trim().toLowerCase())
 const found=all.filter(p=>matches(p,search)&&(filter==='All Spares'||p.type===filter||(filter==='Favorites'&&stars.includes(p.name))))
 if(sort==='Plate Name')found.sort((a,b)=>a.name.localeCompare(b.name))
 const limit=more?all.length:showList?16:columns*initialRows
 function selectPlate(p:Plate){
  setActive(p.n)
  setMore(true)
  setSearch('');setFilter('All Spares')
  requestAnimationFrame(()=>document.getElementById('plate'+p.n)?.scrollIntoView({block:'nearest'}))
 }
 function inspect(p:Plate){setActive(p.n);modal.current?.showModal()}
 const diagram=(p:Plate)=>p.image?<img src={p.image} alt={p.name+' exploded diagram'}/>:<span className="missing"><Boxes/>Illustration unavailable</span>
 function openPlate(n:number){setActive(n);setDetail(true);window.scrollTo(0,0)}
 if(detail&&current)return <Detail category={category} initialRef={current.n===1?target?.ref:undefined} key={active} plate={current} total={all.length} navigate={openPlate} search={back} stars={stars} star={star} add={add} index={()=>{setDetail(false);requestAnimationFrame(()=>document.getElementById('plate'+active)?.scrollIntoView({block:'center'}))}}/>
 return <div className="plates" role="main">
 <div className="platePath"><div>
 <div><button onClick={back}>Home</button>　/　<button onClick={back}>Parts Search</button>　/　{returnToModels&&<><button onClick={returnToModels}>CPCB-II Diesel Gensets</button>　/　</>}{demo?category:narrow?'…　/　G-12-II':'APB Diesel Generator　/　CPCB-II　/　10kVA Genset　/　G-12-II'}　/　Pictorial Index</div>
 {demo?<span>{category} • Demo index</span>:<span>APB DIESEL GENERATOR　•　10 kVA GENSET　•　G-12-II{!narrow&&' (CPCB-II)'}</span>}
 {narrow&&<h1>Pictorial Index — {frame?'Frame':'Engine'} Parts</h1>}</div>
 <div className="exports"><button disabled={!found.length} onClick={()=>exportPDF(found,false)}><Download/>{narrow?'Export PDF':'Export Plates PDF'}</button>
 <button onClick={()=>exportPDF([...plates(false),...plates(true)],true)}><Download/>{narrow?'Download Booklet':'Download Full Schematic Booklet'}</button></div></div>
 {demo&&<p className="px-[1.7vw] pt-3">Preview using APB G-12-II sample drawings. Category-specific drawings are unavailable.</p>}
 <div className="plateLayout">
 <div className="plateSide">
 <div className="plateTabs">{['ENGINE','FRAME'].map((text,i)=><button key={text} aria-pressed={frame===!!i} onClick={()=>{setFrame(!!i);setMore(false);setActive(null);setSearch('');setFilter('All Spares');setSide('')}}>{i?<Frame/>:<Boxes/>} {text}<small>({i?8:18} Plates)</small></button>)}</div>
 {!narrow&&<><label><Search/><input type="search" aria-label="Filter plates" placeholder="Filter plates..." value={side} onChange={e=>setSide(e.target.value)}/></label>
 <div className="plateCount">PLATES LIST ({all.filter(p=>matches(p,side)).length})</div>
 {(frame?['Frame Assembly']:groups).map((g,i)=>{
 const Icon=icons[i]
 const entries=all.filter(p=>(frame||Math.floor((p.n-1)/6)===i)&&matches(p,side))
 return entries.length?<details key={g} open><summary><Icon/>{g}<ChevronDown/></summary>
 {entries.map(p=><button key={p.n} aria-pressed={p.n===active} onClick={()=>selectPlate(p)}>{p.n} <span>{p.name}</span>{p.count&&<small>{p.count} parts</small>}</button>)}</details>:null
 })}</>}
 </div>
 <div className="plateContent">
 {!narrow&&<div className="plateTop"><div><h1>Pictorial Index — Component Assemblies ({frame?'Frame':'Engine'})</h1>
 <p>Browse {all.length} visual catalog plates　•　Click any plate to inspect the assembly.</p></div>
 <div className="plateViews">
  <button aria-pressed={!listView} onClick={()=>setListView(false)}><LayoutGrid/>Pictorial Grid</button>
  <button aria-pressed={listView} onClick={()=>setListView(true)}><List/>List View</button>
 </div></div>}
 <div className="plateSearch"><label><Search/><input type="search" aria-label="Search assemblies" placeholder="Search plate name, part or component..." value={search} onChange={e=>setSearch(e.target.value)}/></label>
 <label><ArrowDownWideNarrow/>Sort:<select aria-label="Sort plates" value={sort} onChange={e=>setSort(e.target.value)}><option>Plate Number</option><option>Plate Name</option></select></label>
 <label><Funnel/>Filter:<select aria-label="Filter spares" value={filter} onChange={e=>setFilter(e.target.value)}>{['All Spares','Favorites',...new Set(all.map(p=>p.type))].map(x=><option key={x}>{x}</option>)}</select></label>
 <span>{found.length} Plates Found</span></div>
 {!found.length&&<p>No matching plates.</p>}
 <div className={'plateGrid '+(showList?'plateList':'')}>{found.slice(0,limit).map(p=>
 <div className="plateCard" id={'plate'+p.n} key={p.name} onClick={e=>{if(!(e.target as Element).closest('button'))openPlate(p.n)}}>
 <div className="plateTags">
  <span className="plateNumber">{String(p.n).padStart(2,'0')}</span>
  <b>{p.name}</b>
  <button aria-label={'Favorite '+p.name} aria-pressed={stars.includes(p.name)} onClick={()=>star(p.name)}><Star fill={stars.includes(p.name)?'#e7ae28':'none'}/></button>
 </div>
 <button className="platePic" aria-label={'Plate '+p.n+' · '+p.name} onClick={()=>openPlate(p.n)}>{diagram(p)}</button>
 <span className="plateType">{p.type}</span>
 <div className="plateFoot"><button aria-label={'Zoom '+p.name} onClick={()=>inspect(p)}><ZoomIn/></button><button aria-label={'Add '+p.name} onClick={()=>add(p.name)}><ShoppingCart/></button><span>{p.count?p.count+' Parts Listed':'Frame'}</span></div>
 </div>)}</div>
 {found.length>limit&&<button className="loadPlates" onClick={()=>setMore(true)}>Load More ({found.length-limit} Plates)<ChevronDown/></button>}
 </div></div>
 <dialog ref={modal}><button aria-label="Close diagram" onClick={()=>modal.current?.close()}><X/></button>{current&&<><b>Plate {active} · {current.name}</b>{diagram(current)}<button className="exit" onClick={()=>{modal.current?.close();add(current.name)}}>Add to cart</button></>}</dialog>
 </div>
}

