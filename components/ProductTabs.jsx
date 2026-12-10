'use client';
import {useState} from 'react';
export default function ProductTabs({sections}) {
  const [active,select]=useState(0);
  return <div className="wp-product-tabs"><div className="wp-tab-row" role="tablist" aria-label="Produktinformationen">{sections.map(({title},i)=><button key={i} type="button" id={'product-tab-'+i} role="tab" aria-selected={active===i} aria-controls={'product-panel-'+i} tabIndex={active===i?0:-1} onClick={()=>select(i)} onKeyDown={e=>{if(!['ArrowLeft','ArrowRight'].includes(e.key))return;e.preventDefault();const j=(i+(e.key==='ArrowLeft'?sections.length-1:1))%sections.length;select(j);document.getElementById('product-tab-'+j)?.focus()}}>{title}</button>)}</div>{sections.map(({content},i)=><section key={i} className="wp-tab-panel prose" hidden={i!==active} role="tabpanel" id={'product-panel-'+i} aria-labelledby={'product-tab-'+i}>{content}</section>)}</div>;
}
