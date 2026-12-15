import AboutPage from '../../components/AboutPage';
import BuilderContent from '../../components/BuilderContent';
import DepotMap from '../../components/DepotMap';
import TitleBand from '../../components/TitleBand';
import design from '../../data/design.json';
import Link from 'next/link';import {notFound} from 'next/navigation';
import {pages,findPage} from '../../lib/db.mjs';import {products} from '../../lib/catalog.mjs';import {url} from '../../lib/shared.mjs';import {aliases} from '../../lib/paths.mjs';import Wishes from '../../components/Wishes';
export const dynamic='force-dynamic';
const extra={kontakt:'Kontakt',informationen:'Informationen & Service','container-masse':'Containermaße vergleichen'};
const descriptions={
  'uber-uns':'Wie Hahn Container als Onlinehändler arbeitet. Wir beschaffen Container nach Bestellung über Lieferpartner und koordinieren die Lieferung.',
  kontakt:'Hahn Container per Telefon, E-Mail oder Kontaktformular erreichen. An der Kontaktadresse in Goslar sind keine Besichtigungen oder Abholungen möglich.',
  faqs:'Antworten zu Bestellung, Beschaffung über unsere Lieferpartner, Anlieferung und Zahlung bei Hahn Container.',
  versandbedingungen:'So organisieren wir den Transport vom Lieferpartner zu Ihnen. Informationen zu Lieferzeiten, Zufahrt, Entladung und Kosten.',
  'reparaturen-und-wartung':'Hinweise zur Wartung von Kühlcontainern. So melden Sie eine Störung oder einen möglichen Garantiefall bei Hahn Container.'
};
export async function generateMetadata({params}){const {slug}=await params,p=findPage(slug);return {title:extra[slug]||p?.seo.title||p?.name,description:descriptions[slug]||p?.seo.description||undefined,alternates:{canonical:'/'+slug+'/'}}}
async function Dimensions(){let list=(await products()).filter(p=>p.dimensions['Länge']&&p.dimensions.Breite&&p.dimensions['Höhe']).sort((a,b)=>Number(a.dimensions['Länge'])-Number(b.dimensions['Länge']));return <><p>Außenmaße der Modelle mit hinterlegten Maßangaben. Für die Anlieferung zählt zusätzlich der Platz für Lkw und Entladung.</p><div className="table-scroll"><table><thead><tr>{['Modell','Länge (cm)','Breite (cm)','Höhe (cm)'].map(n=><th key={n}>{n}</th>)}</tr></thead><tbody>{list.map(p=><tr key={p.id}><td><Link href={url(p)}>{p.name}</Link></td>{['Länge','Breite','Höhe'].map(k=><td key={k}>{p.dimensions[k]}</td>)}</tr>)}</tbody></table></div><p><Link href="/versandbedingungen/">Lieferung und Entladung planen</Link></p></>}
const excluded=new Set(['mein-konto','der-blog','wunschliste','warenkorb','kasse','geschaft']);
function Directory(){return <div className="directory">{pages().filter(p=>!excluded.has(p.slug)&&!aliases['/'+p.slug+'/']).map(p=><Link key={p.id} href={'/'+p.slug+'/'}>{p.name} </Link>)}<Link href="/container-masse/">Containermaße vergleichen </Link><Link href="/kontakt/">Kontakt </Link></div>}
export default async function Page({params}){const {slug}=await params,p=findPage(slug),title=extra[slug]||p?.name;if(!title)notFound();let body;
 if(slug==='uber-uns')return <AboutPage blocks={design.pages[slug]}/>;
 switch(slug){
 case 'informationen':body=<Directory/>;break;
 case 'kontakt':body=<><BuilderContent blocks={design.pages['kontaktieren-sie-uns']}/><DepotMap/></>;break;
 case 'container-masse':body=<Dimensions/>;break;
 case 'versandbedingungen':body=<><BuilderContent blocks={design.pages[slug]}/><p><Link href="/container-masse/">Containermaße für die Anlieferung vergleichen</Link> · <Link href="/angebot/">Sonderentladung anfragen</Link></p></>;break;
 case 'mehrwertsteuer-und-abgaben':body=<><BuilderContent blocks={design.pages[slug]}/><aside className="builder-callout"><h2>Beispiel für die Standardlieferung</h2><p>1.100,00 € Warenwert netto + 370,00 € Lieferung und Entladung netto + 279,30 € MwSt. = 1.749,30 € brutto.</p></aside></>;break;
 case 'wunschliste':body=<Wishes catalog={await products()}/>;break;
 case 'der-blog':body=<><h2>Nichts gefunden</h2><p>Es wurden keine Beiträge gefunden. Vielleicht hilft eine Suche, einen verwandten Beitrag zu finden.</p><form className="wp-search" action="/der-blog/"><input aria-label="Nach Beiträgen suchen" type="search" name="s" placeholder="Nach Beiträgen suchen"/><button className="wp-button">Suchen</button></form></>;break;
 default:body=design.pages[slug]?<BuilderContent blocks={design.pages[slug]}/>:<div className="prose" dangerouslySetInnerHTML={{__html:p.body}}/>
 }
 const template=design.templates[slug==='kontakt'?'kontaktieren-sie-uns':slug]||{};
 return <div className="wp-page-surface">{template.titleHidden?<h1 className="sr-only">{title}</h1>:<TitleBand title={title} href={'/'+slug+'/'}/>}<div className={'wp-wrap wp-page-columns '+(template.fullWidth?'is-full':'')}><article className={'wp-resource resource-'+slug}>{body}{!['informationen','wunschliste'].includes(slug)&&<div className="resource-end"><Link href="/geschaft/">Container im Sortiment ansehen </Link><Link href="/informationen/">Alle Informationen</Link></div>}</article>{!template.fullWidth&&<aside className="wp-page-sidebar"><h2>Aktuelle Beiträge</h2><Link href="/der-blog/">Zum Blog</Link><h2>Service</h2><Link href="/versandbedingungen/">Versandbedingungen</Link><Link href="/kontakt/">Kontaktieren Sie uns</Link></aside>}</div></div>}
