import Link from 'next/link';
import {Structured} from './Crumbs';
export default function TitleBand({title,displayTitle,shop=false,catalog=false,href,commerce}) {
  const trail=[['Start','/'],...(shop?[['Geschäft','/geschaft/']]:[]),[title,href]];
  const bread=<Structured data={{'@context':'https://schema.org','@type':'BreadcrumbList',itemListElement:trail.map(([name,path],i)=>({'@type':'ListItem',position:i+1,name,item:'https://hahncontainer.de'+path}))}}/>;
  if(commerce)return <div className="wp-steps-band"><h1 className="sr-only">{title}</h1><nav className="wp-checkout-steps" aria-label="Bestellablauf"><Link href="/warenkorb/" aria-current={commerce==='cart'?'step':undefined}>Warenkorb</Link><span aria-hidden="true">/</span><Link href="/kasse/" aria-current={commerce==='order'?'step':undefined}>Kasse</Link><span aria-hidden="true">/</span><span>Bestellung abgeschlossen</span></nav>{bread}</div>;
  return <div className={'wp-title-band '+(catalog?'is-catalog':'is-page')}>{catalog&&<div className="wp-title-photo" aria-hidden="true"/>}<div className="wp-wrap wp-title-line"><h1>{displayTitle||title}</h1><nav aria-label="Brotkrumen">{trail.map(([label,path],i)=><span key={path}>{i>0&&' / '}{i===trail.length-1?label:<Link href={path}>{label}</Link>}</span>)}</nav></div>{bread}</div>;
}
