import {useLayoutEffect,useRef,useState} from 'react'
import {Check,Settings,Trash2,Download,Search,Package,FileText,Bell,ShoppingCart,X,Truck} from 'lucide-react'
import './notifications.css'

const filters=['All','Unread','Orders']
const shipment='Order #ORD-2026-4019 Dispatched: Plate 01 — Air Filter & Intake Manifold'
const dispatchInfo='14 parts dispatched via Gati Logistics Docket #GAT-88192031. Est. arrival Dec 21.'
const seed=[
 ['Orders','Shipment Dispatched','Order #ORD-2026-4019 Shipped • Plate 01 Air Filter Assembly parts','2 mins ago'],
 ['Orders','Invoice Generated','Invoice #INV-88210 issued for Order #ORD-2026-3984 (₹22,758.66)','4 hrs ago'],
 ['Orders','Delivered','Order #ORD-2026-3891 delivered to North Zone Service Center','Yesterday'],
 ['Reports','Dealer Report','Monthly Dealer Performance Analytics available for DL-4209','3 days ago'],
 ...Array.from({length:9},(_,i)=>['Orders','Delivered','Order #ORD-2026-'+(3870-i)+' delivered to North Zone Service Center']),
 ...['November order summary','North Zone inventory report','Quarterly sales report','Dealer dispatch summary'].map(p=>['Reports','Dealer Report',p])
]
export function initialAlerts(){
 return seed.map(([group,type,title,age],i)=>({id:'NOTIF-2026-'+(7814-i),group,type,title,age:age??(i-2)+' days ago',read:i>=3,i}))
}
type Alerts=ReturnType<typeof initialAlerts>
function exportLog(alerts:Alerts){
 const csv=['ID,Category,Title,Received,Status',...alerts.map(a=>[a.id,a.type,a.title,a.age,a.read?'Read':'Unread'].map(s=>'"'+s+'"').join(','))].join('\r\n')
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob(['\uFEFF'+csv],{type:'text/csv'}))
 a.download='notifications.csv';a.click()
 setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
