import {displaySrc,thumbSrc} from '../lib/pictures.mjs';
import Link from 'next/link';
import ContactForm from './ContactForm';
import ResourceTabs from './ResourceTabs';

export default function BuilderContent({blocks}) {
  return (blocks||[]).map((b,i)=><Block key={i} block={b}/>);
}
function Block({block:b}) {
  const kids=<BuilderContent blocks={b.children}/>;
  const heading=b.title&&<h2>{b.title}</h2>;
  const image=b.picture&&<img src={displaySrc(b.picture)} decoding="async" alt={b.picture.alt||b.title||''} loading="lazy"/>;
  const intro=<>{b.before&&<p className="wp-before">{b.before}</p>}{heading}{b.after&&<p>{b.after}</p>}</>;
  switch(b.kind){
    case 'row': return <div className={'builder-row'+(b.background?' builder-backdrop':'')} style={b.background?{backgroundImage:'url("'+displaySrc(b.background)+'")'}:undefined}>{kids}</div>;
    case 'column': return <div className="builder-column" style={{'--col-span':b.span||12}}>{kids}</div>;
    case 'text': return <div className="builder-text" dangerouslySetInnerHTML={{__html:b.html}}/>;
    case 'title': return <div className="builder-title">{intro}{kids}</div>;
    case 'image': return <figure className="builder-image">{image}{kids}</figure>;
    case 'gallery': return b.pictures?.length?<div className="builder-gallery">{b.pictures.map(p=><a href={p.src} key={p.id}><img src={thumbSrc(p)} decoding="async" alt={p.alt||b.title||''} loading="lazy"/></a>)}</div>:null;
    case 'banner': return <div className={'builder-banner'+(image?' has-photo':'')}>{image}<div>{intro}{kids}{b.href&&<Link className="wp-button" href={b.href}>{b.buttonText||b.title}</Link>}</div></div>;
    case 'info': return <div className="builder-info">{image}{intro}{kids}</div>;
    case 'button': return <Link className="wp-button" href={b.href}>{b.title}</Link>;
    case 'rule': return <hr/>;
    case 'callout': return <aside className="builder-callout">{intro}{kids}</aside>;
    case 'tabs':return <ResourceTabs entries={(b.children||[]).filter(n=>n.kind==='disclosure'&&n.children?.length).map((n,i)=>({title:/^Section(?: \d+)?$/.test(n.title)?('Projekt '+(i+1)):n.title,content:<BuilderContent blocks={n.children}/>}))}/>;
    case 'accordion': return <div className="builder-accordion">{kids}</div>;
    case 'disclosure': if(!b.children?.length)return null;return <details><summary>{b.title}</summary>{kids}</details>;
    case 'contact': return <ContactForm title=""/>;
    default:return <>{kids}</>;
  }
}
