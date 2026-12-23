import {IncreaseQty} from './IncreaseQty'
import {useEffect,useLayoutEffect,useId,useRef,useState} from 'react'
import DiagramSnip from './DiagramSnip'
import {Crop,ChevronLeft,ChevronRight,Download,Move,Mail,Maximize,FileSpreadsheet,FileText,ChevronDown,RotateCw,Search,ShoppingCart,Star,ZoomIn,ZoomOut,Eye,X} from 'lucide-react'
import './detail.css'
import {Copy,Check} from 'lucide-react'
import {replacements} from './replacements'
import './partDrawer.css'

const bracket='Bracket assembly engine air cleaner mounting (G40)'
const bom=[
 ['70000079119',bracket,1,1850,'G40 Mounting Bracket',213,52],
 ['70000079119',bracket,4,1850,'Mounting Hardware',245,286],
 ['P21109060047','Cleaner assembly plastic engine air (dry type 6 cu. m/min)',1,12450,'Primary Air Cleaner',390,59],
 ['70000079120','Clamp assembly air cleaner',0,420,'70mm Intake Clamp',561,131],
 ['14110861615','Clamp hose worm drive 70mm',1,180,'Worm Drive Clamp',663,140],
 ['70000079120','Clamp assembly air cleaner',1,420,'50mm Hose Clamp',769,105],
 ['14110861619','Clamp hose worm drive 50mm',1,160,'Worm Drive Clamp',235,246]
] as const
export const rows=bom.map(([code,name,qty,price,note,x,y],i)=>({ref:i+1,code,name,qty,price,note,x,y}))

