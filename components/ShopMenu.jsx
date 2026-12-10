'use client';
import Link from 'next/link';
import { useEffect, useRef } from 'react';
import { Minus, Plus } from 'lucide-react';

const names = {
  '10ft-container':'10-Fuß-Container', '20ft-container':'20-Fuß-Container', '40ft-container':'40-Fuß-Container',
  'container-mit-offener-seite':'Offene Seitencontainer', 'container-mit-doppeltur':'Doppeltür-Container',
  'standard-schiffscontainer':'Gebrauchte Seecontainer'
};

export default function ShopMenu({categories,panel,setPanel,path,opener}) {
  const timer=useRef(null), trigger=useRef(null), popover=useRef(null), pinned=useRef(false);
  const mobile=panel==='menu'||panel==='menu-categories';
  const open=panel==='categories'||panel==='menu-categories';
  function cancel(){clearTimeout(timer.current);}
  function dismiss(){cancel();pinned.current=false;setPanel(mobile?'menu':'');}
  function follow(){cancel();pinned.current=false;setPanel('');}
  function hover(e){
    cancel();
    if(open || e.pointerType!=='mouse' || !window.matchMedia('(min-width:831px) and (hover:hover)').matches)return;
    timer.current=setTimeout(()=>{opener.current=trigger.current;pinned.current=false;setPanel('categories');},85);
  }
  function leave(e){
    cancel();
    if(e.pointerType==='mouse' && !mobile && !pinned.current && !popover.current?.contains(document.activeElement))
      timer.current=setTimeout(()=>setPanel(p=>p==='categories'?'':p),180);
  }
  function press(){
    cancel();
    if(open && (mobile || pinned.current)){dismiss();return;}
    pinned.current=true;opener.current=trigger.current;setPanel(mobile?'menu-categories':'categories');
  }
  useEffect(()=>()=>clearTimeout(timer.current),[]);
  useEffect(()=>{if(!open)pinned.current=false;},[open]);
  const bySize=categories.filter(c=>/^\d+ft-container$/.test(c.slug)).sort((a,b)=>parseInt(a.slug)-parseInt(b.slug));
  const other=categories.filter(c=>!bySize.includes(c));
  return <div className="shop-link" onPointerEnter={hover} onPointerLeave={leave} onBlur={e=>{if(open&&e.relatedTarget&&!e.currentTarget.contains(e.relatedTarget)){dismiss();}}}>
    <Link href="/geschaft/" aria-current={path.startsWith('/geschaft')||path.startsWith('/product-category')?'page':undefined} onClick={follow}>Geschäft</Link>
    <button ref={trigger} type="button" className="shop-toggle" aria-label="Container-Kategorien" aria-controls="shop-choices" aria-expanded={open} onClick={press} onKeyDown={e=>{
      if(e.key==='ArrowDown'){e.preventDefault();cancel();pinned.current=true;opener.current=trigger.current;setPanel(mobile?'menu-categories':'categories');requestAnimationFrame(()=>popover.current?.querySelector('a')?.focus());}
    }}>{open?<Minus size={14}/>:<Plus size={14}/>}</button>
    <div id="shop-choices" ref={popover} className={'shop-popover '+(open?'is-open':'')} inert={!open} aria-hidden={!open}>
      <div className="shop-pop-inner">
        <div className="shop-groups">{[[bySize,'Nach Größe'],[other,'Weitere Kategorien']].map(([list,label])=><section key={label}><h2>{label}</h2>
          {list.map(c=><Link onClick={follow} href={'/product-category/'+c.slug+'/'} key={c.slug}>{open&&c.thumb&&<img src={c.thumb} width="54" height="40" alt="" decoding="async"/>}<span>{names[c.slug]||c.name}</span></Link>)}
        </section>)}</div>
        <div className="shop-menu-foot"><Link href="/geschaft/" onClick={follow}>Alle Container ansehen</Link><Link href="/container-masse/" onClick={follow}>Maße vergleichen</Link></div>
      </div>
    </div>
  </div>;
}
