import {useRef,useState} from 'react'
import {Search,Download,Settings,FileText,RefreshCw,Mail,ShoppingCart,X} from 'lucide-react'
import {components,type Line} from './cartData'
import {plates} from './Plates'
import {rows} from './Detail'
import type {Row,Cell} from 'exceljs'
import './orders.css'

const money=(v:number)=>v.toLocaleString('en-IN',{style:'currency',currency:'INR'})
const samples=[
 [4019,1082,1218,14,22758.66],[3964,1075,1212,5,14850],[3891,1031,1128,22,98620],
 [3715,1038,1118,3,6420],[3604,1014,1028,16,34950],[3512,993,1014,5,3120]
]
const intake=[3,1,4,5,7,2,6].map(ref=>components.find(c=>c.ref===ref)!)
const stock=[...intake,...components.filter(c=>!c.ref)]
const orders=Array.from({length:182},(_,i)=>{
 const [id,po,day,count,paid]=samples[i]??[3500-i,980-i,100*(10-Math.floor((i-6)/44))+Math.max(1,12-Math.floor(((i-6)%44)/4)),3+i%10,0]
 const date=new Date(2026,Math.floor(day/100)-1,day%100).toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'})
 const items=Array.from({length:count},(_,j)=>({...stock[((i?i*3:0)+j)%stock.length],qty:1}))
 const subtotal=items.reduce((sum,p)=>sum+(p.price??0)*p.qty,0)
 return {id:'ORD-2026-'+id,po:'PO-4209-'+String(po).padStart(4,'0'),date,day,items,subtotal,total:paid||subtotal,
 state:[0,6,7].includes(i)?'In Transit':i>=8&&i<13?'Processing':'Completed'}
})
type Order=typeof orders[number]
const storage='greaves.DL-4209.received'
async function invoice(o:Order){
 const [{jsPDF},{autoTable}]=await Promise.all([import('jspdf'),import('jspdf-autotable')])
 const doc=new jsPDF()
 doc.text('Demo invoice | '+o.id,14,18)
 doc.setFontSize(11).text(o.po+'  /  '+o.date+'  /  DL-4209',14,27)
 autoTable(doc,{startY:34,head:[['Part number','Description','Qty','Unit INR','Total INR']],body:o.items.map(p=>[p.code,p.name,p.qty,p.price??0,(p.price??0)*p.qty]),foot:[['','Order adjustments','','',(o.total-o.subtotal).toFixed(2)],['','Total INR','','',o.total.toFixed(2)]]})
 doc.save(o.id+'-invoice.pdf')
}
function heading(row:Row){
 row.height=26
 row.eachCell(cell=>{
  cell.fill={type:'pattern',pattern:'solid',fgColor:{argb:'FF073875'}}
  cell.font={bold:true,color:{argb:'FFFFFFFF'}}
  cell.alignment={vertical:'middle',indent:1}
 })
}
function workbookLink(cell:Cell,text:string,target:string){
 cell.value={formula:'HYPERLINK("#'+target+'","'+text+'")',result:text}
 cell.font={color:{argb:'FF004497'},underline:true,bold:true}
}
async function exportOrders(list:Order[]){
 const {Workbook}=await import('exceljs')
 const book=new Workbook()
 const currency='"₹"#,##0.00;[Red]-"₹"#,##0.00'
 const assemblies=plates(false)
 const sheet=book.addWorksheet('Orders',{views:[{state:'frozen',ySplit:1}]})
 sheet.columns=[23,21,20,18,12,22].map(width=>({width}))
 heading(sheet.addRow(['Order','PO','Placed','Status','Parts','Total INR']))
 sheet.autoFilter='A1:F'+(list.length+1)
 for(const o of list){
  const index=sheet.addRow([o.id,o.po,o.date,o.state,o.items.length,o.total])
  index.height=20
  index.getCell(6).numFmt=currency
  workbookLink(index.getCell(1),o.id,"'"+o.id+"'!A1")
  const tab=book.addWorksheet(o.id,{
   views:[{state:'frozen',ySplit:7}],
   pageSetup:{orientation:'landscape',fitToPage:true,fitToWidth:1,fitToHeight:0,printTitlesRow:'1:7'}
  })
  tab.columns=[8,20,30,42,32,11,10,17,19].map(width=>({width}))
  tab.mergeCells('A1:G1')
  tab.getCell('A1').value='GREAVES   /   Order '+o.id
  heading(tab.getRow(1))
  tab.mergeCells('H1:I1')
  workbookLink(tab.getCell('H1'),'Back to Orders',"'Orders'!A"+index.number)
  const shipping=o.id===orders[0].id
  const info=[
   ['Purchase order',o.po,'Dealer','DL-4209'],
   ['Placed',o.date,'Status',o.state],
   ['Equipment','APB Diesel Generator · 10kVA Genset · G-12-II (CPCB-II)','Parts',o.items.length],
   ['Dispatch',shipping?'Pune Hub · Docket #GAT-88192031':'—','Estimated arrival',shipping&&o.state==='In Transit'?'Dec 21, 2026 via Gati Air':'—']
  ]
  info.forEach((values,i)=>{
   const n=i+2
   tab.getRow(n).height=20
   for(const [j,col,end] of [[0,1,2],[1,3,4],[2,5,5],[3,6,9]]){
    if(col!==end)tab.mergeCells(n,col,n,end)
    const cell=tab.getCell(n,col)
    cell.value=values[j]
    if(j%2===0)cell.font={bold:true,color:{argb:'FF073875'}}
   }
  })
  const headers=tab.getRow(7)
  headers.values=['Sr.','Part No.','Part Name','Description','Plate / Assembly','Ref','Qty','Unit MRP','Line Total']
  heading(headers)
  for(const [i,p] of o.items.entries()){
   const assembly=assemblies.find(a=>a.n===p.n)
   const description=rows.find(r=>r.ref===p.ref)?.name??p.name
   const line=tab.addRow([i+1,p.code,p.name,description,String(p.n).padStart(2,'0')+' · '+(assembly?.name??''),p.ref??'—',p.qty,p.price??0,
    {formula:'ROUND(G'+(8+i)+'*H'+(8+i)+',2)',result:(p.price??0)*p.qty}])
   line.height=46
   line.eachCell(cell=>{
    cell.alignment={wrapText:true,vertical:'middle'}
    if(i%2===0)cell.fill={type:'pattern',pattern:'solid',fgColor:{argb:'FFF0F6FC'}}
   })
  }
  const n=8+o.items.length
  tab.autoFilter='A7:I'+(n-1)
  const totals=[
   ['Parts subtotal',{formula:'ROUND(SUM(I8:I'+(n-1)+'),2)',result:o.subtotal}],
   ['Order adjustments',Number((o.total-o.subtotal).toFixed(2))],
   ['Total payable (INR)',{formula:'ROUND(I'+n+'+I'+(n+1)+',2)',result:o.total}]
  ] as const
  totals.forEach(([label,value],i)=>{
   tab.mergeCells(n+i,6,n+i,8)
   tab.getCell(n+i,6).value=label
   tab.getCell(n+i,9).value=value
   tab.getRow(n+i).height=21
  })
  heading(tab.getRow(n+2))
  for(let i=8;i<=n+2;i++){
   tab.getCell(i,9).numFmt=currency
   if(i<n)tab.getCell(i,8).numFmt=currency
  }
 }
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([await book.xlsx.writeBuffer()],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}))
 a.download='Greaves-Orders.xlsx';a.click()
 setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
