'use client';
import {useId,useState} from 'react';
export default function ResourceTabs({entries}) {
  const prefix=useId(),[active,set]=useState(0);
  if(!entries.length)return null;
  return <div className="wp-resource-tabs"><div role="tablist" aria-label="Ausstattung und Beispiele">{entries.map((e,i)=><button key={i} type="button" role="tab" id={prefix+'t'+i} aria-controls={prefix+'p'+i} aria-selected={active===i} tabIndex={i===active?0:-1} onClick={()=>set(i)} onKeyDown={k=>{if(!['ArrowRight','ArrowLeft'].includes(k.key))return;k.preventDefault();const next=(i+(k.key==='ArrowRight'?1:entries.length-1))%entries.length;set(next);document.getElementById(prefix+'t'+next)?.focus()}}>{e.title}</button>)}</div>{entries.map((e,i)=><div key={i} role="tabpanel" id={prefix+'p'+i} aria-labelledby={prefix+'t'+i} hidden={active!==i}>{e.content}</div>)}</div>;
}
