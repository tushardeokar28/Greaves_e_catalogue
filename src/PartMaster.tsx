import {IncreaseQty} from './IncreaseQty'
import {useRef,useState} from 'react'
import {useTable} from '@tanstack/react-table'
import {Download,ArrowRight,Tag,Search,RotateCw,Link2,ChevronLeft,ChevronRight,Star,ShoppingCart,Settings,Minus,Plus,ArrowUpDown} from 'lucide-react'
import {components,type Line} from './cartData'
import {records} from './PartSearch'
import {plates} from './Plates'
import {rows} from './Detail'
import './master.css'
import {replacements} from './replacements'

const money=(n:number)=>n.toLocaleString('en-IN',{style:'currency',currency:'INR'})
const assemblies=plates(false)
const intake=[1,4,3,5,7].map(ref=>components.find(p=>p.ref===ref)!)
const catalogue=[...intake,...components.filter(p=>!p.ref)].map((p,i)=>{
 const record=records.find(r=>r.cells[2]===p.code)
 const plate=assemblies[p.n-1]
 const name=rows.find(r=>r.ref===p.ref)?.name??p.name
 const group=String(p.n).padStart(2,'0')
 const fields=record?.values??['G-12-II','10kVA Genset',plate.type,group,name,'SN-'+(4200+i),'G122-'+(10000+i),p.ref?'Intake':'Hardware']
 const image=p.ref===3?'/master-air.png':p.ref===1?'/master-bracket.png':p.ref?'/master-clamp.png':p.image
 return {...p,old:"",legacy:"",fit:"",image,name,fields,plate:plate.name,group,emission:record?'—':'CPCB-II',available:p.stock===0||p.ref===4?0:10+(i%6)}
})
type Part=typeof catalogue[number]
const alternates=replacements.map(([old,legacy,code,fit])=>{
 const p=catalogue.find(item=>item.code===code)!
 const fields=p.fields.slice(0,7)
 fields[3]=fit
 fields[4]+=' '+legacy
 return {...p,old,legacy,fit,fields}
})
function Fit({value}:{value:string}){
 return <span className="fit" data-fit={value}>{value}</span>
}
async function exportAlternates(data:Part[]){
 const {Workbook}=await import('exceljs')
 const book=new Workbook()
 const sheet=book.addWorksheet('Demo replacements')
 sheet.addRow(['Old part','Old description','Alternate part','Description','Model','Fitment','Stock','MRP (INR)'])
 data.forEach(p=>sheet.addRow([p.old,p.legacy,p.code,p.name,p.fields[0],p.fit,p.available,p.price]))
 sheet.columns.forEach((column,i)=>column.width=[18,42,20,60,15,18,12,16][i])
 sheet.getRow(1).font={bold:true}
 const link=document.createElement('a')
 link.href=URL.createObjectURL(new Blob([await book.xlsx.writeBuffer()]))
 link.download='Alternate-Part-Master.xlsx'
 link.click()
 setTimeout(()=>URL.revokeObjectURL(link.href),30000)
}
const columns=['code','name','plate','price'].map(id=>({id,accessorFn:(row:Part)=>row[id as keyof Part]}))
const standardLabels=['Select Model','Variant','System','Group No.','Description (keyword)','Serial No.','Engine Number','Part Attribute']
const contains=(s:string,q:string)=>s.toLowerCase().includes(q.trim().toLowerCase())
const blank=Array(9).fill('') as string[]
type Props={alternate:boolean,back:()=>void,view:(part:Line)=>void,add:(items:string[])=>void,stars:string[],star:(key:string)=>void}

