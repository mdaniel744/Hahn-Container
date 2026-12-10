'use client';
import Link from 'next/link';
import {useEffect,useRef,useState} from 'react';
import {useRouter} from 'next/navigation';
import {Heart, ShoppingCart} from 'lucide-react';
import {euro,url} from '../lib/shared.mjs';
import {addItem} from '../lib/cart';

const selections=[
  [10420,11156,10743,10724,10711,11819,11814,11810],
  [10407,10420,10397,11766,11183,10724,11779,10398],
  [10414,11183,10805,10760,10417,11774,11766,10398]
];
const labels=['New','Featured','Top Sellers'];
function ordered(catalog,ids) {
  // Curated WordPress ids, matched on the dashboard reference number; the rest follow.
  const picked=ids.map(ref=>catalog.find(p=>p.ref===ref)).filter(Boolean);
  return [...picked,...catalog.filter(p=>!picked.includes(p))];
}

export function ShopTile({p, wide=false}) {
  const router=useRouter();
  const [saved,setSaved]=useState(false);
  const [error,setError]=useState('');
  useEffect(()=>{
    function refresh(){try{setSaved(JSON.parse(localStorage.getItem('hahn-wishes')||'[]').includes(p.id))}catch{setSaved(false)}}
    refresh();window.addEventListener('hahn-wishes',refresh);window.addEventListener('storage',refresh);
    return ()=>{window.removeEventListener('hahn-wishes',refresh);window.removeEventListener('storage',refresh)};
  },[p.id]);
  function wish(){
    const list=JSON.parse(localStorage.getItem('hahn-wishes')||'[]');
    localStorage.setItem('hahn-wishes',JSON.stringify(list.includes(p.id)?list.filter(id=>id!==p.id):[...list,p.id]));
    window.dispatchEvent(new Event('hahn-wishes'));
  }
  function buy(){
    if(p.variable){router.push(url(p));return}
    try{addItem({id:p.id,qty:1});router.push('/kasse/')}catch(e){setError(e.message)}
  }
  const discount=p.regular>p.price?Math.round(100*(1-p.price/p.regular)):0;
  return <article className="wp-tile"><Link className="wp-tile-picture" href={url(p)} aria-label={p.name}><img src={p.photo} srcSet={p.thumb ? p.thumb+' 240w, '+p.photo+' 620w' : undefined} sizes={(wide?'(max-width:720px) 94vw, ':'(max-width:720px) 47vw, ')+'(max-width:1100px) 30vw, 355px'} alt={p.alt} loading="lazy" decoding="async"/>{discount>0&&<em>−{discount}%</em>}</Link>
    <div className="wp-tile-info">{p.size && <small className="tile-facts">{p.size} Fuß{p.condition && " · "+p.condition.replace("Neuer (One Trip)","Neu (One Trip)").replace("Gebrauchte","Gebraucht")}</small>}{p.badge&&<span className="chip">{p.badge}</span>}<Link href={url(p)} className="wp-tile-name">{p.name}</Link>
      <div className="wp-tile-price">{discount>0&&<del>{euro(p.regular)}</del>} <strong>{p.variable?'ab ':''}{euro(p.price)}</strong> <small>netto</small>{p.rating>0&&<span aria-label={p.rating+' von 5 Sternen'}> ★ {p.rating}/5</span>}</div>
      <div className="wp-tile-actions"><Link href={p.variable?url(p):'/angebot/?id='+p.id+'&qty=1'}>Angebot anfordern</Link>
      <button disabled={!p.available} onClick={buy} aria-label={p.variable?'Ausführung auswählen':'In den Warenkorb'} title={p.variable?'Ausführung auswählen':'In den Warenkorb'}><ShoppingCart size={16}/></button><button onClick={wish} aria-pressed={saved} aria-label="Zur Wunschliste hinzufügen" title="Wunschliste"><Heart size={16} fill={saved?'currentColor':'none'}/></button></div>{error&&<small role="alert">{error}</small>}
    </div></article>;
}
export function Offers({catalog}){
  const [tab,setTab]=useState(0),[page,setPage]=useState(0);
  const list=ordered(catalog,selections[tab]),max=Math.ceil(list.length/8);
  function choose(i){setTab(i);setPage(0)}
  return <section className="wp-offers" aria-labelledby="offer-title"><div className="wp-offer-head"><h2 id="offer-title">Sonderangebot</h2><div role="tablist" aria-label="Sonderangebote">{labels.map((l,i)=><button key={l} role="tab" id={'offer-'+i} aria-controls="offer-results" aria-selected={i===tab} tabIndex={i===tab?0:-1} onKeyDown={e=>{if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();let n=(i+(e.key==='ArrowLeft'?2:1))%3;choose(n);document.getElementById('offer-'+n)?.focus()}}} onClick={()=>choose(i)}>{l}</button>)}</div><div className="wp-arrows"><button disabled={page===0} onClick={()=>setPage(page-1)} aria-label="Vorherige Angebote">Zurück</button><button disabled={page+1>=max} onClick={()=>setPage(page+1)} aria-label="Weitere Angebote">Weiter</button></div></div>
    <div className="wp-offer-grid" role="tabpanel" id="offer-results" aria-labelledby={'offer-'+tab}>{list.slice(page*8,page*8+8).map(p=><ShopTile p={p} key={p.id}/>)}</div></section>;
}
const cardTravelMs = 12000;

