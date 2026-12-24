import {records} from './PartSearch'
import {rows,sampleParts,plates,frameSamples} from './plateData'

export type Line={key:string,code:string,name:string,price:number|null,stock:number|null,qty:number,image:string,n:number,ref?:number,frame?:boolean}
const hardware:[string,string,number,number,number,number][]=[
 ['165620','Cylinder Head Nut',35,180,1,6],
 ['163721','Spring Washer',12,450,1,6],
 ['163816','Cylinder Base Stud Spring Washer',24,120,2,5],
 ['162834','Tanks Straps Bolt Nut',45,85,2,8],
 ['167784','Screw Throttle Stop (Metric)',110,60,1,9],
 ['161285','Spring Throttle Stop Screw',95,95,1,9],
 ['150643','Sealing Washer (Small)',8,320,1,13],
 ['150644','Banjo Gauze',125,45,1,9],
 ['150642','Washer Sealing (Large)',14,140,1,13]
]
export const demo:Line[]=hardware.map(([code,name,price,stock,qty,n],i)=>({key:code+' · '+name,code,name,price,stock,qty,n,image:'/cart-'+i+'.png'}))
export const components:Line[]=[...demo,...records.map(({cells:r},i)=>{
 const n=[2,7,2,6,1,7][i]
 return {key:r[3]+' · '+r[2],code:r[2],name:r[3],price:+r[15],stock:null,qty:1,n,image:'/plate-'+n+'.png'}
}),...[...rows,...sampleParts].map(r=>({key:r.code+' · '+r.note,code:r.code,name:r.note,price:r.price,stock:r.ref===3?32:null,qty:1,n:1,ref:r.ref,image:'/plate-1.png'}))]
const fittings=['Mounting bracket','Retaining bolt','Flat washer','Lock nut','Support plate','Spacer','Clamp','Bush','Cover','Seal','Stud','Spring washer','Adapter','Retaining ring','Support block','Pin','Fastener kit','Shim','Flange','Connector','Gasket','Lock plate','Sleeve','Guide','Cap','Screw']
export const plateLines:Line[]=[...plates(false).slice(1),...plates(true)].flatMap(plate=>{
 const frame=plate.type==='Frame'
 const known=frame?[]:components.filter(line=>line.n===plate.n)
 return Array.from({length:plate.count},(_,i)=>{
  const ref=i+1
  if(known[i])return {...known[i],ref}
  const code='DEMO-'+(frame?'F':'E')+plate.n+'-'+String(ref).padStart(2,'0')
  const name=frame?frameSamples[plate.n-1][1][i]:plate.name+' – '+fittings[i]
  return {key:code+' · '+name,code,name,price:frame?Math.round((900+plate.n*145)/ref):35+25*i,stock:frame&&ref===plate.count?0:10+i%6,qty:1,n:plate.n,frame,ref,image:plate.image}
 })
})
const catalogue:Line[]=[...components,...plateLines,...[...plates(false),...plates(true)].map(p=>({key:p.name,code:(p.type==='Frame'?'FR-':'ENG-')+p.n,name:p.name,price:null,stock:null,qty:1,n:p.n,frame:p.type==='Frame',image:p.image}))]
export function merge(lines:Line[],items:{key:string,qty:number}[]){
 const result=new Map(lines.map(l=>[l.key,l]))
 for(const {key,qty} of items){
  const item=catalogue.find(l=>l.key===key||l.code===key.trim().toUpperCase())
  if(!item||!Number.isSafeInteger(qty)||qty<1)throw Error('Check the part number and quantity for '+key)
  const total=(result.get(item.key)?.qty??0)+qty
  if(total>(item.stock??9999))throw Error('Quantity exceeds the available limit for '+item.code)
  result.set(item.key,{...item,qty:total})
 }
 return [...result.values()]
}
