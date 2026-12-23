import {useRef,useState,useSyncExternalStore} from 'react'
import {Star,Search,Folder,Download,Trash2,LayoutGrid,List,ShoppingCart,X} from 'lucide-react'
import {plates} from './Plates'
import {components,demo,plateLines} from './cartData'
import './favorites.css'

export type Target={n:number,frame:boolean,ref?:number}
type Saved={version?:2|3|4,items:string[],clear:boolean}
export const storageKey='greaves.DL-4209.favorites'
const assemblies=[...plates(false),...plates(true)]
export function initialSaved():Saved{
 const value=localStorage.getItem(storageKey)
 const stored:Saved & {folders?:{items:string[]}[]}=value?JSON.parse(value):{version:2,items:[],clear:true}
 const {folders=[],...saved}=stored
 if(saved.version===4)return saved
 if(!saved.version){
 // Manual additions were prepended to the original demo list.
 const legacy=assemblies.slice(0,15).map(p=>p.name)
 const tail=saved.items.slice(-legacy.length)
 if(legacy.every((name,i)=>tail[i]===name)){
  const filed=new Set(folders.flatMap(folder=>folder.items))
  saved.items=saved.items.filter(name=>!legacy.includes(name)||filed.has(name))
 }
 }
 const defaults=[...assemblies.slice(0,5).map(p=>p.name),...demo.slice(0,5).map(p=>p.key)]
 return {...saved,version:4,items:[...new Set([...saved.items,...defaults])]}
}
function item(key:string){
 const part=plateLines.find(r=>r.key===key)??components.find(r=>r.key===key)
 const plate=assemblies.find(p=>p.name===key)??assemblies.find(p=>p.n===part?.n&&(p.type==='Frame')===!!part.frame)??assemblies[0]
 const target={n:plate.n,frame:plate.type==='Frame',ref:part?.ref}
 return {key,plate:part?{...plate,image:part.image}:plate,target,component:!!part,name:part?.name??plate.name,number:part?.code??'Plate '+String(plate.n).padStart(2,'0')}
}
type Entry=ReturnType<typeof item>
async function download(format:string,items:Entry[]){
 const head=['Number','Name','Type','Equipment']
 const data=items.map(i=>[i.number,i.name,i.component?'Component':i.plate.type,'APB 10kVA G-12-II'])
 if(format==='PDF'){
  const {jsPDF}=await import('jspdf')
  const {autoTable}=await import('jspdf-autotable')
  const doc=new jsPDF()
  autoTable(doc,{head:[head],body:data})
  doc.save('Favorites.pdf')
  return
 }
 let blob:Blob
 if(format==='Excel'){
  const {Workbook}=await import('exceljs')
  const book=new Workbook()
  const sheet=book.addWorksheet('Favorites')
  sheet.addRows([head,...data])
  sheet.columns.forEach(c=>c.width=35)
  blob=new Blob([await book.xlsx.writeBuffer()])
 }else blob=new Blob([[head,...data].map(row=>row.map(v=>'"'+v+'"').join(',')).join('\r\n')],{type:'text/csv'})
 const link=document.createElement('a')
 link.href=URL.createObjectURL(blob)
 link.download='Favorites.'+(format==='Excel'?'xlsx':'csv')
 link.click()
 setTimeout(()=>URL.revokeObjectURL(link.href),30000)
}
type Props={saved:Saved,save:(s:Saved)=>void,back:()=>void,view:(t:Target)=>void,add:(items:string[])=>void}
const desktop=matchMedia('(min-width:901px)')
function subscribe(fn:()=>void){
 desktop.addEventListener('change',fn)
 return ()=>desktop.removeEventListener('change',fn)
}
export default function Favorites({saved,save,back,view,add}:Props){
 const wide=useSyncExternalStore(subscribe,()=>desktop.matches)
 const entries=saved.items.map(item)
 const engines=entries.filter(i=>!i.component)
 const [parts,tab]=useState(!engines.length)
 const [selected,select]=useState<string[]>([])
 const [query,search]=useState('')
 const [side,filter]=useState('')
 const [sort,sortBy]=useState('Recently Added')
 const [list,toggle]=useState(false)
 const [mode,change]=useState('')
 const modal=useRef<HTMLDialogElement>(null)
 const current=entries.filter(i=>!!i.component===parts)
 const match=(i:Entry,q:string)=>[i.number,i.key,i.plate.type].join(' ').toLowerCase().includes(q.trim().toLowerCase())
 const shown=current.filter(i=>match(i,query))
 if(sort==='Name')shown.sort((a,b)=>a.name.localeCompare(b.name))
 if(sort==='Plate Number')shown.sort((a,b)=>a.plate.n-b.plate.n)
 const keys=shown.map(i=>i.key)
 const chosen=shown.filter(i=>selected.includes(i.key))
 const all=chosen.length>0&&chosen.length===shown.length
 function check(key:string){select(selected.includes(key)?selected.filter(k=>k!==key):[...selected,key])}
 function remove(items:string[]){
  const keep=(k:string)=>!items.includes(k)
  save({...saved,items:saved.items.filter(keep)})
  select(selected.filter(keep))
 }
 function open(label:string){change(label);modal.current?.showModal()}
 function switchTab(value:boolean){tab(value);select([]);search('');filter('')}
 const cart=(label:string)=><button className="blue" disabled={!chosen.length} onClick={()=>add(chosen.map(i=>i.key))}><ShoppingCart/>{label}</button>
 const directory=current.filter(i=>match(i,side)).map(i=><label key={i.key}><input type="checkbox" checked={selected.includes(i.key)} onChange={()=>check(i.key)}/><span>{i.number}: {i.name}</span>{!parts&&i.plate.count&&<small>{i.plate.count} parts</small>}</label>)
 return <div className="saved" role="main">
 <div className="fpath"><button onClick={back}>Home</button>　/　<button onClick={back}>Parts Search</button>　/　Favorites</div>
 <div className="fbar"><div className="ftitle"><h1>Favorites & Bookmarked Items</h1>{engines.length} Saved Assemblies　•　{engines.reduce((a,i)=>a+(i.plate.count??0),0)} Components　•　APB 10kVA Genset (G-12-II)</div>
 <label><input type="checkbox" checked={saved.clear} onChange={e=>save({...saved,clear:e.target.checked})}/>Clear Contents On Logout</label>
 <button disabled={!entries.length} onClick={()=>open('Clear Favorites')}><Trash2/>Clear Favorites</button>
 <button className="blue" disabled={!chosen.length} onClick={()=>open('Export Selected Parts')}><Download/>Export Selected Parts (Excel/PDF)</button>
 {cart('Add Selected to Cart')}</div>
 <div className="fcolumns">
 <div className="favoriteDirectory"><details open={wide}><summary>Favorites Directory</summary>
 <label className="fsearch"><Search/><input type="search" placeholder="Filter saved items..." value={side} onChange={e=>filter(e.target.value)}/></label>
 {['APB DIESEL GENERATOR','CPCB-II','10KVA GENSET','G-12-II'].reduceRight<React.ReactNode>((children,label)=><details open key={label}><summary><Folder/>{label}<span>{directory.length}</span></summary>{children}</details>,directory)}
 </details></div>
 <div className="fmain">
 <div className="fheading">{parts?'Saved Components':'Saved Assemblies & Plates'}</div>
 <div className="ftabs"><button aria-pressed={!parts} onClick={()=>switchTab(false)}>Saved Plates & Assemblies ({engines.length})</button><button aria-pressed={parts} onClick={()=>switchTab(true)}>Individual Saved Components ({entries.length-engines.length})</button></div>
 <div className="fbar"><label className="fsearch"><Search/><input type="search" placeholder="Search within favorites (e.g. alternator, piston)..." value={query} onChange={e=>search(e.target.value)}/></label>
 <label>Equipment: <select><option>10KVA Genset</option></select></label>
 <label>Sort by: <select value={sort} onChange={e=>sortBy(e.target.value)}>{['Recently Added','Name','Plate Number'].map(x=><option key={x}>{x}</option>)}</select></label></div>
 <div className="fbar"><label><input type="checkbox" checked={all} onChange={()=>select(all?[]:keys)}/>Select All ({chosen.length} Selected)</label>
 {cart('Add to Cart')}<button disabled={!chosen.length} onClick={()=>download('CSV',chosen)}><Download/>Export CSV</button>
 <button disabled={!chosen.length} onClick={()=>open('Remove selected favorites')}><Trash2/>Remove</button>
 <button aria-label="Grid view" aria-pressed={!list} onClick={()=>toggle(false)}><LayoutGrid/></button><button aria-label="List view" aria-pressed={list} onClick={()=>toggle(true)}><List/></button></div>
 <div className={'fgrid'+(list?' flist':'')}>
 {shown.map(i=><div key={i.key} className="fcard" data-picked={selected.includes(i.key)}>
 <div className="fmeta">
 <span>{parts?i.number:String(i.plate.n).padStart(2,'0')}</span>
 <b>{i.name}</b>
 <button aria-label={'Unfavorite '+i.name} onClick={()=>remove([i.key])}><Star fill="#ffbd32"/></button></div>
 {i.plate.image?<img src={i.plate.image} alt={i.name}/>:<p>Diagram unavailable</p>}
 <small><label><input aria-label={'Select '+i.number} type="checkbox" checked={selected.includes(i.key)} onChange={()=>check(i.key)}/>{parts?'Component':i.plate.count?i.plate.count+' Components':'Frame assembly'}</label></small>
 <div className="factions"><button onClick={()=>view(i.target)}>View Plate & Diagram</button><button className="blue" onClick={()=>add([i.key])}>{parts||!i.plate.count?'Add to Cart':'Add '+i.plate.count+' Parts to Cart'}</button></div>
 </div>)}
 </div>
 {!shown.length&&<p>No saved items in this view.</p>}
 </div></div>
 <dialog ref={modal}><button aria-label="Close" onClick={()=>modal.current?.close()}><X/></button><h3>{mode}</h3>
 {mode==='Export Selected Parts'?['Excel','PDF'].map(x=><button key={x} onClick={()=>download(x,chosen)}>{x}</button>):
 <><p>Remove {mode==='Clear Favorites'?entries.length:chosen.length} saved items?</p><button onClick={()=>{remove(mode==='Clear Favorites'?saved.items:chosen.map(i=>i.key));modal.current?.close()}}>Confirm removal</button></>}
 </dialog></div>
}

