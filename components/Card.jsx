import Link from 'next/link';

import {euro,url} from '../lib/shared.mjs';
export default function Card({p}){const image=p.images[0];return <Link className="card" href={url(p)}>
<div className="card-photo">{image?<img src={image.preview||image.src} alt={image.alt||p.name} loading="lazy"/>:<span>Bild auf Anfrage</span>}</div>
<div className="card-copy"><small>{[p.size&&p.size+' Fuß',p.condition||p.type].filter(Boolean).join(' · ')}</small>{p.badge&&<span className="chip">{p.badge}</span>}<h3>{p.name}</h3><strong>{p.variable?'ab ':''}{euro(p.price)}</strong> <small>netto</small></div></Link>}