// Demo references use approximate label and leader endpoints in the 900 × 720 drawing.
const samples=[
 ['Air intake gasket',1,95,498,290,476,224],
 ['Filter cover seal',1,140,300,30,264,91],
 ['Intake pipe support',2,320,42,290,101,308],
 ['Rubber mounting bush',4,60,36,396,131,380],
 ['Air cleaner element',1,920,335,295,357,235],
 ['Dust evacuation valve',1,210,864,65,818,132],
 ['Intake hose',1,520,622,290,630,237],
 ['Outlet elbow',1,390,528,46,467,83],
 ['Support washer',4,15,33,606,99,564],
 ['Retaining clip',2,45,416,405,339,461],
 ['Mounting bolt',4,35,32,206,96,162],
 ['Filter cover',1,650,411,644,339,596]
] as const
export const sampleParts=samples.map(([name,qty,price,x,y,targetX,targetY],i)=>({
 ref:rows.length+i+1,code:'DEMO-'+String(i+1).padStart(3,'0'),name,qty,price,note:name,x,y,targetX,targetY
}))
const parts=[...rows,...sampleParts]
type Item=typeof parts[number]
const money=(n:number)=>n.toLocaleString('en-IN',{style:'currency',currency:'INR'})
const heads=['Ref','Part','Qty','MRP (INR)','Availability','Remarks','Order QTY']
const stock=(r:Item)=>r.qty===0?'Out of Stock':'In Stock'
const labels=['Alt Part','Kit Part','Non Serviceable','Remarks','Part Info','Applicable Models']
const markers=[[3,4],[2],[0,4],[1],[5],[3],[4],...sampleParts.map(()=>[4])]
const applicableModels=[
 'Greaves G-12-II 10kVA Silent Canopy (CPCB-II)',
 'Greaves G-12-II 12.5kVA Silent Genset (CPCB-II)',
 'Greaves G-12-II 15kVA Silent Canopy (CPCB-II)',
 'Greaves G-12-II 10kVA Open Industrial Genset'
]
function ModelBadge(){
 const id=useId()
 const trigger=useRef<HTMLButtonElement>(null)
 const tip=useRef<HTMLDivElement>(null)
 const [open,setOpen]=useState(false)
 useEffect(()=>{
  if(!open)return
  const button=trigger.current!,panel=tip.current!
  panel.showPopover()
  function position(){
   const rect=button.getBoundingClientRect()
   const center=rect.left+rect.width/2
   const left=Math.max(8,Math.min(center-panel.offsetWidth/2,innerWidth-panel.offsetWidth-8))
   const above=rect.bottom+panel.offsetHeight+18>innerHeight&&rect.top>innerHeight-rect.bottom
   panel.dataset.above=String(above)
   panel.style.left=left+'px'
   panel.style.top=(above?rect.top-panel.offsetHeight-10:rect.bottom+10)+'px'
   panel.style.setProperty('--arrow',center-left+'px')
  }
  function outside(e:PointerEvent){if(!button.contains(e.target as Node)&&!panel.contains(e.target as Node))setOpen(false)}
  function escape(e:KeyboardEvent){if(e.key==='Escape')setOpen(false)}
  position()
  window.addEventListener('resize',position)
  window.addEventListener('scroll',position,true)
  document.addEventListener('pointerdown',outside)
  document.addEventListener('keydown',escape)
  return ()=>{
   panel.hidePopover()
   window.removeEventListener('resize',position)
   window.removeEventListener('scroll',position,true)
   document.removeEventListener('pointerdown',outside)
   document.removeEventListener('keydown',escape)
  }
 },[open])
 return <div className="partBadge" data-badge="5" onClick={e=>e.stopPropagation()}
  onPointerEnter={e=>{if(e.pointerType==='mouse')setOpen(true)}}
  onPointerLeave={e=>{if(e.pointerType==='mouse'&&!trigger.current?.matches(':focus-visible'))setOpen(false)}}>
  <button ref={trigger} className="modelCount" aria-label="Applicable Models (4)" aria-describedby={id}
   onFocus={()=>setOpen(true)} onBlur={()=>setOpen(false)} onClick={()=>setOpen(true)}>A: {applicableModels.length}</button>
  <div ref={tip} id={id} role="tooltip" popover="manual" className="modelTip">
   <b>Applicable Models ({applicableModels.length}):</b>
   <ul>{applicableModels.map(model=><li key={model}>{model}</li>)}</ul>
  </div>
 </div>
}
function badge(i:number,legend=false){
 if(i===5&&!legend)return <ModelBadge key={i}/>
 return <span key={i} className="partBadge" data-badge={i} title={labels[i]}>
  <i>{i===4?'i':i===5?'A: 4':''}</i><span className={legend?'':'badgeLabel'}>{labels[i]}</span>
 </span>
}
async function save(format:'Excel'|'PDF',items:Item[],qty:number[]){
 const data=items.map(r=>[r.ref,r.name+'\n'+r.code,r.qty,r.price,stock(r),r.note,qty[r.ref-1]])
 if(format==='PDF'){
 const {jsPDF}=await import('jspdf')
 const {autoTable}=await import('jspdf-autotable')
 const doc=new jsPDF('landscape')
 autoTable(doc,{head:[heads],body:data})
 doc.save('plate-01.pdf')
 return
 }

 const {Workbook}=await import('exceljs')
 const book=new Workbook()
 const sheet=book.addWorksheet('Plate 01')
 sheet.addRows([heads,...data])
 sheet.columns.forEach((c,i)=>c.width=i===1?60:20)
 sheet.getColumn(2).alignment={wrapText:true}
 const blob=new Blob([await book.xlsx.writeBuffer()])
 const a=document.createElement('a')
 a.href=URL.createObjectURL(blob);a.download='plate-01.xlsx';a.click()
 setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
type Props={category:string,initialRef?:number,plate:{name:string,n:number,image:string},total:number,navigate:(n:number)=>void,index:()=>void,search:()=>void,stars:string[],star:(s:string)=>void,add:(items:string[])=>void}
export default function Detail({category,initialRef,plate,total,navigate,index,search,stars,star,add}:Props){
 const intake=plate.image==='/plate-1.png'
 const num=String(plate.n).padStart(2,'0')
 const name=intake?'Air Filter and Air Intake Manifold':plate.name
 const title='Plate '+num+' • '+name+' (10kVA Plate-'+plate.n+')'
 const [q,query]=useState('')
 const [filter,setFilter]=useState('All items')
 const [selected,set]=useState<number[]>(initialRef?[initialRef]:[])
 const [focused,focus]=useState(initialRef)
 const active=focused && selected.includes(focused)?focused:selected.at(-1)
 const [qty,quantity]=useState<number[]>(parts.map(()=>0))
 const [zoom,scale]=useState(1)
 const [offset,move]=useState([0,0])
 const [snipping,snip]=useState(false)
 const [pan,togglePan]=useState(false)
 const [pins,togglePins]=useState(true)
 const [exporting,setExporting]=useState(false)
 const [failure,setFailure]=useState(false)
 const menu=useRef<HTMLDetailsElement>(null)
 async function download(format:'Excel'|'PDF'){
  if(menu.current)menu.current.open=false
  setFailure(false)
  setExporting(true)
  try{await save(format,visible,qty)}catch{setFailure(true)}finally{setExporting(false)}
 }
 const dialog=useRef<HTMLDialogElement>(null)
 const drawer=useRef<HTMLDialogElement>(null)
 const [part,inspect]=useState<Item>()
 const [copyStatus,setCopyStatus]=useState('')
 const replacement=replacements.find(entry=>entry[2]===part?.code)
 const models=part?.ref===3?applicableModels:applicableModels.slice(0,1)
 useEffect(()=>{
  if(part)drawer.current?.showModal()
 },[part])
 async function copyCode(code:string){
  try{await navigator.clipboard.writeText(code);setCopyStatus('Copied')}
  catch{setCopyStatus('Select the number to copy manually')}
 }
 const viewer=useRef<HTMLDivElement>(null)
 const drag=useRef([0,0])
 const [preview,setPreview]=useState<Item>()
 const hideTimer=useRef<number | undefined>(undefined)
 useEffect(()=>()=>window.clearTimeout(hideTimer.current),[])
 function showPreview(part:Item){
  window.clearTimeout(hideTimer.current)
  setPreview(part)
 }
 function hidePreview(){
  window.clearTimeout(hideTimer.current)
  hideTimer.current=window.setTimeout(()=>setPreview(undefined),350)
 }
 const highlighted=(ref:number)=>selected.includes(ref)||preview?.ref===ref
 const item=parts.find(r=>r.ref===active)
 const card=preview??item
 const picked=parts.filter(r=>selected.includes(r.ref))
 const visible=(filter==='Selected'?picked:filter==='All items'?parts:parts.filter(r=>stock(r)===filter)).filter(r=>[r.ref,r.name,r.code,r.note].join(' ').toLowerCase().includes(q.trim().toLowerCase()))
 const scroller=useRef<HTMLDivElement>(null)
 const limit=7
 const firstRefs=visible.slice(0,limit).map(r=>r.ref).join(',')
 useLayoutEffect(()=>{
  const box=scroller.current
  if(!box)return
  box.scrollTop=0
  if(visible.length<=limit){
   box.style.removeProperty('max-height')
   return
  }
  const table=box.querySelector('table')!
  const firstRows=Array.from(table.tBodies[0].rows).slice(0,limit)
  // Measure wrapped rows as well as the sticky header at each viewport size.
  const measure=()=>{
   const height=firstRows[limit-1].getBoundingClientRect().bottom-table.getBoundingClientRect().top
   box.style.maxHeight=Math.ceil(height)+'px'
  }
  measure()
  const observer=new ResizeObserver(measure)
  observer.observe(table)
  firstRows.forEach(row=>observer.observe(row))
  return ()=>observer.disconnect()
 },[firstRefs,visible.length,q,filter,intake])
 const [jump,setJump]=useState<{ref:number}>()
 function locatePart(r:Item){
  showPreview(r)
  if(!visible.includes(r)){
   query('')
   setFilter('All items')
  }
  setJump({ref:r.ref})
 }
 useLayoutEffect(()=>{
  const box=scroller.current
  if(!box||!jump)return
  const row=box.querySelector<HTMLTableRowElement>('tr[data-ref="'+jump.ref+'"]')
  if(!row)return
  const behavior=matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'
  const bounds=box.getBoundingClientRect()
  if(bounds.top<0||bounds.bottom>window.innerHeight||matchMedia('(max-width:1150px)').matches){
   row.scrollIntoView({block:'center',behavior})
  }else{
   const header=box.querySelector('thead')!.offsetHeight
   const top=row.getBoundingClientRect().top-box.getBoundingClientRect().top+box.scrollTop
   box.scrollTo({top:top-(box.clientHeight+header-row.offsetHeight)/2,behavior})
  }
  const timer=setTimeout(()=>setJump(undefined),3000)
  return ()=>clearTimeout(timer)
 },[jump])
 const checked=visible.length>0&&visible.every(r=>selected.includes(r.ref))
 const key=(r:Item)=>r.code+' · '+r.note
 const canOrder=(r:Item)=>qty[r.ref-1]>0 && qty[r.ref-1]<=r.qty
 const order=(list:Item[])=>{
  const lines=list.filter(canOrder)
  if(lines.length)add(lines.map(r=>key(r)+' × '+qty[r.ref-1]))
 }
 function reset(){snip(false);move([0,0]);scale(1);togglePan(false)}
 function stepper(r:Item){
 const value=qty[r.ref-1]
 function change(d:number){
  quantity(qty.map((n,i)=>i===r.ref-1?Math.max(0,value+d):n))
 }
 return <span className="orderControl">
  <span className="step"><button aria-label={'Decrease '+r.ref} disabled={value<=0} onClick={()=>change(-1)}>−</button>{value}<IncreaseQty label={"Increase "+r.ref} value={value} max={r.qty} increase={()=>change(1)}>+</IncreaseQty></span>
 </span>
 }
 const all=<input type="checkbox" aria-label="Select all visible parts" checked={checked} onChange={()=>set(checked?selected.filter(n=>!visible.some(r=>r.ref===n)):[...new Set([...selected,...visible.map(r=>r.ref)])])}/>
 const amount=money(picked.reduce((sum,r)=>sum+r.price*qty[r.ref-1],0))
 const count=picked.length+' Item'+(picked.length===1?'':'s')
 function favorite(id:string,label='',subject=''){
  const saved=stars.includes(id)
  const action=saved?'Remove'+subject+' from Favorites':'Add'+subject+' to Favorites'
  return <button className="fav" aria-label={label? action:action+' · '+id} aria-pressed={saved} title={action} onClick={e=>{e.stopPropagation();star(id)}}><Star fill={saved?'currentColor':'none'}/>{label&&action}</button>
 }
 const buy=<button className="primary" disabled={!picked.some(canOrder)} onClick={()=>order(picked)}><ShoppingCart/>Add Selected to Cart{picked.length>0&&' ('+picked.length+')'}</button>

 return <div className="detail" role="main">
 <div className="trail"><button onClick={search}>Home</button>　/　<button onClick={search}>Parts Search</button>　/　
 <span className="longTrail">{category}　/　{category==="APB Diesel Generator"?"CPCB-II • 10kVA Genset":"APB demo"}　/　</span>
 <button onClick={index}><span className="longTrail">G-12-II · Pictorial Index</span><span className="shortTrail">10kVA Genset</span></button>　/　Plate {num}<span className="longTrail">: {name}</span></div>
 <div className="dtitle"><h1>{title}</h1>{favorite(plate.name,'plate',' Plate')}</div>
 <div className="dtools">
 {intake&&<label><Search/><input type="search" placeholder="Filter parts in this plate..." value={q} onChange={e=>query(e.target.value)}/></label>}
 <button className="manual" onClick={()=>{dialog.current?.showModal()}}><Download/>Service Manual</button>
 <a href={'mailto:?subject='+encodeURIComponent(title)+'&body='+encodeURIComponent('APB 10kVA Genset • G-12-II\n'+title)}><Mail/>Email Plate</a>
 <div className="plateNav"><button disabled={plate.n===1} onClick={()=>navigate(plate.n-1)}><ChevronLeft/>Previous Plate</button>Plate {plate.n} of {total}<button disabled={plate.n===total} onClick={()=>navigate(plate.n+1)}>Next Plate<ChevronRight/></button></div>
 </div>
 <div className="workbench">
 <div className="viewer" ref={viewer}>
 <div className="rowbar"><b className="compactTitle">Technical Diagram{intake&&' (Hotspots 1–'+parts.length+')'}</b>
 <div className="diagramZoom" role="group" aria-label="Diagram zoom">
  <button aria-label="Zoom out" disabled={zoom<=1} onClick={()=>{
   const ratio=(zoom-1.25)/(zoom-1)
   move(offset.map(value=>value*ratio))
   if(zoom===1.25)togglePan(false)
   scale(zoom-.25)
  }}><ZoomOut/></button>
  <output aria-label="Zoom level">{Math.round(zoom*100)}%</output>
  <button aria-label="Zoom in" disabled={zoom>=4} onClick={()=>scale(zoom+.25)}><ZoomIn/></button>
 </div>
 <button aria-label="Fullscreen" onClick={()=>document.fullscreenElement?document.exitFullscreen():viewer.current?.requestFullscreen()}><Maximize/></button>
 <button aria-label="Reset view" title="Reset view" onClick={reset}><RotateCw/><span>Reset</span></button>{intake&&<button aria-label="Toggle hotspots" title="Toggle hotspots" aria-pressed={pins} onClick={()=>{setPreview(undefined);togglePins(!pins)}}><Eye/><span>Toggle</span></button>}
 {(intake||plate.image)&&<button aria-label="Snip diagram" title={snipping?'Cancel snip':'Snip diagram'} aria-pressed={snipping} onClick={()=>{togglePan(false);setPreview(undefined);snip(!snipping)}}><Crop/></button>}
 {(intake||plate.image)&&<button aria-label="Pan / Move" title={zoom===1?'Zoom in to pan':'Pan / Move'} disabled={zoom===1} aria-pressed={pan}
  onClick={()=>{snip(false);setPreview(undefined);togglePan(!pan)}}><Move/></button>}
 <button className="closeFullscreen" aria-label="Close fullscreen" title="Close fullscreen" onClick={()=>document.exitFullscreen()}><X/></button></div>
 <div className="canvas" data-panning={pan}
  onPointerDown={e=>{
   if(!pan||!e.isPrimary||e.button!==0)return
   drag.current=[e.clientX-offset[0],e.clientY-offset[1]]
   e.currentTarget.setPointerCapture(e.pointerId)
  }}
  onPointerMove={e=>{
   if(!pan||!e.currentTarget.hasPointerCapture(e.pointerId))return
   const image=e.currentTarget.firstElementChild!
   const limit=(size:number,delta:number)=>{
    const edge=size*(zoom-1)/2
    return Math.max(-edge,Math.min(edge,delta))
   }
   move([limit(image.clientWidth,e.clientX-drag.current[0]),limit(image.clientHeight,e.clientY-drag.current[1])])
  }}>
 <div style={{transform:'translate('+offset[0]+'px,'+offset[1]+'px) scale('+zoom+')'}}>
 {intake?<svg viewBox="0 0 900 720" aria-label="Air intake assembly">
 <defs><clipPath id="drawing"><path d="M0 0H900V265H418V720H0Z"/></clipPath></defs>
 <image style={{filter:highlighted(3)?"none":"grayscale(1) contrast(1.4)"}} href="/intake.png" width="900" height="720" clipPath="url(#drawing)"/>
 {pins&&sampleParts.map(r=><g key={r.ref} pointerEvents="none" fill={highlighted(r.ref)?'#004497':'#526681'}>
  <line x1={r.x} y1={r.y} x2={r.targetX} y2={r.targetY} stroke={highlighted(r.ref)?'#004497':'#526681'} strokeWidth="1.4"/>
  <circle cx={r.targetX} cy={r.targetY} r="3.5"/>
 </g>)}
 {parts.map(r=><g key={r.ref} display={!pins&&'targetX' in r?'none':undefined} transform={'translate('+r.x+' '+r.y+')'} role="button" aria-label={'Reference '+r.ref} tabIndex={pins?0:-1} aria-hidden={!pins}
 onPointerEnter={e=>{if(e.pointerType!=='touch'&&!pan)showPreview(r)}} onPointerLeave={hidePreview}
 data-selected={selected.includes(r.ref)} onBlur={hidePreview} onClick={()=>locatePart(r)} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();locatePart(r)}}}>
 {pins&&preview?.ref===r.ref&&<circle pointerEvents="none" r="34" fill="#397fdc" opacity=".18"/>}
 <rect x="-19" y="-19" width="38" height="38" rx="7" stroke={pins?'#b5c3d5':'white'} fill={pins&&highlighted(r.ref)?(selected.includes(r.ref)?'#004497':'#2877bc'):'white'}/>
 {pins&&<text textAnchor="middle" y="8" fontSize={r.ref>=10?21:23} fill={highlighted(r.ref)?'white':'#18365d'}>{r.ref}</text>}</g>)}</svg>:plate.image?<img draggable={false} src={plate.image} alt={name}/>:<p>Illustration unavailable.</p>}
 </div>
 {snipping&&<DiagramSnip close={()=>snip(false)}/>}
 {!snipping&&!pan&&intake&&card&&pins&&<div className="callout" onPointerEnter={()=>window.clearTimeout(hideTimer.current)} onPointerLeave={hidePreview}>
  {favorite(key(card))}<b>REF {card.ref} • {card.code}</b>
  <p>{card.name}</p>
  <span data-stock={stock(card)}>{stock(card)} · {money(card.price)}</span>
  <div>Qty: {qty[card.ref-1]}<button className="primary" disabled={!canOrder(card)} onClick={()=>order([card])}><ShoppingCart/>Add to Cart</button></div>
 </div>}
 </div></div>
 {intake?<div className="bill">
 <div className="partLegend">{labels.map((_,i)=>badge(i,true))}</div>
 <div className="rowbar">
  <span>{picked.length} Selected</span>
  <span className="stockKey">In Stock</span><span className="stockKey out">Out of Stock</span>
  <div className="amountBar"><strong>TOTAL AMOUNT: {amount}</strong>{buy}</div>
  <details className="exportMenu" ref={menu}
   onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))e.currentTarget.open=false}}
   onKeyDown={e=>{if(e.key==='Escape'){e.currentTarget.open=false;e.currentTarget.querySelector('summary')?.focus()}}}>
   <summary><Download/>Export<ChevronDown/></summary>
   <div>
    <button disabled={!visible.length||exporting} onClick={()=>download('Excel')}><FileSpreadsheet/>Excel (.xlsx)</button>
    <button disabled={!visible.length||exporting} onClick={()=>download('PDF')}><FileText/>PDF (.pdf)</button>
   </div>
  </details>
  <select aria-label="Filter selection" value={filter} onChange={e=>setFilter(e.target.value)}>
   <option>All items</option><option>Selected</option><option>In Stock</option><option>Out of Stock</option>
  </select>
 </div>
 {failure&&<p role="alert">Export failed. Please try again.</p>}
 <div className="billScroll" ref={scroller}><table><thead><tr><th>{all}</th><th>Part</th><th>Qty</th><th>MRP (INR)</th><th>Order QTY</th><th>Action</th></tr></thead>
 <tbody>{visible.map(r=><tr key={r.ref} data-ref={r.ref} data-located={jump?.ref===r.ref} data-current={selected.includes(r.ref)}
 onPointerEnter={e=>{if(e.pointerType!=='touch')showPreview(r)}}
 onPointerLeave={hidePreview}>
 <td onClick={e=>e.stopPropagation()}><input aria-label={'Select reference '+r.ref} type="checkbox" checked={selected.includes(r.ref)} onChange={e=>{focus(r.ref);set(e.target.checked?[...selected,r.ref]:selected.filter(n=>n!==r.ref))}}/></td>
 <td className="billPart">
  <div className="partText"><b>{r.ref}</b><div>{r.name} {markers[r.ref-1].map(i=>i===5?badge(i):
   <button key={i} className="partTrigger" aria-haspopup="dialog" aria-label={labels[i]+' · Ref '+r.ref}
    onClick={e=>{e.stopPropagation();setCopyStatus('');inspect(r)}}>{badge(i)}</button>)}
   <span className="partCode">{r.code}</span></div></div>
 </td>
 <td data-field="Qty"><span className="stockQty" data-stock={stock(r)} title={stock(r)} aria-label={stock(r)+' · '+r.qty}>{r.qty}</span></td>
 <td data-field="MRP">{money(r.price)}</td>
 <td data-field="Order QTY" onClick={e=>e.stopPropagation()}>{stepper(r)}</td>
 <td><div className="partActions">{favorite(key(r))}<button className="primary" disabled={!canOrder(r)} aria-label={'Add reference '+r.ref+' to cart'} onClick={e=>{e.stopPropagation();order([r])}}><ShoppingCart/></button></div></td>
 </tr>)}</tbody></table></div>{!visible.length&&<p>No matching parts.</p>}</div>:
 <div className="unlisted"><b>{name}</b><p>Itemized parts data is unavailable for this plate.</p><button onClick={index}>Back to Pictorial Index</button></div>}
 </div>
 {intake&&item&&<div className="selection">
 <div><b>SELECTED PART:</b> Ref {active} · {item.code}<span>{item.name}</span></div>
 <div>MRP: <b>{money(item.price)}</b> Qty: {stepper(item)} Item Total: <b>{money(item.price*qty[item.ref-1])}</b></div>
 <div><strong>Total Selected: {count} ({amount})</strong><button className="primary" disabled={!canOrder(item)} onClick={()=>order([item])}><ShoppingCart/>Add to Cart</button>{favorite(key(item),'part')}</div>
 </div>}
 {part&&<dialog ref={drawer} className="partDrawer" aria-labelledby="partHeading" onClose={()=>inspect(undefined)}
  onClick={e=>{if(e.target===e.currentTarget&&e.clientX<e.currentTarget.getBoundingClientRect().left)drawer.current?.close()}}>
  <div className="drawerHead">
   <h3 id="partHeading">Part Details</h3><span className="drawerRef">REF {part.ref}</span>
   <button className="drawerClose" aria-label="Close part details" onClick={()=>drawer.current?.close()}><X/></button>
   <div className="drawerTags">{markers[part.ref-1].map(i=>badge(i,true))}</div>
  </div>
  <div className="drawerBody">
   <dl>
    <dt>Part No.</dt><dd>{part.code} <button aria-label="Copy part number" onClick={()=>copyCode(part.code)}>{copyStatus==='Copied'?<Check/>:<Copy/>}</button> <span role="status">{copyStatus}</span></dd>
    <dt>Part Description</dt><dd>{part.name.toUpperCase()}</dd>
    <dt>Status</dt><dd><span className="drawerStatus" data-stock={stock(part)}>● {stock(part)}</span></dd>
    <dt>Qty</dt><dd className="drawerQty">{part.qty}</dd>
    <dt>MRP</dt><dd className="drawerPrice">{money(part.price)}</dd>
   </dl>
   <h4>Applicable Models <span>({models.length})</span></h4>
   <div className="drawerModels">{models.map(m=><span key={m}>{m.replace(' (CPCB-II)','')}</span>)}</div>
   <h4>Remarks</h4>
   <div className="drawerNote">{part.ref===3?'Upgraded reinforced polymer housing with direct bolt-on fitment for the existing G40 bracket.':part.note}</div>
   {replacement&&<>
    <h4>Alternate Parts / Supersession</h4>
    <div className="drawerAlternate">{badge(0,true)}
     <div>Replaces Old Part: <s>{replacement[0]}</s> <span className="drawerStatus">{replacement[3]}</span></div>
    </div>
   </>}
   <h4>Part History <span>({part.ref===3?2:1})</span></h4>
   <ol>
    {part.ref===3&&<li><b>v2.4 · 12 Dec 2026</b>Supersession updated to {part.code}</li>}
    <li><b>v1.0 · 12 Dec 2010</b>Initial release in Plate 01</li>
   </ol>
  </div>
  <div className="drawerActions">
   <div className="drawerOrder">Order Qty{stepper(part)}</div>{favorite(key(part),'part')}
   <button className="primary" disabled={!canOrder(part)} onClick={()=>{drawer.current?.close();order([part])}}><ShoppingCart/>Add to Cart</button>
  </div>
 </dialog>}
 <dialog ref={dialog}><button aria-label="Close" onClick={()=>dialog.current?.close()}><X/></button><p>Service manual unavailable for G-12-II.</p></dialog>
 </div>
}

