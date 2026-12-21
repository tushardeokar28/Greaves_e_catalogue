import {useRef,useState,useSyncExternalStore} from 'react'
import {Search,RotateCcw,Settings,BookOpen,ClipboardList,FileText,ShoppingCart,ArrowRight,X} from 'lucide-react'
import {components,demo} from './cartData'
import {plates,exportPDF} from './Plates'
import './directory.css'

const compact=window.matchMedia('(max-width:1024px)')
function subscribe(listener:()=>void){
 compact.addEventListener('change',listener)
 return ()=>compact.removeEventListener('change',listener)
}
const stages=['CPCB-II','CPCB-IV+','CPCB-IV','BS-IV / Industrial Engines']
const models=[
 [10,15,100,125,160,180,250,500,1010,1250,1500,25,50],
 [100,125,160,180,200,250,320,400,500,625,750,800],
 [20,30,40,60,80,100,120,140],
 [40,60,80,120,150,200,250]
].flatMap((powers,i)=>powers.map((power,j)=>{
 const code=i===3&&!j?'4G1111':!i&&!j?'G-12-II':'G'+power+['','-IV+','-IV','-BS'][i]
 const label=power+'kVA '+['Genset',j%2?'CRDI Genset':'MECH Genset','Genset','Industrial Engine'][i]
 const aliases:Record<string,string>={'G-12-II':'G122 APB',G500:'G-Series 500 kVA (G500) G500 Diesel Industrial Gensets',G250:'Greaves Power 250 kVA G250 Genset','4G1111':'4G11 Series Automotive Diesel 4G1111 Engine'}
 return {code,label,power,stage:stages[i],terms:[code,label,stages[i],aliases[code]||'']}
}))
const parts=[components.find(p=>p.ref===3)!,...demo.slice(0,4)]
const blank={type:'Contains',keyword:'',stage:'All',range:'All'}
const ranges=['All','10–50 kVA','51–250 kVA','251+ kVA']
const normalize=(s:string)=>s.toLowerCase().replace(/[^a-z0-9+]/g,'')
function matches(m:typeof models[number],f:typeof blank){
 const q=normalize(f.keyword)
 return (f.stage==='All'||m.stage===f.stage)&&(f.range==='All'||ranges[m.power<=50?1:m.power<=250?2:3]===f.range)&&
 (!q||m.terms.some(t=>{const v=normalize(t);return f.type==='Exact'?v===q:f.type==='Starts with'?v.startsWith(q):v.includes(q)}))
}
type Props={initial:string,back:()=>void,catalog:(name:string,plate?:number)=>void,add:(key:string)=>void}
export default function Directory({initial,back,catalog,add}:Props){
 const mobile=useSyncExternalStore(subscribe,()=>compact.matches)
 const picker=useRef<HTMLSelectElement>(null)
 const [form,setForm]=useState({...blank,keyword:initial})
 const [filters,apply]=useState(form)
 const [tree,find]=useState('')
 const [active,select]=useState('')
 const [spec,showSpec]=useState(false)
 const modal=useRef<HTMLDialogElement>(null)
 const visible=models.filter(m=>matches(m,filters)&&matches(m,{...blank,keyword:tree}))
 const model=visible.find(m=>m.code===active)??visible[0]
 function search(next:typeof blank){apply(next);setForm(next);select('');find('')}
 function dropdown(key:'range'|'stage'|'type',title:string,options:string[]){
 return <label><span>{title}</span><select aria-label={title} value={form[key]} onChange={e=>setForm({...form,[key]:e.target.value})}>{options.map(o=><option key={o} value={o}>{mobile&&o==='All'?(key==='stage'?'All stages':'All power'):o}</option>)}</select></label>
 }
 const primary=model===models[0]
 const specs=model?[['Model Family',model.stage],['Application',model.label],...(primary?[
 ['Configuration','1-Cylinder, Vertical, 4-Stroke'],['Fuel System','Mechanical Injection, Inline Pump'],['Aspiration','Naturally Aspirated'],['Dry Weight','185 kg'],['Serial Range Lookup','S/N prefix: G122-XXXXX']
 ]:[['Rated output',model.power+' kVA']])]:[]
 const details=<dl>{specs.map(([key,value])=><div key={key}><dt>{key}</dt><dd>{value}</dd></div>)}</dl>
 return <div className="directory" role="main">
 <div className="dpath"><button onClick={back}>Home</button>　/　<button onClick={back}>Parts Catalog</button>　/　Engine Model Search</div>
 <div className="dtitle"><h1>{mobile?'Engine Model Search':'Engine Model & Equipment Directory'}</h1> ({stages.length} Families • {models.length} Variants)</div>
 <form onSubmit={e=>{e.preventDefault();search(form)}}>
 {dropdown('type','Search Type',['Contains','Starts with','Exact'])}
 <label className="dkeyword">{mobile?<Search/>:<span>Enter Keyword / Model Number</span>}<input aria-label="Enter Keyword / Model Number" placeholder="Enter Model/Keyword" value={form.keyword} onChange={e=>setForm({...form,keyword:e.target.value})}/><button type="button" aria-label="Clear keyword" onClick={()=>setForm({...form,keyword:''})}><X/></button></label>
 {dropdown('stage','Emission Stage',['All',...stages])}
 {dropdown('range','Power Range',ranges)}
 <button><Search/>Search</button><button type="button" onClick={()=>search(blank)}><RotateCcw/>Reset</button>
 </form>
 {mobile&&model&&<select className="dpicker" aria-label="Engine model" ref={picker} value={model.code} onChange={e=>select(e.target.value)}>
 {visible.map(m=><option key={m.code} value={m.code}>{m.stage} → {m.label.toUpperCase()} → {m.code}</option>)}
 </select>}
 <div className="dcolumns">
 <div className="dtree"><h3>Models & Variants{mobile&&' Directory'}</h3>
 <label><Search/><input aria-label="Filter models" placeholder="Search models & variants..." value={tree} onChange={e=>find(e.target.value)}/></label>
 <div className="dbranches">
 {stages.map((stage,i)=>{
 const group=visible.filter(m=>m.stage===stage)
 return group.length>0&&<details key={stage+filters.keyword+tree} open={(!mobile&&i<2)||model.stage===stage||!!tree}>
 <summary>{stage} ({group.length} Models)</summary>
 {group.map(m=><div key={m.code}><button aria-pressed={m===model} onClick={()=>{select(m.code);picker.current?.scrollIntoView({block:"start"})}}>{m.label.toUpperCase()}{mobile&&" • "+m.code}</button>
 {!mobile&&model===m&&<strong>•　{m.code} Engine</strong>}</div>)}</details>
 })}
 </div></div>
 {!model?<div className="p-6" role="status">No matching models. Clear the model filter or reset your search.</div>:
 <div className="dinspection"><h3>Selected Engine Model & Parts Inspection: {model.code} ({model.stage} → {model.label})</h3>
 <div className="dbody">
 {mobile?<div className="dheadline"><b>Greaves {model.code} Diesel Engine</b><p>{primary?'10 kVA Prime Genset • CPCB-II Compliant':model.label+' • Demo preview'}</p></div>:<>
 <p>{model.stage}　→　{model.label}　→　Engine Model: {model.code}</p>
 <div className="dtitle"><b>Greaves {model.code} {primary?'Single-Cylinder Diesel Engine (10 kVA Prime Genset)':model.label}</b><span>{primary?'ACTIVE CATALOG • CPCB-II COMPLIANT':'DEMO PREVIEW'}</span></div></>}
 <div className="dtools"><button onClick={()=>catalog(model.code)}><Settings/>View Parts Catalog{!mobile&&' / Exploded Diagrams'}</button>
 <button onClick={()=>{showSpec(true);modal.current?.showModal()}}><FileText/>{mobile?'Technical Specs':'Technical Specifications'}</button>
 <button onClick={()=>exportPDF(plates(false),true)}><BookOpen/>{!mobile&&'Service & Parts '}Manual (PDF)</button>
 <button onClick={()=>{showSpec(false);modal.current?.showModal()}}><ClipboardList/>{!mobile&&'Common '}Service Kits</button></div>
 {!primary&&<p>Sample G-12-II drawings, booklet and service parts. Model-specific data is unavailable.</p>}
 <div className="dspec"><div><img src="/model-g12.png" alt="G-12-II engine"/>
 {primary&&<div className="dchips"><span>{!mobile&&'Power: '}12.5 hp (9.3 kW) @ 1500 RPM</span><span>{!mobile&&'Displacement: '}0.99L (995 cc)</span><span>{!mobile&&'Cooling: '}Water-Cooled</span></div>}</div>{mobile&&primary?<dl className="dbrief">
 <div><dt>Model Family</dt><dd>CPCB-II</dd></div><div><dt>Configuration</dt><dd>1-Cylinder, 4-Stroke</dd></div>
 <div><dt>Fuel System</dt><dd>Mechanical Inline Pump</dd></div><div><dt>Dry Weight</dt><dd>185 kg</dd></div>
 </dl>:details}</div>
 </div>
 <div className="dquick"><b>QUICK ACCESS SERVICE PARTS FOR {model.code}</b><p>Common {!mobile&&'Maintenance & '}Service Parts for {model.code}</p>
 <table><thead><tr>{['Sr.','Part No.','Thumbnail','Part Name','Category','Stock','MRP (INR)','Actions'].map(h=><th key={h}>{h}</th>)}</tr></thead>
 <tbody>{parts.map((p,i)=><tr key={p.key}><td>{i+1}</td><td>{p.code}</td><td><img src={i?p.image:'/order-air.png'} alt=""/></td><td>{mobile&&p.code+" • "}{i?p.name:'Cleaner Assembly Plastic Engine Air (Dry Type)'}</td>
 <td>{i===0?'Intake':i===4?'Fuel System':'Cylinder Head'}</td><td>In Stock ({p.stock})</td><td>₹{p.price?.toLocaleString('en-IN',{minimumFractionDigits:2})}</td>
 <td><button onClick={()=>add(p.key)}><ShoppingCart/>{mobile||i?'Add':'Add to Order'}</button></td></tr>)}</tbody></table>
 <button onClick={()=>catalog(model.code,primary?1:undefined)}>View All Parts for {model.code} <ArrowRight/></button></div>
 <dialog ref={modal}><button aria-label="Close" onClick={()=>modal.current?.close()}><X/></button><b>{spec?'Technical Specifications':'Common Service Kits'} • {model.code}</b>
 {spec?details:plates(false).filter(p=>[1,7,14].includes(p.n)).map(p=><div key={p.n}>{p.name} <button onClick={()=>{modal.current?.close();add(p.name)}}><ShoppingCart/>Add assembly</button></div>)}</dialog>
 </div>}
 </div></div>
}
