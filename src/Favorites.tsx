import {useRef,useState,useSyncExternalStore} from 'react'
import {Star,Search,Folder,Download,Trash2,Settings,LayoutGrid,List,ShoppingCart,X} from 'lucide-react'
import {plates} from './Plates'
import {components} from './cartData'
import './favorites.css'

export type Target={n:number,frame:boolean,ref?:number}
type Saved={version?:2,items:string[],folders:{name:string,items:string[]}[],clear:boolean}
export const storageKey='greaves.DL-4209.favorites'
const assemblies=[...plates(false),...plates(true)]
export function initialSaved():Saved{
 const value=localStorage.getItem(storageKey)
 if(!value)return {version:2,items:[],folders:[],clear:true}
 const saved:Saved=JSON.parse(value)
 if(saved.version===2)return saved
 // Manual additions were prepended to the original demo list.
 const demo=assemblies.slice(0,15).map(p=>p.name)
 const tail=saved.items.slice(-demo.length)
 if(demo.every((name,i)=>tail[i]===name)){
  const filed=new Set(saved.folders.flatMap(folder=>folder.items))
  saved.items=saved.items.filter(name=>!demo.includes(name)||filed.has(name))
 }
 return {...saved,version:2}
}
function item(key:string){
 const part=components.find(r=>r.key===key)
 const plate=assemblies.find(p=>p.name===key)??assemblies[(part?.n??1)-1]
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
 const [folder,setFolder]=useState('')
 const [sort,sortBy]=useState('Recently Added')
 const [list,toggle]=useState(false)
 const [mode,change]=useState('')
 const [name,rename]=useState('')
 const modal=useRef<HTMLDialogElement>(null)
 const group=saved.folders.find(f=>f.name===folder)
 const current=entries.filter(i=>!!i.component===parts&&(!group||group.items.includes(i.key)))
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
  save({...saved,items:saved.items.filter(keep),folders:saved.folders.map(f=>({...f,items:f.items.filter(keep)}))})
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
 {cart('Add Selected to Cart')}<button onClick={()=>open('Manage Folders')}><Settings/>Manage Folders</button></div>
 <div className="fcolumns">
 <div className="directory"><details open={wide}><summary>Favorites Directory</summary>
 <label className="fsearch"><Search/><input type="search" placeholder="Filter saved items..." value={side} onChange={e=>filter(e.target.value)}/></label>
 {saved.folders.length>0&&<select aria-label="Favorites folder" value={folder} onChange={e=>setFolder(e.target.value)}><option value="">All favorites</option>{saved.folders.map(f=><option key={f.name}>{f.name}</option>)}</select>}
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
 <div className="fmeta"><input aria-label={'Select '+i.number} type="checkbox" checked={selected.includes(i.key)} onChange={()=>check(i.key)}/>
 <div>{i.number} • {parts?'Component':i.plate.type}<b>{i.name}</b>APB Diesel Generator　•　10kVA Genset　•　G-12-II</div>
 <button aria-label={'Unfavorite '+i.name} onClick={()=>remove([i.key])}><Star fill="currentColor"/></button></div>
 {i.plate.image?<img src={i.plate.image} alt={i.name}/>:<p>Diagram unavailable</p>}
 <small>{parts?i.number:i.plate.count?i.plate.count+' Components':'Frame assembly'}</small>
 <div className="factions"><button onClick={()=>view(i.target)}>View Plate & Diagram</button><button className="blue" onClick={()=>add([i.key])}>{parts||!i.plate.count?'Add to Cart':'Add '+i.plate.count+' Parts to Cart'}</button></div>
 </div>)}
 </div>
 {!shown.length&&<p>No saved items in this view.</p>}
 </div></div>
 <dialog ref={modal}><button aria-label="Close" onClick={()=>modal.current?.close()}><X/></button><h3>{mode}</h3>
 {mode==='Manage Folders'?<>
 <form onSubmit={e=>{e.preventDefault();save({...saved,folders:[...saved.folders,{name:name.trim(),items:chosen.map(i=>i.key)}]});rename('')}}>
 <input placeholder="Folder name" value={name} onChange={e=>rename(e.target.value)}/><button disabled={!name.trim()||saved.folders.some(f=>f.name===name.trim())}>Create with selection</button></form>
 {saved.folders.map(f=><div className="fbar" key={f.name}>{f.name} ({f.items.length})
 <button disabled={!chosen.length} onClick={()=>save({...saved,folders:saved.folders.map(x=>x===f?{...x,items:[...new Set([...x.items,...chosen.map(i=>i.key)])]}:x)})}>Add selection</button>
 <button onClick={()=>{setFolder('');save({...saved,folders:saved.folders.filter(x=>x!==f)})}}>Delete folder</button></div>)}</>:
 mode==='Export Selected Parts'?['Excel','PDF'].map(x=><button key={x} onClick={()=>download(x,chosen)}>{x}</button>):
 <><p>Remove {mode==='Clear Favorites'?entries.length:chosen.length} saved items?</p><button onClick={()=>{remove(mode==='Clear Favorites'?saved.items:chosen.map(i=>i.key));modal.current?.close()}}>Confirm removal</button></>}
 </dialog></div>
}

