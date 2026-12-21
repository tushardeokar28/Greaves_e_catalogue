import {useRef,useState} from 'react'
import {Plus,Save,FolderOpen,Trash2,FileSpreadsheet,Upload,Search,ChevronLeft,ChevronRight,Share2,Heart,ArrowRight,X} from 'lucide-react'
import {merge,type Line} from './cartData'
import './cart.css'

const storage='greaves.DL-4209.carts'
const money=(v:number|null)=>v===null?'Quote required':v.toLocaleString('en-IN',{style:'currency',currency:'INR'})
const total=(l:Line)=>l.price===null?null:l.qty*l.price
const headers=['Sr.','Part No.','Part Name','Qty','MOQ','Stock','Sales Area','MRP (INR)','Total (INR)']
async function excel(lines:Line[]){
 const {Workbook}=await import('exceljs')
 const book=new Workbook()
 const sheet=book.addWorksheet('Order List')
 sheet.addRows([headers,...lines.map((l,i)=>[i+1,l.code,l.name,l.qty,0,l.stock,'APBFEB',l.price,total(l)])])
 sheet.columns.forEach((c,i)=>c.width=i===2?40:18)
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([await book.xlsx.writeBuffer()]))
 a.download='Shopping-Cart.xlsx';a.click()
 setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
