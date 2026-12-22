import {useEffect,useRef,useState} from 'react'
import {createPortal} from 'react-dom'
import {ArrowRight,Minus,Plus,ShoppingCart,Trash2,X} from 'lucide-react'
import type {Line} from './cartData'
import './reorder.css'

const money=(v:number)=>v.toLocaleString('en-IN',{style:'currency',currency:'INR'})
type Props={lines:Line[],update:(lines:Line[])=>void,close:()=>void,view:()=>void}

export default function ReorderDrawer({lines,update,close,view}:Props){
 const panel=useRef<HTMLDialogElement>(null)
 const [confirm,setConfirm]=useState(false)
 const [preview,setPreview]=useState(false)
 useEffect(()=>{
  const dialog=panel.current!
  dialog.showModal()
  return ()=>dialog.close()
 },[])
 const count=lines.reduce((n,l)=>n+l.qty,0)
 const subtotal=lines.reduce((n,l)=>n+(l.price??0)*l.qty,0)
 const discount=subtotal*.1
 const gst=(subtotal-discount)*.18
 const quote=lines.some(l=>l.price===null)
 const total=quote?'Quote required':money(subtotal-discount+gst)
 function change(line:Line,qty:number){
  setConfirm(false)
  update(qty?lines.map(l=>l.key===line.key?{...l,qty}:l):lines.filter(l=>l.key!==line.key))
 }
 return createPortal(<dialog ref={panel} className="reorderDrawer" aria-label="Shopping Cart" onCancel={close}
  onClick={e=>{if(e.target===e.currentTarget&&e.clientX<e.currentTarget.getBoundingClientRect().left)close()}}>
  <div className="rdTop">
   <h2>Shopping Cart</h2><b>({count} {count===1?'Item':'Items'})</b>
   <button disabled={!count||preview} onClick={()=>{if(confirm)update([]);setConfirm(!confirm&&!!count)}}><Trash2/>{confirm?'Confirm clear':'Clear All'}</button>
   <button aria-label="Close cart" onClick={close}><X/></button>
  </div>
  <div className="rdLines" tabIndex={0} aria-label="Order parts">
   {preview?<p>Checkout Preview · {count} items · {total}. Demo checkout only. No order has been placed.</p>:
    !count?<p>Your cart is empty.</p>:lines.map(l=><div className="rdLine" key={l.key}>
     <strong>{l.code} · {l.name}</strong>
     <div className="rdInfo">Part No: {l.code}　·　Unit: {l.price===null?'Quote required':money(l.price)}　·　
      <span data-empty={l.stock===0}>● {l.stock===null?'Check availability':l.stock?'In Stock':'Out of Stock'}</span>
     </div>
     <div className="rdActions">
      <div className="rdQty">
       <button aria-label={'Decrease '+l.name} disabled={l.qty<=1} onClick={()=>change(l,l.qty-1)}><Minus/></button>
       <span>{l.qty}</span>
       <button aria-label={'Increase '+l.name} disabled={l.qty>=(l.stock??9999)} onClick={()=>change(l,l.qty+1)}><Plus/></button>
      </div>
      <strong>{l.price===null?'Quote required':money(l.qty*l.price)}</strong>
      <button aria-label={'Remove '+l.name} onClick={()=>change(l,0)}><Trash2/></button>
     </div>
    </div>)}
  </div>
  <div className="rdBottom">
   <div>Subtotal ({count} items)<span>{money(subtotal)}</span></div>
   <div>Dealer Discount (10%)<span>−{money(discount)}</span></div>
   <div>Estimated GST (18%)<span>{money(gst)}</span></div>
   <div className="rdTotal" aria-live="polite">Total Amount<span>{total}</span></div>
   <div className="rdButtons">
    <button disabled={!count||quote} onClick={()=>{setConfirm(false);setPreview(!preview)}}><ShoppingCart/>{preview?'Back to Cart':'Proceed to Checkout'}<ArrowRight/></button>
    <button onClick={view}>View Full Cart</button>
   </div>
   <small>Authorized Dealer DL-4209 · Eligible for Trade Credit</small>
  </div>
 </dialog>,document.body)
}
