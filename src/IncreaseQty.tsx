import {useLayoutEffect,useRef,useState,type ReactNode} from 'react'
import './quantityLimit.css'

export function IncreaseQty({label,value,max,increase,children}:{
 label:string,value:number,max:number,increase:()=>void,children:ReactNode
}){
 const [attempt,warn]=useState(0)
 const tip=useRef<HTMLElement>(null)
 const visible=attempt>0 && value>=max
 useLayoutEffect(()=>{
  if(!visible){warn(0);return}
  const box=tip.current!
  const control=box.parentElement!
  const dismiss=()=>warn(0)
  const escape=(e:KeyboardEvent)=>{if(e.key==='Escape')dismiss()}
  box.showPopover()
  const rect=control.getBoundingClientRect()
  const center=rect.left+rect.width/2
  const left=Math.max(8,Math.min(center-box.offsetWidth/2,document.documentElement.clientWidth-box.offsetWidth-8))
  const below=rect.bottom+box.offsetHeight+12<=window.innerHeight || rect.top<box.offsetHeight+12
  box.style.left=left+'px'
  box.style.top=(below?rect.bottom+8:rect.top-box.offsetHeight-8)+'px'
  box.style.setProperty('--arrow',center-left+'px')
  box.dataset.below=String(below)
  const timer=setTimeout(dismiss,3000)
  window.addEventListener('scroll',dismiss,true)
  window.addEventListener('resize',dismiss)
  window.addEventListener('keydown',escape)
  return ()=>{
   clearTimeout(timer)
   window.removeEventListener('scroll',dismiss,true)
   window.removeEventListener('resize',dismiss)
   window.removeEventListener('keydown',escape)
  }
 },[attempt,visible])
 return <>
  <button disabled={max<=0} aria-label={label} onBlur={()=>warn(0)} onClick={()=>value>=max?warn(n=>n+1):increase()}>{children}</button>
  {visible&&<small ref={tip} popover="manual" className="qtyWarning" role="alert">{max>0?'Order Qty cannot exceed '+max+'.':'Out of stock.'}</small>}
 </>
}
