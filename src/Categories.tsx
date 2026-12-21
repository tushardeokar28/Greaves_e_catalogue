import { useState } from "react";
import { ArrowRight, LayoutGrid, List, Search } from "lucide-react";

const categories = [
  ["APB Diesel Generator", "Gen-set Parts, Acoustic Enclosures, Control Systems & Alternators", "12,400+ Parts"],
  ["Industrial Engine", "Industrial Components, Pumpsets, Power Take-Off Units", "8,800+ Parts"],
  ["Farm Equipment Business", "Power Tillers, Weeders, Pumpsets & Farm Engine Spares", "5,200+ Parts"],
  ["Automotive & Commercial", "Light Vehicle Engines, Gearbox, Clutch & Transmission Spares", "6,400+ Parts"],
  ["Marine Engines", "Marine Propulsion, Auxiliary Engines, Heat Exchangers & Gearboxes", "3,100+ Parts"],
  ["Service & Overhaul Kits", "Periodic Maintenance Kits, Filter Packs, Gaskets & Belts", "2,500+ Kits"],
];

function normalize(text: string) {
  return text.toLowerCase().replace(/[^a-z0-9]/g, "");
}

export default function Categories({ query, update, openIndex }: {
  openIndex: (name:string) => void;
  query: string;
  update: (text: string) => void;

}) {
  const [list, setList] = useState(false);
  const visible = categories.filter(([name, description]) =>
    normalize(name + description).includes(normalize(query)));
  return <>
    <div className="category-tools">
      <b>ENGINE PARTS SEARCH</b>
      <button type="button" aria-label="Grid View" aria-pressed={!list} onClick={() => setList(false)}>
        <LayoutGrid />{!list && "Grid View"}
      </button>
      <button type="button" aria-label="List View" aria-pressed={list} onClick={() => setList(true)}>
        <List />{list && "List View"}
      </button>
    </div>
    <div className="lookup"><div>
      <Search />
      <input type="search" aria-label="Search within categories"
        placeholder="Search within categories (e.g., genset parts, power tillers, pumps)..."
        value={query} onChange={event => update(event.target.value)} />
    </div></div>
    <div className={list ? "categories list-view" : "categories"}>
      {visible.map(category => {
        const [name, , count] = category;
        const index = categories.indexOf(category);
        return <button type="button" className="categoryCard" key={name} onClick={()=>openIndex(name)}>
            <img src={`/category-${index}.png`} alt="" />
            <span className="category-copy">
              <strong>{name}</strong><span>{count}</span>
            </span>
            <span className="explore">Explore Parts <ArrowRight /></span>
          </button>
      })}
    </div>
    {!visible.length && <div role="status">No matching categories. <button type="button" onClick={() => update("")}>Clear search</button></div>}
  </>;
}