export default function PartMaster({alternate,back,view,add,stars,star}:Props){
 const inventory=alternate?alternates:catalogue
 const labels=alternate?standardLabels.slice(0,7).map((l,i)=>i===3?'Fitment Type':l):standardLabels
 const [form,edit]=useState(blank)
 const [suggesting,suggest]=useState(false)
 const [cursor,highlight]=useState(-1)
 const [filters,apply]=useState(blank)
 const [common,setCommon]=useState(false)
 const [page,setPage]=useState(0)
 const [limit,size]=useState(()=>matchMedia('(max-width:1150px)').matches?3:alternate?6:10)
 const [sort,order]=useState(0)
 const [active,inspect]=useState('')
 const [selected,check]=useState<string[]>([])
 const [amounts,setAmounts]=useState<Record<string,number>>({})
 const panel=useRef<HTMLDivElement>(null)
 const filtered=inventory.filter(p=>contains(p.old+' '+p.legacy+' '+p.code+' '+p.name+' '+p.key,filters[8])&&
   p.fields.every((v,i)=>contains(v,filters[i]))&&(!common||inventory.some(other=>other.fields[0]!==p.fields[0]&&other.name===p.name)))
 if(sort)filtered.sort((a,b)=>sort*a.code.localeCompare(b.code))
 const suggestions=filtered.flatMap(p=>{
  const current={code:p.code,name:p.name}
  if(!alternate)return [current]
  return [{code:p.old,name:p.legacy},current].filter(o=>contains(o.code+' '+o.name,form[8]))
 })
 const expanded=suggesting&&suggestions.length>0
 function updateSku(value:string,open:boolean){
  search([...form.slice(0,8),value])
  suggest(open);highlight(-1)
  document.getElementById('pm-skus')?.scrollTo(0,0)
 }
 const table=useTable({features:{},columns,data:filtered})
 const start=page*limit
 const items=table.getRowModel().rows.slice(start,start+limit).map(r=>r.original)
 const pages=Math.max(1,Math.ceil(filtered.length/limit))
 const current=items.find(p=>p.key===active)??items.find(p=>p.ref===3)??items[0]
 const all=items.length>0&&items.every(p=>selected.includes(p.key))
 function change(i:number,v:string){edit(form.map((x,j)=>j===i?v:x))}
 function search(values:string[],shared=false){
  suggest(false);edit(values);apply(values);setCommon(shared);setPage(0);inspect('');check([])
 }
 function toggleAll(){
  const other=selected.filter(k=>!items.some(p=>p.key===k))
  check(all?other:[...other,...items.map(p=>p.key)])
 }
 function choose(p:Part){
  inspect(p.key)
  if(matchMedia('(max-width:1024px)').matches)panel.current?.scrollIntoView({block:'start'})
 }
 function ordered(p:Part){return Math.min(Math.max(0,p.available),amounts[p.key]??0)}
 const chosen=inventory.filter(p=>selected.includes(p.key)&&ordered(p)>0)
 function buy(parts:Part[]){
  const lines=parts.filter(p=>ordered(p)>0)
  if(lines.length)add(lines.map(p=>p.key+' × '+ordered(p)))
 }
 function quantity(p:Part){
  const q=ordered(p)
  function update(delta:number){
   setAmounts({...amounts,[p.key]:Math.max(0,Math.min(p.available,q+delta))})
  }
  return <div className="orderControl" onClick={e=>e.stopPropagation()}><div className="pm-step">
   <button aria-label={'Decrease '+p.code} disabled={q<=0} onClick={()=>update(-1)}><Minus/></button>{q}
   <IncreaseQty label={"Increase "+p.code} value={q} max={p.available} increase={()=>update(1)}><Plus/></IncreaseQty>
  </div>
  </div>
 }
 const saved=current&&stars.includes(current.key)
 return <div className={alternate?"pm alternate":"pm"} role="main">
 <div className="pm-path"><button onClick={back}>Home</button>　/　<button onClick={back}>Parts Search</button>　/　{alternate?'Alternate Part Master':'Genset Part Master'}</div>
 <div className="pm-title"><h1>{alternate?'Genset Alternate Part Master':'Genset Part Master Directory'}</h1>
 ({inventory.length} {alternate?'Mapped Replacements':'Active Parts'} • Demo Catalogue)
 {alternate&&<button disabled={!filtered.length} onClick={()=>exportAlternates(filtered)}><Download/>Export <span>Alternate Master </span>(Excel)</button>}</div>
 <form onSubmit={e=>{e.preventDefault();search(form)}}>
 <div className="pm-fields">
 <div className="pm-query"><div className="pm-lookup"><label><Tag/><input type="search" aria-label="Part number or SKU" autoComplete="off" role="combobox" aria-autocomplete="list" aria-controls="pm-skus" aria-expanded={expanded} placeholder={alternate?'Enter Old or Alternate Part No. / SKU (e.g., P21109058801, P21109060047...)':'Enter Part Number or SKU (e.g., GR-4012290, 842011A...)'} value={form[8]} aria-activedescendant={expanded&&suggestions[cursor]?'pm-sku-'+cursor:undefined}
 onFocus={()=>suggest(true)} onClick={()=>suggest(true)} onBlur={()=>suggest(false)}
 onChange={e=>updateSku(e.target.value,true)}
 onKeyDown={e=>{
  if(e.key==='Escape'&&expanded){e.preventDefault();suggest(false);return}
  if(e.key==='Enter'&&expanded&&suggestions[cursor]){
   e.preventDefault();updateSku(suggestions[cursor].code,false);return
  }
  if(!suggestions.length||!['ArrowDown','ArrowUp'].includes(e.key))return
  e.preventDefault()
  const next=e.key==='ArrowDown'?(cursor+1)%suggestions.length:cursor<=0?suggestions.length-1:cursor-1
  suggest(true);highlight(next)
  requestAnimationFrame(()=>document.getElementById('pm-sku-'+next)?.scrollIntoView({block:'nearest'}))
 }}/></label>
 <ul id="pm-skus" role="listbox" aria-label="Part suggestions" hidden={!expanded}>
 {suggestions.map((part,i)=><li key={part.code+i} id={'pm-sku-'+i} role="option" aria-selected={cursor===i}
 onMouseDown={e=>e.preventDefault()} onClick={()=>updateSku(part.code,false)}>
 <b>{part.code}</b> {part.name}</li>)}
 </ul></div>
 <p>Start typing {alternate?'an old or alternate':'a'} part number to see suggestions.</p></div>
 {labels.map((label,i)=><label key={label}>{i<4&&<span>{i?label:'Equipment Context'}</span>}
 {(alternate?i<4:[0,1,2,7].includes(i))?<select aria-label={label} value={form[i]} onChange={e=>change(i,e.target.value)}>
 <option value="">{label}</option>{[...new Set(inventory.map(p=>p.fields[i]))].map(v=><option key={v}>{v}</option>)}</select>:
 <input aria-label={label} placeholder={label} value={form[i]} onChange={e=>change(i,e.target.value)}/>}</label>)}
 </div>
 <div className="pm-actions"><button className="primary"><Search/>{alternate?"Search Alternates":"Search Parts"}</button>
 <button type="button" onClick={()=>{search(blank);order(0)}}><RotateCw/>Reset Filters</button>
 {!alternate&&<button type="button" aria-pressed={common} title="Descriptions shared by multiple models" onClick={()=>search(form,!common)}><Link2/>Common Part Search</button>}</div>
 </form>
 <div className="pm-layout">
 <div className="pm-results">
 <div className="pm-bar"><b>{alternate?"Mapped Alternate Parts":"All Matching Parts"} ({filtered.length} Found)</b>
 <div className="pm-pages"><button disabled={!page} aria-label="Previous page" onClick={()=>setPage(page-1)}><ChevronLeft/></button>
 Page {page+1} of {pages}<button disabled={page+1>=pages} aria-label="Next page" onClick={()=>setPage(page+1)}><ChevronRight/></button></div>
 <select aria-label="Page size" value={limit} onChange={e=>{size(+e.target.value);setPage(0)}}>{(alternate?[3,6]:[3,5,10,20]).map(n=><option key={n} value={n}>Show {n}</option>)}</select>
 {alternate&&<label><input type="checkbox" checked={all} onChange={toggleAll}/> Select all</label>}
 {alternate&&selected.length>0&&<button className="primary" disabled={!chosen.length} onClick={()=>buy(chosen)}>Add selected ({chosen.length})</button>}</div>
 {common&&<p>Showing parts with matching descriptions across models.</p>}
 {!alternate&&<div className="pm-legend"><b aria-live="polite">{selected.length} Selected</b><span>In Stock</span><span>Out of Stock</span></div>}
 {alternate?<div className="am-list">
 <div className="am-row am-header"><input aria-label="Select page" type="checkbox" checked={all} onChange={toggleAll}/><span>Sr.</span><span>Old Part No. & Description</span><span>Alternate Part No. & Description</span><span>Fitment</span><span>Stock</span><span>MRP (INR)</span><span>Qty</span><span>Action</span></div>
 {items.map((p,i)=><div className="am-row" key={p.key} data-highlight={p.key===active||selected.includes(p.key)} onClick={()=>choose(p)}>
 <input type="checkbox" aria-label={'Select '+p.code} checked={selected.includes(p.key)} onClick={e=>e.stopPropagation()} onChange={e=>{inspect(p.key);check(e.target.checked?[...selected,p.key]:selected.filter(k=>k!==p.key))}}/>
 <span className="am-index">{start+i+1}</span>
 <div className="am-old"><div><s>{p.old}</s> {p.legacy}</div><ArrowRight/></div>
 <button className="am-part" onClick={e=>{e.stopPropagation();choose(p)}}><b>{p.code}</b> {p.name}</button>
 <Fit value={p.fit}/><span className="pm-stock" data-empty={p.available<=0}>{p.available>0?"In Stock ("+p.available+")":"Out of Stock"}</span><b>{money(p.price??0)}</b>
 {quantity(p)}<button className="am-add" disabled={!ordered(p)} onClick={e=>{e.stopPropagation();buy([p])}}><ShoppingCart/>Add</button>
 </div>)}</div>:<table><thead><tr><th aria-label="Selection"/>
 <th>Sr.</th><th>Engine Model</th><th>Emission</th><th>Plate / Assembly</th><th><button onClick={()=>{order(sort===1?-1:1);setPage(0)}}>Part <ArrowUpDown/></button></th>
 <th>Qty</th><th>MRP (INR)</th><th>Order Qty</th><th>Action</th></tr></thead>
 <tbody>{items.map((p,i)=><tr key={p.key} data-picked={selected.includes(p.key)} data-active={active===p.key} onClick={()=>choose(p)}>
 <td><input type="checkbox" aria-label={'Select '+p.code} checked={selected.includes(p.key)} onClick={e=>e.stopPropagation()} onChange={e=>{inspect(p.key);check(e.target.checked?[...selected,p.key]:selected.filter(k=>k!==p.key))}}/></td>
 <td>{start+i+1}</td><td>{p.fields[0]}</td><td>{p.emission}</td><td>Plate {p.group}: <span>{p.plate}</span></td>
 <td><button onClick={e=>{e.stopPropagation();choose(p)}} className="pm-part">{p.name}<small>{p.code}</small></button></td>
 <td><span className="pm-qty" data-empty={p.available<=0} title={p.available>0?'In Stock':'Out of Stock'}>{p.available}</span></td><td>{money(p.price??0)}</td>
 <td>{quantity(p)}</td><td><button className="pm-icon" aria-label="Add to Stock" disabled={!ordered(p)} onClick={e=>{e.stopPropagation();buy([p])}}><ShoppingCart/></button></td>
 <td className="pm-thumb"><img src={p.image} alt=""/></td></tr>)}</tbody></table>}
 <p role="status">{items.length?'Showing '+(start+1)+' – '+(start+items.length)+' of '+filtered.length+' Items　•　Page '+(page+1)+' of '+pages:'No matching parts. Try resetting the filters.'}</p>
 </div>
 {current&&<div className="pm-detail" ref={panel}>
 <div className="pm-head">{alternate?'SELECTED ALTERNATE PART':'SELECTED PART DETAIL'} (REF: Row #{start+items.indexOf(current)+1})
 <button className="pm-icon" aria-label={saved?'Remove from Favorites':'Add to Favorites'} aria-pressed={saved} onClick={()=>star(current.key)}><Star fill={saved?'#f4af21':'none'} color="#da9400"/></button></div>
 <div className="pm-body"><img src={current.image} alt={current.name}/>
 {alternate&&<div className="am-note"><b>Replaces Old Part: {current.old}</b> <Fit value={current.fit}/>
 <p>{current.ref===3?'Upgraded reinforced polymer housing, direct bolt-on fitment with existing G40 bracket.':current.legacy}</p></div>}
 <div>Part No: <b>{current.code}</b></div><h3>{current.name}</h3>
 {current.ref===3&&<p>Dry Type, 6 m³/min Capacity, Reinforced Composite Housing</p>}
 <p>Engine Compatibility: {current.fields[0]==='G-12-II'&&'APB Diesel Generator • '}{current.fields[1]} • {current.fields[0]} {current.emission!=='—'&&'('+current.emission+')'}</p>
 <div>Plate {current.group}: {current.plate} {current.ref&&'(Item #'+current.ref+')'}　<button onClick={()=>view(current)}><Settings/>View Plate & Diagram</button></div>
 {current.ref===3&&<p>Weight: 2.46 kg　|　Dimensions: Ø160 mm × 340 mm</p>}
 <div className="pm-stock" data-empty={current.available<=0}>{current.available>0?'In Stock: '+current.available:'Out of Stock'}</div>
 <div className="pm-cost"><div>Unit MRP <b>{money(current.price??0)}</b></div>{quantity(current)}
 <div>Line Total <b>{money((current.price??0)*ordered(current))}</b></div></div>
 <button className="primary" disabled={!ordered(current)} onClick={()=>buy([current])}><ShoppingCart/>Add to Cart</button></div></div>}
 </div></div>
}
