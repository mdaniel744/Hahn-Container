import Link from 'next/link';
import { Boxes, Hammer, Truck } from 'lucide-react';
import Crumbs from './Crumbs';
import BuilderContent from './BuilderContent';
import { displaySrc } from '../lib/pictures.mjs';

const icons=[Truck,Hammer,Boxes];
function Photo({image,eager=false}){
  return <img src={displaySrc(image)} alt={image.alt||'Container von Hahn Container'} width="800" height="560" decoding="async" loading={eager?'eager':'lazy'} fetchPriority={eager?'high':undefined}/>;
}
export default function AboutPage({blocks}){
  const [first,second,services,contact,...rest]=blocks;
  const intro=first?.children?.[0]?.children?.[0];
  const pictures=first?.children?.slice(1).flatMap(col=>col.children||[])||[];
  const leadPhoto=second?.children?.[0]?.children?.[0]?.picture;
  const mission=second?.children?.[1]?.children||[];
  const serviceItems=services?.children?.flatMap(col=>col.children||[])||[];
  if(!intro?.after||!leadPhoto||pictures.some(p=>!p.picture)||!serviceItems.length||serviceItems.some(p=>p.kind!=='info')){
    return <article className="wp-wrap wp-resource"><h1>Über uns</h1><BuilderContent blocks={blocks}/></article>;
  }
  const callout=contact?.children?.[0]?.children?.[0];
  const originalContact=callout?.children?.[0]?.html || '';
  const section=originalContact.match(/<h2>(.*?)<\/h2>[\s\S]*?<ul>([\s\S]*?)<\/ul>\s*Öffnungszeiten:\s*([\s\S]*)/i);
  const entries=section ? [...section[2].matchAll(/<li><strong>([^<]+)<\/strong>:\s*([^<]+)<\/li>/g)].map(m=>[m[1].trim(),m[2].trim()]) : [];
  const question='Was zeichnet Hahn Container aus?';
  const boundary=intro.after.indexOf(question);
  const lead=boundary<0?intro.after:intro.after.slice(0,boundary).trim();
  const story=boundary<0?'':intro.after.slice(boundary+question.length).trim();
  return <article className="about-page">
    <section className="about-hero"><div className="wp-wrap about-hero-inner"><div>
      <Crumbs items={[[intro.title,'/uber-uns/']]}/>
      <p className="about-company">Hahn Container GmbH</p><h1>{intro.title}</h1><p className="about-lead">{lead}</p>
      <div className="about-actions"><Link href="/geschaft/" className="wp-button">Container entdecken</Link><Link href="/kontakt/">Kontakt aufnehmen</Link></div>
    </div><figure><Photo image={leadPhoto} eager/></figure></div></section>
    <div className="wp-wrap about-body">
      <section className="about-story">{story&&<div><h2>{question}</h2><p>{story}</p></div>}
        <div className="about-pictures">{pictures.map(p=><figure key={p.picture.id}><Photo image={p.picture}/></figure>)}</div></section>
      <section className="about-mission"><BuilderContent blocks={mission.filter(b=>b.kind!=='rule')}/><Link href="/garantiebedingungen/">Garantiebedingungen ansehen</Link></section>
      <div className="about-services">{serviceItems.map((s,i)=>{const Icon=icons[i%icons.length];return <section key={s.title}><Icon size={24} aria-hidden="true"/><h2>{s.title}</h2><BuilderContent blocks={s.children}/></section>;})}</div>
      <section className="about-contact"> {section && entries.length===3 ? <>
        <h2>{callout.title}</h2><p>{section[1]}</p>
        <div className="about-contact-info"><dl>{entries.map(([label,value])=><div key={label}><dt>{label}</dt><dd>{label==='E-Mail'?<a href={'mailto:'+value}>{value}</a>:label==='Telefon'?<a href={'tel:'+value.replace(/[^+0-9]/g,'')}>{value}</a>:value}</dd></div>)}</dl>
        <div><h3>Öffnungszeiten</h3><ul>{section[3].trim().split(/\n+/).map(line=><li key={line}>{line.trim().replace(/,$/,'')}</li>)}</ul></div></div>
      </>:<BuilderContent blocks={contact?[contact]:[]}/>}<Link href="/kontakt/" className="wp-button">Kontakt aufnehmen</Link></section>
      <BuilderContent blocks={rest}/>
    </div>
  </article>;
}