export default function Orders({back,add,view,reorder}:{reorder:(items:Line[])=>void,back:()=>void,add:(keys:string[])=>void,view:(line:Line)=>void}){
 const [received]=useState<string[]>(()=>JSON.parse(localStorage.getItem(storage)||'[]'))
 const [active,setActive]=useState('')
 const [row,inspect]=useState(0)
 const [q,search]=useState('')
 const [range,setRange]=useState(7)
 const [expanded,expand]=useState(false)
 const [limit,show]=useState(24)
 const [images,setImages]=useState(true)
 const [exporting,setExporting]=useState(false)
 const [exportError,setExportError]=useState(false)
 const modal=useRef<HTMLDialogElement>(null)
 const detail=useRef<HTMLDivElement>(null)
 const list=useRef<HTMLDivElement>(null)
 const visible=orders.map(o=>received.includes(o.id)?{...o,state:'Completed'}:o).filter(o=>o.day>=range*100&&[o.id,o.po,...o.items.map(p=>p.code+' '+p.name)].join(' ').toLowerCase().includes(q.trim().replace(/^#/,'').toLowerCase()))
 const order=visible.find(o=>o.id===active)??visible[0]
 const part=order?.items[row]??order?.items[0]
 function reset(){setActive('');inspect(0);expand(false);show(24);list.current?.scrollTo(0,0)}
 const count=<div className="orderCount">Total Orders: {visible.length}</div>
 const pic=(p:Line)=>p.ref===3?'/order-air.png':p.image
 return <div className="orders" role="main">
 <div className="opath"><button onClick={back}>Home</button>　/　<button onClick={back}>Parts Search</button>　/　Order History</div>
 <div className="otop"><h1>Order History & Tracking</h1><span>{orders.length} Orders • Fiscal Year 2026</span>
 <label><Search/><input type="search" placeholder="Search by Order #, PO #, Part Number..." value={q} onChange={e=>{search(e.target.value);reset()}}/></label>
 <label>Date Range: <select value={range} onChange={e=>{setRange(+e.target.value);reset()}}><option value={7}>Last 6 Months (Jul – Dec 2026)</option><option value={10}>Oct – Dec 2026</option><option value={12}>Dec 2026</option></select></label>
 <button className="orderExport" disabled={!visible.length||exporting} onClick={async()=>{
  setExporting(true);setExportError(false)
  try{await exportOrders(visible)}catch{setExportError(true)}finally{setExporting(false)}
 }}><Download/>{exporting?'Preparing workbook…':'Export Detailed Order History (Excel)'}</button>
 <button onClick={()=>modal.current?.showModal()}><Settings/>Settings</button></div>
 {exportError&&<p role="alert">Could not export the order history. Please try again.</p>}
 {!order?<><p>No matching orders.</p>{count}</>:<div className="owork">
 <div className="oleft"><h3>Order History</h3>
 <div className="oinner">
 <div className="orecent" ref={list}>
 {visible.slice(0,limit).map(o=><button key={o.id} aria-pressed={o.id===order.id} onClick={()=>{
 setActive(o.id);inspect(0);expand(false)
 if(matchMedia('(max-width:1024px)').matches)detail.current?.scrollIntoView({block:'start'})
 }}>
 <span><b>Order #{o.id}</b> • {o.date}</span>
 <span>PO #: {o.po}　|　{o.items.length} Parts</span>
 <span><b>{money(o.total)}</b></span>
 {o.id===orders[0].id&&o.state==='In Transit'&&<small>Estimated arrival Dec 21, 2026 via Gati Air</small>}
 </button>)}
 {limit<visible.length&&<button onClick={()=>show(limit+24)}>Load more orders</button>}
 </div></div>{count}</div>
 <div className="oright" ref={detail}><h3>Order Details & Selected Part Inspection</h3>
 <div className="oinner">
 <div className="ometa"><b>Order #{order.id}</b><span>PO #: {order.po}　•　Placed: {order.date}　•　Dealer: DL-4209</span></div>
 <div className="oactions"><button onClick={()=>invoice(order)}><FileText/>Invoice (PDF)</button>
 <button onClick={()=>reorder(order.items)}><RefreshCw/>Reorder All ({order.items.length})</button>
 <a href={'mailto:?subject='+encodeURIComponent('Invoice for '+order.id)+'&body='+encodeURIComponent(order.po+' • '+order.date+' • '+money(order.total))}><Mail/>Email Invoice</a></div>
 <div className="opart"><b>SELECTED PART DETAIL</b> (Item {row+1} of {order.items.length})
 <div className="oproduct">{images&&<img src={pic(part)} alt={part.name}/>}<div>
 <b>{part.code}　•　{part.name.toUpperCase()}</b>
 <p>APB Diesel Generator • 10kVA Genset • G-12-II (CPCB-II)</p>
 <p>Plate {String(part.n).padStart(2,'0')}{part.ref&&' • Item Ref #'+part.ref}</p>
 <p>Qty Ordered: {part.qty}　|　Unit MRP: <b>{money(part.price??0)}</b>　|　Line Total: <b>{money((part.price??0)*part.qty)}</b></p>
 {order.id===orders[0].id&&<p>Pune Hub (Docket #GAT-88192031)</p>}
 <div className="opartActions"><button onClick={()=>add([part.key])}><ShoppingCart/>Reorder Part</button><button onClick={()=>view(part)}><Settings/>View in Parts Diagram</button></div>
 </div></div></div>
 <h4>Items in Order #{order.id} ({order.items.length} Parts)</h4>
 <div className="oitems" key={order.id} data-expanded={expanded}>
 <table><thead><tr><th>Sr.</th><th>Part No.</th>{images&&<th>Thumbnail</th>}<th>Part Name</th><th>Qty</th><th>Unit MRP</th><th>Line Total</th></tr></thead>
 <tbody>{order.items.map((p,i)=><tr key={p.key} onClick={()=>inspect(i)} data-active={i===row}>
 <td>{i+1}</td><td>{p.code}</td>{images&&<td className="othumb"><img alt="" src={pic(p)}/></td>}<td><button aria-pressed={i===row} onClick={()=>inspect(i)}>{p.name}</button></td>
 <td className="oqty">{p.qty}</td><td className="ounit">{money(p.price??0)}</td><td>{money((p.price??0)*p.qty)}</td></tr>)}</tbody></table>
 </div>
 {order.items.length>3&&<button className="omore" onClick={()=>expand(!expanded)}>{expanded?'Show fewer items':'+ '+(order.items.length-3)+' more items in this order'}</button>}
 </div>
 <div className="opay">TOTAL PAY: {money(order.total)}</div></div>
 </div>}
 <dialog ref={modal}><button aria-label="Close" onClick={()=>modal.current?.close()}><X/></button><b>Settings</b>
 <label><input type="checkbox" checked={images} onChange={e=>setImages(e.target.checked)}/> Show part images</label>
 </dialog></div>
}
