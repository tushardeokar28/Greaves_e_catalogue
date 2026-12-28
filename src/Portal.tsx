import Gensets from './Gensets'
import Reports from './Reports'
import Downloads from './Downloads'
import Directory from './Directory'
import ReorderDrawer from './ReorderDrawer'
import Orders from "./Orders"
import Notifications,{initialAlerts} from "./Notifications"
import Cart from "./Cart"
import PartMaster from './PartMaster'
import {demo,merge} from "./cartData"
import Favorites,{initialSaved,storageKey,type Target} from "./Favorites"
import Plates from "./Plates";
import PartSearch from "./PartSearch";
import Categories from "./Categories";
import { useEffect, useRef, useState } from "react";
import {
  Search,
  ArrowLeftRight,
  ChevronDown,
  Database,
  History,
  Download,
  Star,
  ShoppingCart,
  LogOut,
  Bell,
  Layers,
  Tag,
  ArrowRight,
  BadgeCheck,
  LayoutGrid,
  PanelLeft,
  RotateCcw,
  CircleCheck,
  X,
} from "lucide-react";
import "./portal.css";
import "./searchLayouts.css";

function Masters({open,active}:{active:boolean,open:(page:"parts"|"alternate")=>void}) {
  const [expanded,setExpanded]=useState(false)
  const root=useRef<HTMLDivElement>(null)
  const trigger=useRef<HTMLButtonElement>(null)
  useEffect(()=>{
    if(!expanded)return
    function outside(e:PointerEvent){
      if(!root.current?.contains(e.target as Node))setExpanded(false)
    }
    document.addEventListener('pointerdown',outside)
    return ()=>document.removeEventListener('pointerdown',outside)
  },[expanded])
  return <div className="masters" ref={root}
    onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))setExpanded(false)}}
    onKeyDown={e=>{if(e.key==='Escape'){setExpanded(false);trigger.current?.focus()}}}>
    <button aria-current={active?"page":undefined} ref={trigger} aria-expanded={expanded} aria-controls="master-options" onClick={()=>setExpanded(!expanded)}>
      <Database/>Masters<ChevronDown size={16}/>
    </button>
    <div id="master-options" hidden={!expanded}>
      <button onClick={()=>{setExpanded(false);trigger.current?.focus();open("parts")}}><Tag/>Part Master</button>
      <button onClick={()=>{setExpanded(false);trigger.current?.focus();open("alternate")}}><ArrowLeftRight/>Alternate Part</button>
    </div>
  </div>
}

