import {notFound} from 'next/navigation';import {findCategory} from '../../../lib/catalog.mjs';import {siteUrl} from '../../../lib/site.mjs';import Catalog from '../../../components/Catalog';
export const revalidate=60;
export async function generateMetadata({params}){const {slug}=await params,c=await findCategory(slug);if(!c)return {};const title=c.metaTitle||c.name,description=c.metaDescription||c.description||undefined,canonical='/product-category/'+slug+'/';
 return {title:c.metaTitle?{absolute:c.metaTitle}:c.name,description,alternates:{canonical},openGraph:{type:'website',title,description,url:siteUrl+canonical,...(c.image?{images:[c.image.src]}:{})}}}
export default async function Page({params,searchParams}){const c=await findCategory((await params).slug);if(!c)notFound();return <Catalog category={c} query={await searchParams}/>}
