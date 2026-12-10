import {notFound} from 'next/navigation';import {products} from '../../../lib/db.mjs';import Catalog from '../../../components/Catalog';
const find=s=>products().flatMap(p=>p.categories).find(c=>c.slug===s);
export async function generateMetadata({params}){const {slug}=await params;const c=find(slug);return {title:c?.name,description:c?.description,alternates:{canonical:'/product-category/'+slug+'/'}}}
export default async function Page({params,searchParams}){const c=find((await params).slug);if(!c)notFound();return <Catalog category={c} query={await searchParams}/>}