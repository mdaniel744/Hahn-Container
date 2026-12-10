'use client';
import { useState } from 'react';
import { SlidersHorizontal, Plus, Minus } from 'lucide-react';

export default function FilterPanel({ children, count }) {
  const [open, setOpen] = useState(false);
  return <aside className={'catalog-filter '+(open?'expanded':'')}>
    <button className="filter-mobile" onClick={()=>setOpen(!open)} aria-expanded={open} aria-controls="catalog-filter-fields"><SlidersHorizontal size={16}/> Filter &amp; Sortierung {count>0&&<b>{count}</b>}{open?<Minus size={16}/>:<Plus size={16}/>}</button>
    <div className="filter-fields" id="catalog-filter-fields"><h3><SlidersHorizontal size={17}/> Filter &amp; Sortierung</h3>{children}</div>
    <noscript><style>{'.filter-mobile{display:none!important}.catalog-filter .filter-fields{display:block!important}'}</style></noscript>
  </aside>;
}
