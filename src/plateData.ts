const engines=['Air Filter & Intake Manifold','Alternator & Starter Motor','Piston & Connecting Rod','Crankshaft & Pulley','Cylinder Block, Liner & Sump','Cylinder Head','Fuel Filter Assembly','Engine Mounting & Solenoid','Fuel Supply System','Flywheel & Housing','Timing Gear Cover & Sealings','Camshaft & Timing Gears','Lubrication Oil Pump','Oil Filter Assembly','Radiator & Cooling Assembly','Thermostat Assembly','Water Pump & Fan','Alternator Hardware & Wiring']
const counts=[14,18,12,16,26,18,12,12,21,11,13,18,10,8,19,9,14,12]
// Illustrative catalogue data, not manufacturer specifications.
export const frameSamples=[
 ['Base Frame',['Longitudinal rail','Cross member','Corner gusset','Lifting lug','Anchor plate','Drain bracket','Rail end cap','Foundation bolt']],
 ['Engine Supports',['Front support bracket','Rear support bracket','Isolation mount','Spacer sleeve','Levelling shim','Mounting stud','Lock nut']],
 ['Fuel Tank',['Tank body','Filler neck','Vented cap','Fuel level sender','Pickup tube','Return fitting','Drain plug','Retaining strap','Rubber liner']],
 ['Control Panel',['Panel enclosure','Controller module','Display bezel','Emergency stop switch','Circuit breaker','Selector switch','Indicator lamp','Terminal block','Door latch','Cable gland']],
 ['Acoustic Enclosure',['Canopy roof','Side panel','Air intake grille','Outlet louvre','Acoustic liner','Door seal','Hinge set','Compression latch','Corner post']],
 ['Exhaust Support',['Silencer cradle','Pipe clamp','Support arm','Rubber isolator','U-bolt','Clamp nut']],
 ['Battery Tray',['Tray base','Hold-down bar','Tie rod','Insulating pad','Terminal cover','Wing nut','Mounting angle']],
 ['Access Panels',['Service door','Inspection cover','Recessed handle','Hinge pin','Quarter-turn latch','Weather seal','Retaining clip','Panel screw']]
] as const
const frames=frameSamples.map(([name])=>name)
export function plates(frame:boolean){
 return (frame?frames:engines).map((name,i)=>({
  name,n:i+1,count:frame?frameSamples[i][1].length:counts[i],
  type:frame?'Frame':i===1||i===17?'Electrical':i===0?'Intake System':i<4?'Power Block':i<8?'Cylinder':i===12||i===13?'Lubrication':'Cooling',
  image:frame?'/frame-'+(i+1)+'.svg':i<16?'/plate-'+(i+1)+'.png':''
 }))
}
const bracket='Bracket assembly engine air cleaner mounting (G40)'
const bom=[
 ['70000079119',bracket,1,1850,'G40 Mounting Bracket',213,52],
 ['70000079119',bracket,4,1850,'Mounting Hardware',245,286],
 ['P21109060047','Cleaner assembly plastic engine air (dry type 6 cu. m/min)',1,12450,'Primary Air Cleaner',390,59],
 ['70000079120','Clamp assembly air cleaner',0,420,'70mm Intake Clamp',561,131],
 ['14110861615','Clamp hose worm drive 70mm',1,180,'Worm Drive Clamp',663,140],
 ['70000079120','Clamp assembly air cleaner',1,420,'50mm Hose Clamp',769,105],
 ['14110861619','Clamp hose worm drive 50mm',1,160,'Worm Drive Clamp',235,246]
] as const
export const rows=bom.map(([code,name,qty,price,note,x,y],i)=>({ref:i+1,code,name,qty,price,note,x,y}))

// Demo references use approximate label and leader endpoints in the 900 × 720 drawing.
const samples=[
 ['Air intake gasket',1,95,498,290,476,224],
 ['Filter cover seal',1,140,300,30,264,91],
 ['Intake pipe support',2,320,42,290,101,308],
 ['Rubber mounting bush',4,60,36,396,131,380],
 ['Air cleaner element',1,920,335,295,357,235],
 ['Dust evacuation valve',1,210,864,65,818,132],
 ['Intake hose',1,520,622,290,630,237],
 ['Outlet elbow',1,390,528,46,467,83],
 ['Support washer',4,15,33,606,99,564],
 ['Retaining clip',2,45,416,405,339,461],
 ['Mounting bolt',4,35,32,206,96,162],
 ['Filter cover',1,650,411,644,339,596]
] as const
export const sampleParts=samples.map(([name,qty,price,x,y,targetX,targetY],i)=>({
 ref:rows.length+i+1,code:'DEMO-'+String(i+1).padStart(3,'0'),name,qty,price,note:name,x,y,targetX,targetY
}))
