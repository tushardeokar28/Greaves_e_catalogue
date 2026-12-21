import {useState} from 'react'
import {Download,IndianRupee,Package,CircleCheckBig,CreditCard,TrendingUp,RefreshCw,FileText,FileChartColumn,Truck,ArrowRight} from 'lucide-react'
import {components} from './cartData'
import './reports.css'

const months=['Jul','Aug','Sep','Oct','Nov','Dec']
const systems=['Air Intake & Filters','Cylinder Head & Valves','Fuel Injection','Electrical & Starters','Hardware & Kits']
const colors=['#084994','#4083de','#29afbe','#f5ae30','#a4b2c5']
const statements=['Monthly GST Invoice Summary (PDF)','Order & Dispatch Ledger FY26 (Excel)','Dealer Credit & Payment Statement (PDF)','In-Transit Shipments Report (Excel)']
const icons=[FileText,FileChartColumn,CreditCard,Truck]
const models=['All Models','G-12-II','G500','G250']
const series=[
 [[150,14],[170,15],[180,16],[210,22],[190,19],[200,21]],
 [[55,5],[65,6],[80,7],[90,9],[80,8],[82,9]],
 [[35,3],[45,4],[50,5],[60,7],[50,6],[50,6]]
]
const topParts=[
 ['P21109060047','Cleaner Assembly Plastic Engine Air',24,1],
 ['70000079119','Bracket Assembly Engine Air Cleaner',42,1],
 ['70000079120','Clamp Assembly Air Cleaner 70mm',85,1],
 ['165620','Cylinder Head Nut M12 × 1.5',310,1],
 ['14110861615','Clamp Hose Worm Drive 70mm',120,1],
 ['GF-500','Fuel Filter Kits',18,2],['AV-500','AVR Modules',12,2],
 ['GR-4012290','Alternators',5,3],['TC-250','Turbochargers',3,3]
] as const
type Cells=(string|number)[][]
const rupees=(v:number)=>'₹'+v.toLocaleString('en-IN')
async function download(title:string,context:string,rows:Cells){
 const filename=title.split(' (')[0]
 if(title.endsWith('(PDF)')){
  const [{jsPDF},{autoTable}]=await Promise.all([import('jspdf'),import('jspdf-autotable')])
  const pdf=new jsPDF()
  pdf.setFontSize(16).text(filename,14,20)
  pdf.setFontSize(10).text(context,14,30)
  autoTable(pdf,{startY:38,head:[rows[0]],body:rows.slice(1)})
  pdf.save(filename+'.pdf')
  return
 }
 const {Workbook}=await import('exceljs')
 const book=new Workbook()
 const sheet=book.addWorksheet('Dealer report')
 sheet.addRow([context]);sheet.addRows(rows)
 sheet.columns.forEach(c=>c.width=26)
 sheet.getRow(2).font={bold:true}
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([await book.xlsx.writeBuffer()]))
 a.download=filename+'.xlsx';a.click()
 setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}