export function Highlights({catalog}) {
  const slides = ordered(catalog, selections[0]).slice(0, 5);
  const canLoop = slides.length > 3;
  const rail = useRef(null);
  const [running, setRunning] = useState(false);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    if (!canLoop) return;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const syncMotion = () => setRunning(!motion.matches);
    syncMotion();
    motion.addEventListener('change', syncMotion);
    const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting));
    observer.observe(rail.current);
    return () => {
      observer.disconnect();
      motion.removeEventListener('change', syncMotion);
    };
  }, [canLoop]);

  function seek(index, direction = 0) {
    const animations = rail.current.getAnimations({subtree: true})
      .filter(animation => animation.animationName === 'hahn-card-flow');
    if (!animations.length) return;
    const position = Number(animations[0].currentTime) / cardTravelMs;
    const next = direction ? Math.floor(position + 0.001) + direction : index;
    const time = ((next % slides.length + slides.length) % slides.length) * cardTravelMs;
    for (const animation of animations) animation.currentTime = time;
  }

  function revealFocused(event) {
    if (!canLoop || !event.target.matches(':focus-visible')) return;
    const card = event.target.closest('.wp-slide');
    if (!card) return;
    const bounds = card.getBoundingClientRect();
    const viewport = rail.current.getBoundingClientRect();
    if (bounds.left < viewport.left - 1 || bounds.right > viewport.right + 1) {
      seek(Number(card.dataset.index));
    }
  }

  return <div className="wp-featured" role="region" aria-label="Container zum Verkaufen" aria-roledescription="Karussell">
    <div ref={rail} className={'wp-slide-row' + (canLoop ? ' wp-slide-flow' : '')}
      data-moving={running && inView} onFocusCapture={revealFocused}
      style={{'--slide-count': slides.length, '--cycle': slides.length * cardTravelMs + 'ms'}}>
      {slides.map((p, index) => <div className="wp-slide" key={p.id} data-index={index}
        style={{'--delay': (index + 1 - slides.length) * cardTravelMs + 'ms'}}>
        <ShopTile p={p} wide/>
      </div>)}
    </div>
    {canLoop && <div className="wp-arrows">
      <button type="button" onClick={() => seek(null, -1)} aria-label="Vorherige Folie">Zurück</button>
      <button type="button" onClick={() => setRunning(value => !value)} aria-label={running ? 'Diashow pausieren' : 'Diashow starten'}>{running ? 'Pause' : 'Start'}</button>
      <button type="button" onClick={() => seek(null, 1)} aria-label="Nächste Folie">Weiter</button>
    </div>}
  </div>;
}