function Engine() {
  return (
    <svg
      viewBox="0 0 32 28"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinejoin="round"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <path d="M2 10v10m0-5h4m4-11h10m-5 0v4M6 10h2l2-2h10l2 3h2v3h2v-3h3l1 3v6l-1 3h-3v-3h-2v4H13l-4-4H6z" />
    </svg>
  );
}
const methods = [
  {
    name: "Engine Model",
    icon: Engine,
    action: "Select",
    hint: "Enter Greaves Engine Model, Series, or Serial No. (e.g., G-Series 500 kVA)...",
  },
  {
    name: "Engine Parts",
    icon: Layers,
    action: "Browse",
    hint: "Enter a part name or category",
  },
  {
    name: "Part Number",
    icon: Tag,
    action: "Enter",
    hint: "Enter an OEM part number",
  },
];
const models = ["G-Series 500 kVA (G500)", "4G1111 Engine", "G250 Genset"];
const parts = [
  "Oil & Fuel Filter Kits",
  "AVR Modules",
  "Gasket Repair Kits",
  "Turbochargers",
];
const rows = [
  [models[0], parts[0], "GF-500", "G500 Diesel Industrial Gensets"],
  [models[0], parts[1], "AV-500", "G500 Diesel Industrial Gensets"],
  [models[1], parts[2], "GR-411", "4G11 Series Automotive Diesel"],
  [models[2], parts[3], "TC-250", "Greaves Power 250 kVA Industrial Gensets"],
];
const categoryAliases: Record<string,string> = {
  "GF-500": "Gen-set Parts, Filter Packs, Periodic Maintenance Kits, Farm Engine Spares, Farm Equipment Business, Service & Overhaul Kits",
  "AV-500": "Control Systems, Alternators, Industrial Components, Industrial Engine",
  "GR-411": "Gaskets, Light Vehicle Engines, Transmission Spares, Automotive & Commercial, Service & Overhaul Kits",
  "TC-250": "Marine Engines, Marine Propulsion, Auxiliary Engines, Industrial Components, Industrial Engine",
};
const popular = [
  [
    "4G11 Series",
    "G500 Diesel",
    "Greaves Power 250 kVA",
    "Automotive Diesel",
    "Industrial Gensets",
  ],
  parts,
  rows.map((r) => r[2]),
];
const menus: Record<string, string[]> = {





  "Vijay Kumar": ["DL-4209 · North Zone"],
};
export default function Portal({ logout: signOut }: { logout: () => void }) {
  const [alerts,setAlerts]=useState(initialAlerts)
  const [master,setMaster]=useState<false|"parts"|"alternate">(false)
  const [historyOpen,showHistory]=useState<boolean|"reports"|"downloads">(false)
  function goHistory(){navigateIndex(false);showHistory(true);window.scrollTo(0,0)}
  const [center,setCenter]=useState(false)
  const unread=alerts.filter(a=>!a.read).length
  function goNotifications(){setMaster(false);showHistory(false);setCenter(true);showCart(false);setFavorites(false);window.scrollTo(0,0)}
  function goFavorites(){setMaster(false);showHistory(false);setCenter(false);showCart(false);setFavorites(true);window.scrollTo(0,0)}
  const [indexOpen,setIndexOpen]=useState<boolean|'gensets'>(false)
  function browseGensets(){
    navigateIndex(false)
    choose(1)
    setIndexOpen('gensets')
  }
  const [favorites,setFavorites]=useState(false)
  const [target,setTarget]=useState<Target>()
  const [saved,save]=useState(initialSaved)
  const stars=saved.items
  useEffect(()=>{localStorage.setItem(storageKey,JSON.stringify(saved))},[saved])
  function logout(){
    if(saved.clear)localStorage.removeItem(storageKey)
    signOut()
  }
  function addToCart(items:string|string[]){
    try{
      const next=merge(cart,[items].flat().map(text=>{
       const [key,qty]=text.split(' × ')
       return {key,qty:Number(qty||1)}
      }))
      setCart(next)
      setCartDrawerOpen(true)
    }catch(error){setNotice(String(error));open('Cart update failed')}
  }
  const [category,setCategory]=useState('APB Diesel Generator')
  function navigateIndex(value:boolean,name='APB Diesel Generator'){
    if(!value)setDirectory(null)
    setCategory(name)
    setMaster(false);showHistory(false);setCenter(false);showCart(false);setFavorites(false);setTarget(undefined);setIndexOpen(value)
    window.scrollTo(0,0)
  }
  const [cart,setCart] = useState(demo)
  const [cartOpen,showCart]=useState(false)
  const [cartDrawerOpen,setCartDrawerOpen]=useState(false)
  const [notice,setNotice]=useState('')
  function goCart(){setMaster(false);showHistory(false);setCenter(false);setFavorites(false);showCart(true);window.scrollTo(0,0)}
  const [method, setMethod] = useState(0);
  const [sidebar,setSidebar]=useState(false)
  const [directory,setDirectory]=useState<string|null>(null)
  const [query, setQuery] = useState("");
  const [term, setTerm] = useState<string | null>(null);
  const [menu, setMenu] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const title = document.title;
    document.title = "Parts Search | Greaves";
    window.scrollTo(0, 0);
    return () => {
      document.title = title;
    };
  }, []);
  function open(name: string) {
    setMenu(name);
    dialog.current?.showModal();
  }
  function choose(i: number, value = "") {
    setMethod(i);
    setQuery(i === 1 ? "" : value);
    setTerm(value || null);
    if (value) requestAnimationFrame(() => document.querySelector(".results")?.scrollIntoView({ block: "center" }));
  }
  const matches = rows.filter((row) =>
    [row[method], method === 0 ? row[3] : method === 1 ? categoryAliases[row[2]] : ""]
      .join(" ")
      .toLowerCase()
      .includes(term?.toLowerCase() || ""),
  );
  const links = (list: string[], i: number) =>
    list.map((item) => (
      <button type="button" key={item} onClick={() => choose(i, item)}>
        {item}
      </button>
    ));
  return (
    <div className="portal">
      <div className="mast">
        <div className="identity">
          <strong>
            GREAVES<small>Empowering Lives</small>
          </strong>
        </div>
        <nav aria-label="Primary">
          <button aria-current={master||historyOpen||center?undefined:"page"} onClick={() => {navigateIndex(false);choose(0)}}>
            <Search />
            Parts Search
          </button>
          <button aria-current={historyOpen===true?"page":undefined} onClick={goHistory}>
            <History />
            Order History
          </button>
          <button aria-current={historyOpen==="downloads"?"page":undefined} onClick={()=>{navigateIndex(false);showHistory("downloads");window.scrollTo(0,0)}}>
            <Download /> Downloads
          </button>
          <Masters active={!!master} open={page=>{navigateIndex(false);setMaster(page)}}/>
        </nav>
        <div className="tools">
          <button aria-label="Favorites" aria-pressed={favorites} onClick={goFavorites}>
            <Star color={favorites?"#ffc43a":"currentColor"} fill={favorites?"#ffc43a":"none"} />
          </button>
          <button aria-label={`Cart, ${cart.length} items`} aria-haspopup="dialog" onClick={()=>setCartDrawerOpen(true)}>
            <ShoppingCart />
            <sup>{cart.length}</sup>
          </button>
          <button
            aria-label={`Notifications, ${unread} unread`}
            aria-pressed={center}
            onClick={goNotifications}
          >
            <Bell />
            {unread>0&&<sup>{unread}</sup>}
          </button>
          <button aria-label="Vijay Kumar" onClick={() => open("Vijay Kumar")}>
            <img src="/dealer.png" alt="" />
            <span className="largeOnly">
              Vijay Kumar<small>DL-4209 · North Zone</small>
            </span>
          </button>
          <div className="logout">
            <button aria-label="Logout" onClick={logout}><LogOut /></button>
            <span role="tooltip">Logout</span>
          </div>
        </div>
      </div>
      {master?<PartMaster key={master} alternate={master==="alternate"} back={()=>{navigateIndex(false);choose(0)}} add={addToCart} stars={stars}
       star={key=>save({...saved,items:stars.includes(key)?stars.filter(x=>x!==key):[key,...stars]})}
       view={p=>{navigateIndex(true);setTarget({n:p.n,frame:false,ref:p.ref})}}/>:
       historyOpen==="downloads"?<Downloads back={()=>{navigateIndex(false);choose(0)}}/>:
       historyOpen==="reports"?<Reports back={()=>{navigateIndex(false);choose(0)}} add={addToCart}/>:historyOpen?<Orders reorder={items=>{
        try{setCart(merge(cart,items));setCartDrawerOpen(true)}
        catch(error){setNotice(String(error));open('Cart update failed')}
       }} back={()=>{navigateIndex(false);choose(0)}} add={addToCart}
        view={line=>{navigateIndex(true);setTarget({frame:false,n:line.n,ref:line.ref})}}/>:
       center?<Notifications viewOrder={goHistory} alerts={alerts} update={setAlerts} back={()=>{navigateIndex(false);choose(0)}}
        diagram={ref=>{navigateIndex(true);setTarget({frame:false,n:1,ref})}}
        reorder={()=>addToCart("Air Filter & Intake Manifold")}/>:
       cartOpen?<Cart lines={cart} update={setCart} stars={stars} star={key=>save({...saved,items:stars.includes(key)?stars.filter(x=>x!==key):[key,...stars]})} back={()=>{navigateIndex(false);choose(0)}} view={item=>{navigateIndex(true);setTarget({...item,frame:!!item.frame})}}/>:favorites ? <Favorites saved={saved} save={save} add={addToCart} back={()=>{navigateIndex(false);choose(0)}} view={item=>{navigateIndex(true);setTarget({...item,frame:!!item.frame})}}/> :
       indexOpen==='gensets'?<Gensets home={()=>{navigateIndex(false);choose(0)}} categories={()=>navigateIndex(false)}
         renderIndex={(name,returnToModels)=><Plates category={name} back={()=>navigateIndex(false)} returnToModels={returnToModels}
          stars={stars} star={name=>save({...saved,items:stars.includes(name)?stars.filter(x=>x!==name):[name,...stars]})} add={addToCart}/>}/>:
       indexOpen ? <Plates category={category} target={target} back={()=>{navigateIndex(false);setDirectory(directory)}} stars={stars}
       star={name=>save({...saved,items:stars.includes(name)?stars.filter(x=>x!==name):[name,...stars]})}
       add={addToCart}/> :
      directory!==null?<Directory initial={directory} back={()=>navigateIndex(false)} add={addToCart}
        catalog={(name,plate)=>{
          setDirectory(name)
          navigateIndex(true,name==='G-12-II'?'APB Diesel Generator':name)
          if(plate)setTarget({frame:false,n:plate})
        }}/>:
      <div role="main" className={sidebar?'catalog sidebarSearch':'catalog'}>
        <div className="layoutRow">
          {sidebar&&<span>Home　/　Parts Search</span>}
          <div role="group" aria-label="Parts Search layout" className="layoutSwitch">
            <button aria-pressed={!sidebar} onClick={()=>setSidebar(false)} title="Grid layout"><LayoutGrid/>UI 1</button>
            <button aria-pressed={sidebar} onClick={()=>setSidebar(true)} title="Sidebar layout"><PanelLeft/>UI 2</button>
          </div>
        </div>
        <div className="intro">
          <h1>Find Genuine Greaves Parts & Engines</h1>
          <div className="cert">
            <BadgeCheck />
            45,000+ Certified OEM Parts • Real-time
            <span className="largeOnly"> Warehouse</span> Stock
            <span className="largeOnly">　•　CPCB IV+ Compliant</span>
          </div>
        </div>
        {sidebar&&<p className="searchCaption">Select your preferred search method to access official OEM components, service kits and technical diagrams.</p>}
        <div className="methodPanel">
        <h2 className="largeOnly">Select Search By</h2>
        <div className="methods">
          {methods.map(({ name, icon: Icon, action }, i) => (
            <button
              key={name}
              aria-pressed={method === i}
              onClick={() => choose(i)}
            >
              <Icon />
              <span>
                {name}
                {i === 1 && <span className="largeOnly"> & Categories</span>}
                {sidebar&&method===i&&<CircleCheck className="methodCheck"/>}
              </span>
              <span className="action">
                {action}
                <ArrowRight />
              </span>
              {method === i && <CircleCheck className="tick" />}
            </button>
          ))}
        </div>
        </div>
        <div className="searchContent">
        {method===2 ? <PartSearch add={addToCart} openDiagram={()=>{navigateIndex(true);setTarget({frame:false,n:1})}}/> : <>
        <form
          className="finder"
          onSubmit={(e) => {
            e.preventDefault();
            if (method === 0) {setDirectory(query.trim());window.scrollTo(0,0)}
          }}
        >
          {sidebar&&<h3 className="methodLabel">Selected Method: {methods[method].name} Search</h3>}
          {method === 1 ? (
            <Categories openIndex={name=>name==='APB Diesel Generator'?browseGensets():navigateIndex(true,name)} query={query} update={value => {setQuery(value); setTerm(null)}}
              />
          ) : <>
          <div className="lookup engineLookup">
            <div>
              <Search />
              <input
                ref={input}
                id="lookup"
                aria-label={methods[method].name + " Search"}
                placeholder={methods[method].hint}
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setTerm(null);
                }}
              />
            </div>
            <button aria-label="Search" title="Search">
              <Search />
              <span>Search</span>
            </button>
            <button
              type="button"
              aria-label="Clear"
              title="Clear"
              onClick={() => {
                choose(method);
                input.current?.focus();
              }}
            >
              <RotateCcw /><span>Clear</span>
            </button>
          </div>
          <div className="chips">Popular: {links(popular[method], method)}</div>
          </>}
          {term !== null && (
            <div className="results" role="status">
              {!term ? (
                "Enter a search term."
              ) : !matches.length ? (
                <>No matches for “{term}” in the demo catalogue.</>
              ) : (
                <>
                  <b>Demo results</b>
                  {matches.map(([model, part, number]) => (
                    <div key={number}>
                      {model} · {part} · {number}
                    </div>
                  ))}
                </>
              )}
            </div>
          )}
        </form>
        <h2>Recent Activity & Quick Links</h2>
        <div className="quick">
          <div>
            Recently Viewed Models<div>{links(models, 0)}</div>
          </div>
          <div>
            Fast-Moving Parts<div>{links(parts, 1)}</div>
          </div>
        </div>
        </>}
        </div>
      </div>}
      <div className="base">
        Greaves Cotton Limited © 2026. All rights reserved.　•　Privacy
        Policy　•　Terms of Service　•　Authorized Partner Portal
        <div className="portalCredit">
          Powered by
          <img src="/gold-squirrel.png" alt="Gold Squirrel" width="288" height="100" />
        </div>
      </div>
      {cartDrawerOpen&&<ReorderDrawer lines={cart} update={setCart} close={()=>setCartDrawerOpen(false)} view={()=>{setCartDrawerOpen(false);goCart()}}/>}
      <dialog ref={dialog}>
        <button aria-label="Close" onClick={() => dialog.current?.close()}>
          <X />
        </button>
        <b>{menu}</b>
        
        {(menu==='Cart update failed'?[notice]:menus[menu])?.map((x) => (
          <p key={x}>{x}</p>
        ))}
        {menu === "Vijay Kumar" && (
          <button className="exit" onClick={logout}>
            Sign out
          </button>
        )}
      </dialog>
    </div>
  );
}