export default function Reports({back,add}:{back:()=>void,add:(key:string)=>void}){
 const [range,period]=useState(6)
 const [model,choose]=useState(0)
 const [expanded,expand]=useState(false)
 const [error,setError]=useState(false)
 const data=months.map((month,i)=>{
  const seriesForModel=model?[series[model-1]]:series
  const sum=(k:number)=>seriesForModel.reduce((n,s)=>n+s[i][k],0)
  return {month,amount:sum(0)*1000,orders:sum(1),transit:i===5?(model?1:3):0,pending:i===5?[5,3,1,1][model]:0}
 }).slice(-range)
 const total=data.reduce((a,d)=>a+d.amount,0)
 const count=data.reduce((a,d)=>a+d.orders,0)
 const transit=data.at(-1)!.transit,pending=data.at(-1)!.pending
 const lakh=(total/100000).toFixed(2)
 const shares=[[34,26,19,13,8],[40,28,14,8,10],[22,18,26,30,4],[24,24,20,24,8]][model]
 const parts=topParts.filter(p=>!model||p[3]===model).map(([code,name,q,m])=>{
  const part=components.find(p=>p.code===code)!
  const qty=Math.max(1,Math.round(q*range/6))
  return {code,name,qty,model:models[m],key:part.key,spend:qty*(part.price??0)}
 })
 const fill=(96.4+[0,.6,-.7,-1][model]+(6-range)*.2).toFixed(1)
 const context='Demo | DL-4209 | '+models[model]+' | '+data[0].month+' - Dec 2026'
 function save(index=-1){
  const monthly:Cells=[['Month','Spend (INR)','Orders','Received','In Transit','Pending'],...data.map(d=>[d.month,d.amount,d.orders,d.orders-d.transit-d.pending,d.transit,d.pending])]
  const rows:Cells[]=[
   [['Month','Demo invoice total (INR)','Included GST (INR)'],...data.map(d=>[d.month,d.amount,Math.round(d.amount*18/118)])],
   monthly,
   [['Dealer','Limit (INR)','Used (INR)','Available (INR)'],['DL-4209',970000,650000,320000]],
   [['Shipment','Model','Status'],...models.slice(1).filter(m=>!model||m===models[model]).map(m=>['DEMO-'+m,m,'In Transit'])]
  ]
  setError(false)
  download(statements[index]??'Dealer Report',context,rows[index]??[...monthly,[],['System','Share (%)'],...systems.map((s,i)=>[s,shares[i]]),[],['Part No.','Description','Model','Quantity','Spend (INR)'],...parts.map(p=>[p.code,p.name,p.model,p.qty,p.spend])]).catch(()=>setError(true))
 }
 const step=[12,12,15,20][model]
 const peak=Math.ceil(Math.max(...data.map(d=>Math.max(d.amount/100000,d.orders/step))))
 const x=(i:number)=>100*(i+.5)/range
 const y=(n:number)=>100-100*n/peak
 return <div className="reports" role="main">
 <div><button onClick={back}>Home</button>　/　Reports & Analytics</div>
 <div className="rbar"><div><h1>Dealer Reports & Analytics</h1>(Dealer Code: DL-4209 · Fiscal Year 2026-27)</div>
 <label><span>Date Range:</span><select aria-label="Date Range" value={range} onChange={e=>period(+e.target.value)}>
 <option value="6">Last 6 Months</option><option value="3">Last 3 Months</option><option value="1">December</option></select><span>({data[0].month} – Dec 2026)</span></label>
 <label><span>Model:</span><select aria-label="Model" value={model} onChange={e=>choose(+e.target.value)}>{models.map((m,i)=><option key={m} value={i}>{m}</option>)}</select></label>
 <button onClick={()=>save()}><Download/>Export Report</button></div>
 {error&&<p role="alert">Download failed. Please try again.</p>}
 <div className="rmetrics">
 <div><h4><IndianRupee/>Total Purchase (FY26)</h4><b>₹{lakh} Lakhs</b><div><em><TrendingUp/>+{(14.2-model*2-(6-range)).toFixed(1)}%</em> vs prior {range===1?'month':range+' months'}</div></div>
 <div><h4><Package/>Total Orders Placed</h4><b>{count} Orders</b><div>{count-transit-pending} Received · {transit} In Transit · {pending} Pending</div></div>
 <div><h4><CircleCheckBig/>Order Fill Rate</h4><b>{fill}%</b><div className="text-green-700">Avg Dispatch: {(1.4+model*.1).toFixed(1)} Days</div></div>
 <div><h4><CreditCard/>Credit Utilization</h4><b>₹6.50 Lakhs</b><div><progress aria-label="Credit utilization" value="67" max="100"/>₹3.20L Available / ₹9.70L Limit</div></div>
 </div>
 <div className="rgrid">
 <div className="rmonthly"><div className="rlegend"><h3>Monthly Spend & Orders</h3><span>Spend (₹ Lakhs)</span><span>Orders</span></div>
 <div className="rplot">
 {Array.from({length:peak+1},(_,i)=><div className="rline" key={i} style={{top:y(i)+'%'}}><span>₹{i}L</span><span>{i*step}</span></div>)}
 {data.map((d,i)=><div className="rcolumn" key={d.month} style={{width:100/range+'%'}}>
 <div style={{height:100-y(d.amount/100000)+'%'}}><b>₹{d.amount/100000}L</b></div><span>{d.month} <span>2026</span></span></div>)}
 <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><polyline points={data.map((d,i)=>x(i)+','+y(d.orders/step)).join(' ')} stroke="#21adba" strokeWidth="2.5" vectorEffect="non-scaling-stroke" fill="none"/></svg>
 {data.map((d,i)=><div className="rdot" key={i} style={{left:x(i)+'%',top:y(d.orders/step)+'%'}}><b>{d.orders}</b></div>)}
 </div></div>
 <div><h3>Spend by Genset System</h3><div className="rsplit">
 <div className="r-donut" style={{background:'conic-gradient('+shares.map((n,i)=>{const start=shares.slice(0,i).reduce((a,b)=>a+b,0);return colors[i]+' '+start+'% '+(start+n-.3)+'%,white 0 '+(start+n)+'%'}).join(',')+')'}}><div>Total Spend<b>₹{lakh}L</b></div></div>
 <div>{systems.map((s,i)=><div key={s} className="rkey"><i style={{background:colors[i]}}/>{s}<b>{shares[i]}%</b></div>)}</div>
 </div></div>
 <div className="rparts" data-open={expanded}><h3>Top Frequently Ordered Parts</h3>
 <table><thead><tr>{['Part No.','Part Description','Model','Total Qty','Total Spend','Action'].map(h=><th key={h}>{h}</th>)}</tr></thead>
 <tbody>{parts.slice(0,expanded?parts.length:5).map(p=><tr key={p.code}><td>{p.code}</td><td>{p.name}</td><td>{p.model}</td><td>{p.qty} units</td><td>{rupees(p.spend)}</td><td><button onClick={()=>add(p.key)}><RefreshCw/>Reorder</button></td></tr>)}</tbody></table>
 {parts.length>3&&<button className="rmore" onClick={()=>expand(!expanded)}>{expanded?'Show Less':'View All Frequently Ordered Parts'}<ArrowRight/></button>}</div>
 <div className="rfiles"><h3>Quick Statements & Downloads</h3>
 {statements.map((s,i)=>{const Icon=icons[i];return <div key={s}><Icon/>{s}<button onClick={()=>save(i)}><Download/>Download</button></div>})}</div>
 </div></div>
}
