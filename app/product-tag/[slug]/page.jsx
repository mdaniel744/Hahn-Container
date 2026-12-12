import Link from 'next/link';
import {notFound} from 'next/navigation';
import {cache} from 'react';
import {products} from '../../../lib/catalog.mjs';
import {tagPath} from '../../../lib/product-seo.mjs';
import {absolute} from '../../../lib/site.mjs';
import Card from '../../../components/Card';
import Crumbs from '../../../components/Crumbs';

export const revalidate = 60;
export async function generateStaticParams() { return []; }
const archive = cache(async slug => {
  const matches = (await products()).filter(p => p.tags.some(tag => tag.slug === slug));
  if (!matches.length) return null;
  return {name:matches[0].tags.find(tag => tag.slug === slug).name, matches};
});

export async function generateMetadata({params}) {
  const {slug} = await params, tag = await archive(slug);
  if (!tag) return {};
  const description = 'Container zum Schlagwort „' + tag.name + '“: ' +
    tag.matches[0].name + (tag.matches.length > 1 ? ' und weitere Modelle.' : '.');
  const canonical = tagPath(slug);
  return {title:tag.name, description, alternates:{canonical},
    openGraph:{type:'website', title:tag.name, description, url:absolute(canonical)}};
}

export default async function Page({params}) {
  const {slug} = await params, tag = await archive(slug);
  if (!tag) notFound();
  return <div className="wp-product-page"><div className="wp-wrap">
    <Crumbs items={[[ 'Geschäft', '/geschaft/' ],[tag.name, tagPath(slug)]]}/>
    <h1>{tag.name}</h1>
    <div className="grid">{tag.matches.map(p => <Card key={p.id} p={p}/>)}</div>
    <p><Link href="/geschaft/">Alle Container ansehen</Link></p>
  </div></div>;
}