export default function Notifications({viewOrder,alerts,update,back,diagram,reorder}:{viewOrder:()=>void,alerts:Alerts,update:(data:Alerts)=>void,back:()=>void,diagram:(ref:number)=>void,reorder:()=>void}){
 const unread=alerts.filter(a=>!a.read).length
 const [tab,setTab]=useState(unread?'Unread':'All')
 const [query,search]=useState('')
 const [active,select]=useState(0)
 const [mode,setMode]=useState('')
 const dialog=useRef<HTMLDialogElement>(null)
 const panel=useRef<HTMLDivElement>(null)
 const byTab=(key:string)=>alerts.filter(a=>key==='All'||(key==='Unread'?!a.read:a.group===key))
 const visible=byTab(tab).filter(a=>[a.id,a.title,a.group,a.type,a.i===0?shipment+' '+dispatchInfo+' P21109060047':''].join(' ').toLowerCase().includes(query.trim().toLowerCase()))
 const list=useRef<HTMLDivElement>(null)
 useLayoutEffect(()=>{
  const el=list.current
  if(!el)return
  el.scrollTop=0
  if(tab!=='All'||visible.length<=6){
   el.style.removeProperty('max-height')
   return
  }
  // Measure wrapped titles so the sixth alert is fully visible at any width.
  const firstSix=Array.from(el.children).slice(0,6)
  const measure=()=>{
   const height=firstSix.reduce((sum,row)=>sum+row.getBoundingClientRect().height,0)
   el.style.maxHeight=Math.ceil(height+el.offsetHeight-el.clientHeight)+'px'
  }
  const observer=new ResizeObserver(measure)
  firstSix.forEach(row=>observer.observe(row))
  measure()
  return ()=>observer.disconnect()
 },[tab,query,visible.length])
 const selected=visible.find(a=>a.i===active)??visible[0]
 const shipped=selected?.i===0
 function open(title:string){setMode(title);dialog.current?.showModal()}
 function markAll(){update(alerts.map(a=>({...a,read:true})));setTab('All')}

 return <div className="notifications" role="main">
 <div className="npath"><button onClick={back}>Home</button>　/　<button onClick={back}>Parts Search</button>　/　Notification Center</div>
 <div className="nhead"><h1>Notification Center</h1><span>{unread} Unread • {alerts.length} Total Alerts</span>
 <button disabled={!unread} onClick={markAll}><Check/>Mark All as Read</button>
 <button className="nwide" onClick={()=>open('Clear Read Alerts')}><Trash2/>Clear Read Alerts</button>
 <button onClick={()=>exportLog(alerts)}><Download/>Export Log</button></div>
 <div className="nlayout">
 <div className="nleft">
 <h3>Notifications List</h3>
 <div className="ncontrols">
 <div className="ntabs">{filters.map(k=><button key={k} aria-pressed={tab===k} onClick={()=>{setTab(k);select(-1)}}>{k} ({byTab(k).length})</button>)}</div>
 <label><Search/><input type="search" aria-label="Search notifications" placeholder="Search notifications, orders, part numbers..." value={query} onChange={e=>search(e.target.value)}/></label></div>
 <div ref={list} className="nlist" data-all={tab==="All"}>{visible.map(a=>{
 const Icon=[Package,FileText,Check][a.i]??Bell
 return <button key={a.id} data-kind={a.type} aria-pressed={a===selected} onClick={()=>{select(a.i);if(matchMedia('(max-width:900px)').matches)panel.current?.scrollIntoView({block:'start'})}}>
 <i data-read={a.read}/><Icon/><span><span className="nmeta"><em>{a.i===0&&<Truck/>}{a.type}</em>{a.age}</span>
 <b>{a.title}</b>{a.i===0&&<small>{dispatchInfo}</small>}</span></button>
 })}{!visible.length&&<p>No matching notifications.</p>}</div></div>
 {selected&&<div ref={panel} className="nright">
 <h3>Selected Notification & Part Detail</h3>
 <div className="nbody">
 <div className="ninfo">{selected.id}</div>
 <h2>{shipped?shipment:selected.title}</h2>
 {shipped&&<>
 <h4 className="nwide">Primary Component in Shipment</h4>
 <div className="npart"><img src="/air-cleaner.png" alt="Engine air cleaner"/><div>
 <b>P21109060047 • CLEANER ASSEMBLY PLASTIC ENGINE AIR (DRY TYPE 6 CU. M/Min)</b>
 <p>APB Diesel Generator • 10kVA Genset • G-12-II (CPCB-II)</p>
 <p>Plate 01, Item Ref #3　•　Qty: 1　•　MRP: ₹12,450.00</p>
 <p>+ 13 Mounting Components (Plate 01 BOM)</p></div></div>
 <div className="nshipping">
 <p>Total Value: <b>₹22,758.66</b></p> <span>(Invoice #INV-88214)</span></div></>}
 <div className="nactions">
 {shipped&&<button onClick={()=>diagram(3)}><Settings/>View Diagram</button>}
 {shipped&&<><button onClick={viewOrder}><FileText/>View Order</button><button onClick={reorder}><ShoppingCart/>Reorder Plate</button></>}
 </div></div></div>}
 </div>
 <div className="nmobile"><button onClick={()=>open('Clear Read Alerts')}>Clear Read Alerts</button></div>
 <dialog ref={dialog}><button aria-label="Close" onClick={()=>dialog.current?.close()}><X/></button><b>{mode}</b>
 {mode==='Clear Read Alerts'&&<><p>Remove {alerts.length-unread} read alerts?</p><button onClick={()=>{update(alerts.filter(a=>!a.read));dialog.current?.close()}}>Confirm</button></>}

 </dialog>
 </div>
}
