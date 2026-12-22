import {useEffect,useRef,useState,type PointerEvent} from 'react'

type Point={x:number,y:number}
function rectangle(a:Point,b:Point){
 return {left:Math.min(a.x,b.x),top:Math.min(a.y,b.y),width:Math.abs(a.x-b.x),height:Math.abs(a.y-b.y)}
}

// Embed the raster layer so the SVG can be rendered as a standalone image.
async function renderDiagram(svg:SVGSVGElement){
 const copy=svg.cloneNode(true) as SVGSVGElement
 const layer=copy.querySelector('image')!
 const response=await fetch(layer.href.baseVal)
 if(!response.ok)throw new Error('Diagram unavailable')
 const blob=await response.blob()
 const reader=new FileReader()
 const data=await new Promise<string>((resolve,reject)=>{
  reader.onload=()=>resolve(String(reader.result))
  reader.onerror=()=>reject(reader.error)
  reader.readAsDataURL(blob)
 })
 layer.setAttribute('href',data)
 copy.setAttribute('width','900')
 copy.setAttribute('height','720')
 copy.setAttribute('font-family',getComputedStyle(svg).fontFamily)
 const image=new Image()
 image.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(new XMLSerializer().serializeToString(copy))
 await image.decode()
 return image
}

async function capture(layer:HTMLDivElement,area:ReturnType<typeof rectangle>){
 const diagram=layer.parentElement!.querySelector<SVGSVGElement|HTMLImageElement>('svg,img')!
 const bounds=diagram.getBoundingClientRect()
 const origin=layer.getBoundingClientRect()
 const canvas=document.createElement('canvas')
 const scale=Math.min(3,Math.max(1,window.devicePixelRatio),4096/Math.max(area.width,area.height))
 canvas.width=Math.round(area.width*scale)
 canvas.height=Math.round(area.height*scale)
 const ctx=canvas.getContext('2d')!
 ctx.fillStyle='white'
 ctx.fillRect(0,0,canvas.width,canvas.height)
 ctx.scale(scale,scale)
 const image=diagram instanceof SVGSVGElement?await renderDiagram(diagram):diagram
 ctx.drawImage(image,bounds.left-origin.left-area.left,bounds.top-origin.top-area.top,bounds.width,bounds.height)
 const link=document.createElement('a')
 link.download='exploded-diagram.png'
 link.href=canvas.toDataURL('image/png')
 link.click()
}

export default function DiagramSnip({close}:{close:()=>void}){
 const start=useRef<Point|null>(null)
 const [box,setBox]=useState<ReturnType<typeof rectangle>>()
 const [message,setMessage]=useState('Drag to save a PNG · Esc to cancel')
 useEffect(()=>{
  function escape(e:KeyboardEvent){if(e.key==='Escape')close()}
  window.addEventListener('keydown',escape)
  return ()=>window.removeEventListener('keydown',escape)
 },[close])
 function point(e:PointerEvent<HTMLDivElement>){
  const rect=e.currentTarget.getBoundingClientRect()
  return {x:Math.max(0,Math.min(rect.width,e.clientX-rect.left)),y:Math.max(0,Math.min(rect.height,e.clientY-rect.top))}
 }
 return <div className="diagramSnip"
  onPointerDown={e=>{
   if(!e.isPrimary||e.button!==0)return
   e.currentTarget.setPointerCapture(e.pointerId)
   start.current=point(e)
  }}
  onPointerMove={e=>{if(start.current&&e.isPrimary)setBox(rectangle(start.current,point(e)))}}
  onPointerCancel={close}
  onPointerUp={async e=>{
   if(!start.current||!e.isPrimary)return
   const area=rectangle(start.current,point(e))
   start.current=null
   setBox(undefined)
   if(area.width<4||area.height<4){setMessage('Drag a larger area to save');return}
   setMessage('Saving PNG…')
   try{await capture(e.currentTarget,area);close()}
   catch{setMessage('Could not save. Drag to retry.')}
  }}>
  {box?<div style={box}/>:<span role="status">{message}</span>}
 </div>
}