type Props={lines:Line[],update:(l:Line[])=>void,stars:string[],star:(s:string)=>void,view:(l:Line)=>void,back:()=>void}
export default function Cart({lines,update,stars,star,view,back}:Props){
 const [code,setCode]=useState('')
 const [qty,setQty]=useState(1)
 const [query,search]=useState('')
 const [active,focus]=useState<string>()
 const [selected,select]=useState<string[]>([])
 const [size,limit]=useState(100)
 const [page,go]=useState(0)
 const [error,warn]=useState('')
 const [dialog,setDialog]=useState('')
 const [saved,store]=useState<{name:string,items:Line[]}[]>(()=>JSON.parse(localStorage.getItem(storage)||'[]'))
 const [name,rename]=useState('')
 const modal=useRef<HTMLDialogElement>(null)
 const file=useRef<HTMLInputElement>(null)
 const found=lines.filter(l=>(l.code+' '+l.name).toLowerCase().includes(query.trim().toLowerCase()))
 const pages=Math.max(1,Math.ceil(found.length/size))
 const current=Math.min(page,pages-1)
 const start=current*size
 const slice=found.slice(start,start+size)
 const part=lines.find(l=>l.key===active)
 const count=lines.reduce((sum,l)=>sum+l.qty,0)
 const subtotal=lines.reduce((sum,l)=>sum+(total(l)??0),0)
 const discount=subtotal*.1
 const tax=(subtotal-discount)*.18
 const quote=lines.some(l=>l.price===null)
 const checked=slice.length>0&&slice.every(l=>selected.includes(l.key))
 function open(title:string){setDialog(title);modal.current?.showModal()}
 function replace(next:Line[]){
  update(next);focus(undefined);select([]);search('');go(0);warn('');setCode('');setQty(1);modal.current?.close()
 }
 function remove(key:string){
  update(lines.filter(l=>l.key!==key));select(selected.filter(k=>k!==key))
 }
 function insert(items:{key:string,qty:number}[]){
  try{
   if(!items.length)throw Error('No parts found.')
   const next=merge(lines,items)
   replace(next)
   const line=next.find(l=>l.code===items[0].key.trim().toUpperCase())
   if(line){go(Math.floor(next.indexOf(line)/size))}
  }catch(e){warn((e as Error).message)}
 }
 function step(n:number,set:(v:number)=>void,label:string,max=9999){
  return <div className="cstep"><button type="button" disabled={n<=1} aria-label={'Decrease '+label} onClick={()=>set(n-1)}>−</button>{n}<button type="button" disabled={n>=max} aria-label={'Increase '+label} onClick={()=>set(n+1)}>+</button></div>
 }
 const thumb=(l:Line)=>l.image?<img src={l.image} alt={l.name}/>:<span>—</span>
 const summary=[['Items Total',count+' items ('+lines.length+' parts)'],['Cart Subtotal',money(subtotal)],['Dealer Discount (10%)','−'+money(discount)],['GST / Tax (18%)',money(tax)],['Est. Final Total',quote?'Quote required':money(subtotal-discount+tax)]]
 return <div className="cartPage" role="main">
 <div className="ctrail"><button onClick={back}>Home</button>　/　<button onClick={back}>Parts Search</button>　/　Shopping Cart</div>
 <div className="ctitle"><h1>Shopping Cart & Order List</h1><span>{lines.length} Parts • {count} Total Items</span></div>
 <form className="cbox ctools" onSubmit={e=>{e.preventDefault();insert([{key:code,qty}])}}>
 <input aria-label="Part number" placeholder="Part No. (e.g. 165620)" value={code} onChange={e=>setCode(e.target.value)}/>
 {step(qty,setQty,'new quantity')}<button><Plus/>Add to Order</button>
 <button type="button" onClick={()=>open('Create New Cart')}><Plus/>Create New Cart</button>
 <button type="button" disabled={!lines.length} onClick={()=>open('Save Cart')}><Save/>Save Cart</button>
 <button type="button" onClick={()=>open('Load Cart')}><FolderOpen/>Load Cart ({saved.length})</button>
 <button type="button" className="danger" disabled={!lines.length} onClick={()=>open('Clear All')}><Trash2/>Clear All</button>
 <button type="button" disabled={!lines.length} onClick={()=>excel(lines)}><FileSpreadsheet/>Export Excel</button>
 <button type="button" title="CSV columns: Part No, Qty" onClick={()=>file.current?.click()}><Upload/>Bulk Upload CSV</button>
 <input hidden ref={file} type="file" accept=".csv" onChange={async e=>{
  const upload=e.target.files?.[0];e.target.value=''
  if(!upload)return
  const data=(await upload.text()).trim().split(/\r?\n/).map(s=>s.replaceAll('"','').split(','))
  if(/^part|^sku/i.test(data[0][0]))data.shift()
  insert(data.map(([key,n])=>({key,qty:Number(n)})))
 }}/>
 {error&&<div role="alert" className="danger">{error}</div>}
 </form>
 <div className="ccols"><div className="cbox orderList">
 <h3>Order List</h3>
 <div className="clinks"><b>Order Items ({lines.length} Unique Parts)</b><label><Search/><input type="search" placeholder="Search parts in cart..." value={query} onChange={e=>{search(e.target.value);go(0)}}/></label>
 <button disabled={!current} aria-label="Previous page" onClick={()=>go(current-1)}><ChevronLeft/></button>Page {current+1} of {pages}<button aria-label="Next page" disabled={current+1===pages} onClick={()=>go(current+1)}><ChevronRight/></button>
 <b>{found.length?start+1:0} to {start+slice.length} of {found.length}</b> Show <select aria-label="Rows per page" value={size} onChange={e=>{limit(+e.target.value);go(0)}}>{[5,10,25,50,100].map(n=><option key={n}>{n}</option>)}</select></div>
 <div className="cartScroll"><table>
 <thead><tr><th><input type="checkbox" aria-label="Select page" checked={checked} onChange={()=>select(checked?selected.filter(k=>!slice.some(l=>l.key===k)):[...new Set([...selected,...slice.map(l=>l.key)])])}/></th>
 {['Sr.','Part No.','Thumbnail',...headers.slice(2),'Actions'].map(h=><th key={h}>{h}</th>)}</tr></thead>
 <tbody>{slice.map((l,i)=><tr key={l.key} data-active={part===l} onClick={()=>focus(l.key)}>
 <td><input type="checkbox" aria-label={'Select '+l.name} checked={selected.includes(l.key)} onChange={()=>select(selected.includes(l.key)?selected.filter(k=>k!==l.key):[...selected,l.key])}/></td>
 <td>{start+i+1}</td><td>{l.code}</td><td>{thumb(l)}</td><td><button onClick={()=>focus(l.key)}>{l.name}</button></td>
 <td>{step(l.qty,v=>update(lines.map(x=>x===l?{...l,qty:v}:x)),l.name,l.stock??9999)}</td><td>0</td><td>{l.stock?l.stock+' (In Stock)':'On request'}</td><td>APBFEB</td><td>{money(l.price)}</td><td>{money(total(l))}</td>
 <td><button className="danger" aria-label={'Remove '+l.name} onClick={e=>{e.stopPropagation();remove(l.key)}}><Trash2/>{part===l&&'Remove'}</button></td></tr>)}</tbody>
 </table></div>
 {!slice.length&&<p>{lines.length?'No matching parts.':'Your cart is empty.'}</p>}
 <div className="ctotal"><b>Total</b>{lines.length} Parts　 {count} Items <b>Total MRP: {quote?'Quote required':money(subtotal)}</b></div>
 <p>* NOTE: PRICES ARE SUBJECT TO CHANGE. DEALER DISCOUNT APPLIED AT CHECKOUT.</p>
 {selected.length>1&&<button className="danger" onClick={()=>open('Remove Selected')}>Remove selected ({selected.length})</button>}
 </div>
 <div className="cright">
 {part&&<div className="cbox cdetail"><h3>Selected Part Detail</h3>
 <div className="cinfo">{thumb(part)}<div>Part No: {part.code}<h4>{part.name}</h4>
 <p>Equipment: APB Diesel Generator • G-12-II Genset • CPCB-II</p>
 {part.code==='165620'&&<p>Dimensions: M12 × 1.5, Grade 10.9 High-Tensile Steel</p>}
 <p>Availability: {part.stock?part.stock+' units available at North Hub':'On request'}</p><p>MOQ: 0 (No Minimum)</p></div></div>
 <div className="cprice"><span>Unit MRP: <b>{money(part.price)}</b></span><span>Cart Qty: <b>{part.qty}</b></span><span>Line Total: <b>{money(total(part))}</b></span></div>
 <div className="cbuttons"><button onClick={()=>view(part)}><Share2/>View Exploded Diagram</button><button onClick={()=>star(part.key)}><Heart fill={stars.includes(part.key)?'#073875':'none'}/>{stars.includes(part.key)?'Saved':'Save to Favorites'}</button><button className="danger" onClick={()=>remove(part.key)}><Trash2/>Remove from Cart</button></div></div>}
 <div className="cbox csummary"><h3>Order Summary</h3>
 {summary.map(([title,v])=><div key={title}>{title}<b>{v}</b></div>)}
 <button disabled={!count||quote} onClick={()=>open('Checkout Preview')}>Proceed to Checkout ({count} Items)<ArrowRight/></button></div>
 </div></div>
 <dialog ref={modal}><button aria-label="Close" onClick={()=>modal.current?.close()}><X/></button><h3>{dialog}</h3>
 {dialog==='Save Cart'?<form onSubmit={e=>{e.preventDefault();const next=[{name:name.trim(),items:lines},...saved];localStorage.setItem(storage,JSON.stringify(next));store(next);rename('');modal.current?.close()}}>
 <input placeholder="Cart name" value={name} onChange={e=>rename(e.target.value)}/><button disabled={!name.trim()||saved.some(s=>s.name===name.trim())}>Save</button></form>:
 dialog==='Load Cart'?<><p>{saved.length?'Choose a saved cart to replace your current list.':'No saved carts yet.'}</p>{saved.map(s=><button key={s.name} onClick={()=>replace(s.items)}>{s.name} ({s.items.length})</button>)}</>:
 dialog==='Checkout Preview'?<p>{count} items • {summary[4][1]}. Demo checkout only. No order has been placed.</p>:
 <><p>{dialog==='Remove Selected'?'Remove the selected parts?':'Clear the current list? Save it first to keep a copy.'}</p>
 <button onClick={()=>replace(dialog==='Remove Selected'?lines.filter(l=>!selected.includes(l.key)):[])}>Confirm</button></>}
 </dialog></div>
}
