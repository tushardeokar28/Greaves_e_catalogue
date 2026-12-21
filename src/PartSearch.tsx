import {useState} from 'react'
import {useTable} from '@tanstack/react-table'
import {Search,Tag,X,ChevronUp,ChevronDown,Link2,RotateCw,FileSpreadsheet,FileText,LayoutGrid,Rows2,Plus} from 'lucide-react'
import './parts.css'

const headers=['S NO.','H/U','PART NO','DESCRIPTION','MODEL','VARIANTS','AGGREGATE','GROUP NO','ASSEMBLY NAME','START DATE','END DATE','QTY','PNC','S/NS','REMARKS','MRP (INR)']
const columns=headers.map((id,i)=>({id,accessorFn:(row:string[])=>row[i]}))
const flags=['Exclusive Parts Only','New Parts','Genuine Kits']
export const records=[
 ['AV-500','AVR Modules','G500','Diesel','Electrical','01','Regulator','New','4200'],
 ['GF-500','Fuel Filter Kits','G500','Diesel','Fuel','02','Filter','Kit','850'],
 ['GR-4012290','Alternators','G250','Genset','Electrical','01','Charging','Exclusive','12500'],
 ['GR-411','Gasket Kits','4G1111','Automotive','Engine','03','Cylinder Head','Kit','950'],
 ['TC-250','Turbochargers','G250','Genset','Engine','04','Air Intake','New','19750'],
 ['842011A','Fuel Filter Kits','G250','Genset','Fuel','02','Filter','Kit','780']
].map(([sku,name,model,variant,system,group,assembly,attr,price],i)=>({
 cells:[String(i+1),'EA',sku,name,model,variant,system,group,assembly,'2026-01-01','2027-12-31','1','P0'+i,'S',attr,price],
 values:[model,variant,system,group,name,'SN-100'+i,model+'-100'+i,attr],
 tags:[attr==='Exclusive',attr==='New',attr==='Kit']
}))
const fields=['Select Model','Variant','System','Group No.','Description (keyword)','Serial No.','Engine Number','Part Attribute']
const includes=(text:string,q='')=>text.toLowerCase().includes(q.trim().toLowerCase())
async function download(pdf:boolean,data:string[][]){
 if(pdf){
  const [{jsPDF},{autoTable}]=await Promise.all([import('jspdf'),import('jspdf-autotable')])
  const doc=new jsPDF('landscape')
  autoTable(doc,{head:[headers],body:data,styles:{fontSize:7}})
  doc.save('parts.pdf')
 }else{
  const {Workbook}=await import('exceljs')
  const book=new Workbook()
  const sheet=book.addWorksheet('Parts')
  sheet.addRows([headers,...data])
  sheet.columns.forEach(col=>col.width=19)
  const link=document.createElement('a')
  link.download='parts.xlsx'
  link.href=URL.createObjectURL(new Blob([await book.xlsx.writeBuffer()]))
  link.click()
  setTimeout(()=>URL.revokeObjectURL(link.href),30000)
 }
}
export default function PartSearch({add}:{add:(items:string[])=>void}){
 const [showColumns,setShowColumns]=useState(false)
 const [collapsed,collapse]=useState(false)
 const [sku,setSku]=useState('')
 const [filters,setFilters]=useState<Record<string,string>>({})
 const [applied,apply]=useState<typeof records|null>(null)
 const [cols,setCols]=useState<Record<number,string>>({})
 const [selected,select]=useState<string[]>([])
 const [compact,density]=useState(false)
 const [limit,size]=useState(100)
 const [page,go]=useState(0)
 function show(items:typeof records|null){
  apply(items);select([]);setCols({});go(0)
 }
 function reset(){setSku('');setFilters({});show(null)}
 function run(common=false){
  show(records.filter(r=>includes(r.cells[2],sku)
    && fields.every((k,i)=>includes(r.values[i],filters[k]))
    && flags.every((k,i)=>!filters[k]||r.tags[i])
    && (!common||records.some(o=>o.cells[3]===r.cells[3]&&o.cells[4]!==r.cells[4]))))
 }
 const data=(applied||[]).map(r=>r.cells).filter(row=>row.every((cell,i)=>includes(cell,cols[i])))
 const table=useTable({features:{},columns,data})
 const rows=table.getRowModel().rows.slice(page*limit,(page+1)*limit)
 const chosen=data.filter(row=>selected.includes(row[2]))
 const update=(key:string,value:string)=>setFilters({...filters,[key]:value})
 return <div className="parts">
 <form onSubmit={e=>{e.preventDefault();run()}}>
 <div className="partHead"><Search/>Search By Part <span>Advanced Filters Available</span>
 <button type="button" aria-expanded={!collapsed} onClick={()=>collapse(!collapsed)}>{collapsed?'Expand':'Collapse'} Panel {collapsed?<ChevronDown/>:<ChevronUp/>}</button></div>
 <div hidden={collapsed}>
 <div className="partBody">
 <div className="skuLine"><div className="sku"><Tag/><input id="lookup" aria-label="Part Number or SKU" placeholder="Enter Part Number or SKU (e.g., GR-4012290, 842011A...)" list="skus" value={sku} onChange={e=>setSku(e.target.value)}/>
 <datalist id="skus">{records.map(({cells:r})=><option key={r[2]} value={r[2]}>{r[3]}</option>)}</datalist>
 <button type="button" aria-label="Clear part number" onClick={()=>{setSku('');show(null)}}><X/></button></div>
 {flags.map(k=><label key={k}><input type="checkbox" checked={!!filters[k]} onChange={e=>update(k,e.target.checked?'yes':'')}/>{k}</label>)}</div>
 <small>Start typing a part number to see suggestions.</small>
 <div className="equipment">Equipment Context</div>
 <div className="partLayout"><div className="partFields">{fields.map((key,i)=>[0,1,2,7].includes(i)?
 <select key={key} aria-label={key} value={filters[key]||''} onChange={e=>update(key,e.target.value)}><option value="">{key}</option>{[...new Set(records.map(r=>r.values[i]))].map(v=><option key={v}>{v}</option>)}</select>:
 <input key={key} aria-label={key} placeholder={key} value={filters[key]||''} onChange={e=>update(key,e.target.value)}/>)}</div>
 <div className="partActions"><button><Search/>Search Parts</button><button type="button" onClick={reset}><RotateCw/>Reset Filters</button><button type="button" title="Find descriptions shared by multiple models" onClick={()=>run(true)}><Link2/>Common Part Search</button></div></div>
 </div></div></form>
 <div className="partBar">
 <button onClick={()=>download(false,data)}><FileSpreadsheet/>Export Excel</button>
 <button onClick={()=>download(true,data)}><FileText/>Export PDF</button>
 <div>{[LayoutGrid,Rows2].map((Icon,i)=><button key={i} aria-label={i?'Compact rows':'Standard rows'} aria-pressed={compact===!!i} onClick={()=>density(!!i)}><Icon/></button>)}</div>
 <label>Show: <select value={limit} onChange={e=>{size(+e.target.value);go(0)}}>{[5,10,25,50,100].map(n=><option key={n}>{n}</option>)}</select> per page</label>
 <span aria-live="polite">{data.length} items found</span>
 <button disabled={!chosen.length} onClick={()=>{add(chosen.map(row=>row[3]+' · '+row[2]));select([])}}><Plus/>Add To Order</button></div>
 <div className="partTable"><div className="scrollTable resultCards" data-filters={showColumns}><table className={compact?'dense':''}>
 <thead><tr><th><input type="checkbox" aria-label="Select all parts" checked={!!data.length&&chosen.length===data.length} onChange={e=>select(e.target.checked?data.map(row=>row[2]):[])}/><span className="cardOnly">Select all</span><button className="cardOnly" aria-expanded={showColumns} onClick={()=>setShowColumns(!showColumns)}>Column filters ({Object.values(cols).filter(Boolean).length})</button></th>
 {headers.map(h=><th key={h}>{h}</th>)}</tr>
 <tr><td/>{headers.map((h,i)=><td key={h} data-field={h}><label>{!cols[i]&&!h.includes('DATE')&&<Search/>}<input type={h.includes('DATE')?'date':'search'} aria-label={'Filter '+h} value={cols[i]||''} onChange={e=>{setCols({...cols,[i]:e.target.value});go(0)}}/></label></td>)}</tr></thead>
 <tbody>{rows.map(({original:r})=><tr key={r[2]}><td><input aria-label={'Select '+r[2]} type="checkbox" checked={selected.includes(r[2])} onChange={e=>select(e.target.checked?[...selected,r[2]]:selected.filter(x=>x!==r[2]))}/></td>{r.map((v,i)=><td key={i} data-field={headers[i]}>{v}</td>)}</tr>)}</tbody>
 </table></div>
 {!data.length&&<div className="partEmpty"><img src="/parts-empty.png" alt=""/>
 <b>{applied?'No matching parts':'Enter a Part Number or Apply Filters to Search'}</b>
 <p>Search directly by Greaves OEM part number, or filter by Model and System to locate genuine spares.</p>
 <h3>Frequently Searched Parts</h3>
 {records.slice(0,5).map(({cells:r})=><button key={r[2]} onClick={()=>{reset();updateRecommendation(r[3])}}>{r[3]}</button>)}</div>}
 {data.length>limit&&<div className="partBar"><button disabled={!page} onClick={()=>go(page-1)}>Previous</button>{page+1}<button disabled={(page+1)*limit>=data.length} onClick={()=>go(page+1)}>Next</button></div>}
 </div></div>
 function updateRecommendation(name:string){
  setFilters({[fields[4]]:name})
  show(records.filter(r=>r.cells[3]===name))
 }
}
