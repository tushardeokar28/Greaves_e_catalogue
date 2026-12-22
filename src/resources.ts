export const types=['Parts Catalogue','Service Manual','Wiring Diagram','Technical Circular','Installation Guide']
const samples:[string,string,number,string,string,string,string][]=[
 ['G-12-II','10-15',0,'Greaves 10kVA Silent Canopy Parts List (Plate 01-18)','2.4','12-Dec','2.4 MB'],
 ['G-20-II','20-25',0,'G20-II Engine & Canopy Parts Manual (Plate 01-22)','1.9','04-Dec','3.1 MB'],
 ['APB 40-II','40',0,'APB-40 Standard Assembly Parts Catalog','3.1','28-Nov','2.8 MB'],
 ['G-12-II','10-15',1,'G-12-II Engine Workshop & Maintenance Manual','4.2','18-Nov','6.4 MB'],
 ['APB 50-II','50',0,'50kVA Canopy & Alternator Spares Catalog','2.0','12-Nov','3.2 MB'],
 ['Electronic Engine','100-125',2,'Electronic Control Unit & Wiring Schematic Guide','1.2','05-Nov','1.8 MB'],
 ['G-12-II / G-20-II','10-30',3,'Fuel System Filtration & Maintenance Notice (TC-2026-04)','26.04','22-Oct','850 KB'],
 ['APB 100','100',0,'100kVA Silent Enclosure Spare Parts Catalog','2.1','14-Oct','3.4 MB'],
 ['APB 125','125',0,'125kVA Engine & Canopy Spares List','1.8','08-Oct','2.9 MB'],
 ['Heavy Duty Genset','320-500',1,'Heavy Duty Diesel Engine Overhaul & Calibration Guide','3.5','26-Sep','12.1 MB']
]
const modifiedDates=["16-Dec","09-Dec","02-Dec","24-Nov","15-Nov","11-Nov","29-Oct","20-Oct","13-Oct","01-Oct"]
export const resources=samples.map(([model,rating,kind,title,version,date,size],i)=>({
 id:i+1,model,rating:rating+' kVA',kind,title,version,date:date+'-2026',modifiedOn:modifiedDates[i]+'-2026',size,emission:i===5?'CPCB-IV+':'CPCB-II',language:'English',sku:i===0?'P21109060047':'APB-'+(1001+i)
}))
// Mock revisions for the directory until the document library is connected.
;[46,36,23,18,15].forEach((length,kind)=>{
 for(let i=0;i<length;i++){
  const base=resources[i%10],id=resources.length+1
  const year=2025-Math.floor(i/20)
  resources.push({...base,id,kind,title:base.model+' '+types[kind]+' — Edition '+(1+Math.floor(i/10)),sku:'APB-'+(1000+id),date:base.date.slice(0,7)+year,modifiedOn:base.modifiedOn.slice(0,7)+year,language:i%4===3?'Hindi':'English'})
 }
})
export type Resource=typeof resources[number]
export function fields(r:Resource){
 return [['Document',r.title],['Type',types[r.kind]],['Engine',r.model],['Rating',r.rating],['Emission',r.emission],['SKU',r.sku],['Version',r.version],['Date',r.date],['Language',r.language]]
}
async function pdf(r:Resource){
 const {jsPDF}=await import('jspdf')
 const doc=new jsPDF()
 doc.setTextColor('#073776').setFontSize(17).text('Greaves | Demo document summary',16,22)
 doc.setFontSize(11).text('Sample metadata only. For service work, consult the official manufacturer documentation.',16,32)
 fields(r).forEach(([label,value],i)=>doc.text(label+' : '+value,16,48+i*11))
 return doc.output('blob')
}
export async function exportResources(list:Resource[],format:'pdf'|'xlsx'|'zip'){
 const first=list[0]
 let blob:Blob
 if(format==='zip'){
  const {default:Zip}=await import('jszip')
  const zip=new Zip()
  for(const r of list)zip.file('summary-'+r.id+'.pdf',await pdf(r))
  blob=await zip.generateAsync({type:'blob'})
 }else if(format==='xlsx'){
  const {Workbook}=await import('exceljs')
  const book=new Workbook(),sheet=book.addWorksheet('Demo summary')
  sheet.addRows([['Sample document metadata'],...fields(first)])
  sheet.getColumn(1).width=30
  sheet.getColumn(2).width=85
  blob=new Blob([await book.xlsx.writeBuffer()])
 }else blob=await pdf(first)
 const link=document.createElement('a')
 link.href=URL.createObjectURL(blob)
 link.download='demo-'+(format==='zip'?'summaries':'summary-'+first.id)+'.'+format
 link.click()
 setTimeout(()=>URL.revokeObjectURL(link.href),30000)
}
