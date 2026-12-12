"""Build a publishable snapshot from a single Hahn WPvivid backup set (Python stdlib)."""
import argparse, html, json, shutil
from decimal import Decimal
from html.parser import HTMLParser
from urllib.parse import urlsplit, unquote
from source import tables,php,Path,zipfile,io,re,defaultdict

parser=argparse.ArgumentParser()
parser.add_argument("folder",type=Path,help="Folder containing the three parts of one Hahn backup")
args=parser.parse_args()
root=Path(__file__).resolve().parents[1]
data=root/"data";data.mkdir(exist_ok=True)
public=root/"public";(public/"media").mkdir(parents=True,exist_ok=True)
db=tables(args.folder)
posts={r[0]:r for r in db['posts']}
meta=defaultdict(dict);old=defaultdict(list)
for _,i,k,v in db['postmeta']:
    meta[i][k]=v
    if k=='_wp_old_slug':old[i].append(v)
terms={r[0]:r for r in db['terms']}
taxonomy={r[0]:(r[2],terms[r[1]][1],terms[r[1]][2],r[3]) for r in db['term_taxonomy']}
relations=defaultdict(list)
for obj,tax,_ in db['term_relationships']:
    if tax in taxonomy:relations[obj].append(taxonomy[tax])
attrs={'pa_'+r[1]:r[2] for r in db['woocommerce_attribute_taxonomies']}
archives=[]
wanted=['.jpg','.jpeg','.webp','.png','.gif','.avif','.pdf']
def open_media():
    parts=sorted(args.folder.glob("hahncontainer*all.part*.zip"))
    if len(parts)!=3 or len({f.name.split('all.part')[0] for f in parts})!=1:raise SystemExit("Provide the three matching backup parts")
    for f in parts:
        with zipfile.ZipFile(f) as z:
            for n in z.namelist():
                if '_backup_uploads' in n:archives.append(zipfile.ZipFile(io.BytesIO(z.read(n))))
open_media()
filemap={n.removeprefix('uploads/'):z for z in archives for n in z.namelist() if n.startswith('uploads/')}
attachments={v['_wp_attached_file']:i for i,v in meta.items() if '_wp_attached_file' in v}
missing=set();copied={};dropped=set()
def asset(i,fallback=''):
    if not i or i not in posts:return None
    f=meta[i].get('_wp_attached_file','')
    if not f or Path(f).suffix.lower() not in wanted:return None
    if f not in filemap:missing.add(f);return None
    dst='/media/'+i+Path(f).suffix.lower()
    if f not in copied:(public/dst[1:]).write_bytes(filemap[f].read('uploads/'+f));copied[f]=dst
    label=meta[i].get('_wp_attachment_image_alt','')
    return {'id':int(i),'src':dst,'alt':label or fallback or posts[i][5]}
def public_product(r):
    return r[20]=='product' and r[7]=='publish' and not r[10] and not any(t=='product_visibility' and s in ('exclude-from-catalog','exclude-from-search') for t,n,s,d in relations[r[0]])
products=[r for r in posts.values() if public_product(r)]
pages=[r for r in posts.values() if r[20] in ('page','post') and r[7]=='publish' and not r[10]]
known={'/','/angebot/','/kontakt/','/container-masse/'}|{'/'+r[11]+'/' for r in pages}|{'/product/'+r[11]+'/' for r in products}|{'/product-category/'+s+'/' for t,n,s,d in taxonomy.values() if t=='product_cat'}
def safe_link(value):
    u=urlsplit(html.unescape(value));rel=unquote(u.path)
    if u.scheme in ('mailto','tel'):return value
    if u.netloc and u.hostname not in ('hahncontainer.de','www.hahncontainer.de'):return value if u.scheme=='https' else ''
    if '/wp-content/uploads/' in rel:
        i=attachments.get(rel.split('/uploads/')[-1]);a=asset(i)
        return a['src'] if a else ''
    if not rel and u.fragment:return '#'+u.fragment
    rel='/'+rel.strip('/')+'/' if rel.strip('/') else '/'
    if rel in known:return rel
    if value:dropped.add(rel)
    return ''
class Cleaner(HTMLParser):
    allowed=set('p ul ol li h2 h3 h4 strong em b i table thead tbody tr td th blockquote details summary br hr a'.split())
    def __init__(self):
        super().__init__();self.buf=[];self.skip=0;self.links=[]
    def handle_starttag(self,t,attributes):
        a=dict(attributes)
        if t in ('script','style','svg','form','button'):self.skip+=1
        if self.skip:return
        if t=='h1':t='h2'
        if t=='a':
            link=safe_link(a.get('href',''));self.links.append(bool(link))
            if link:self.buf.append('<a href="'+html.escape(link,quote=True)+'">')
        elif t in self.allowed:self.buf.append('<'+t+'>')
        elif t=='img':
            i=attachments.get(unquote(a.get('src','')).split('/uploads/')[-1].split('?')[0]);pic=asset(i)
            if pic:self.buf.append('<img loading="lazy" src="'+pic['src']+'" alt="'+html.escape(pic['alt'],quote=True)+'">')
    def handle_endtag(self,t):
        if t in ('script','style','svg','form','button'):self.skip=max(0,self.skip-1);return
        if self.skip:return
        if t=='h1':t='h2'
        if t=='a' and (not self.links or not self.links.pop()):return
        if t in self.allowed and t not in ('br','hr'):self.buf.append('</'+t+'>')
        elif t in ('div','article','section'):self.buf.append('\n')
    def handle_data(self,s):
        if not self.skip:self.buf.append(html.escape(s))
def clean(s):
    s=re.sub(r'&lt;(/?(?:strong|u|b|em))&gt;',r'<\1>',s,flags=re.I)
    def shortcode(m):
        tag,rest=m.group(1,2)
        fields=dict(re.findall(r'([\w_]+)="([^"]*)"',rest))
        title=html.escape(re.sub(r'<[^>]+>','',html.unescape(fields.get('title',''))))
        if tag in ('woodmart_title','woodmart_info_box','woodmart_accordion_item','vc_cta') and title:return '<h3>'+title+'</h3>'
        if tag=='vc_single_image':
            pic=asset(fields.get('image'))
            if pic:return '<img src="https://hahncontainer.de/wp-content/uploads/'+meta[str(pic['id'])]['_wp_attached_file']+'">'
        if tag.startswith('/'):return '\n'
        return ''
    s=re.sub(r'\[(/?(?:vc_\w+|woodmart_\w+|promo_banner|products?_\w+|contact-form-7|wpforms|woocommerce_\w+|pisol_\w+))\b([^\]]*)\]',shortcode,s)
    p=Cleaner();p.feed(s);v=''.join(p.buf)
    return re.sub(r'<(p|h[234]|strong)>\s*</\1>','',re.sub(r'\n\s*\n','\n',v)).strip()
def cents(v):return int(Decimal(v)*100) if v not in ('','NULL',None) else None
def base(r):
    i=r[0];m=meta[i]
    return dict(id=int(i),sku=m.get('_sku',''),price=cents(m.get('_price')),regular=cents(m.get('_regular_price')),available=m.get('_stock_status')=='instock',stock=int(m['_stock']) if m.get('_manage_stock')=='yes' and m.get('_stock','').isdigit() else None)
def seo(m):return {'title':m.get('_yoast_wpseo_title') or m.get('rank_math_title',''),'description':m.get('_yoast_wpseo_metadesc') or m.get('rank_math_description','')}
redirects={}
catalog=[]
for r in products:
    i=r[0];m=meta[i];p=base(r);cats=[dict(name=n,slug=s,description=d) for t,n,s,d in relations[i] if t=='product_cat']
    props={}
    for att in php(m['_product_attributes']).values() if m.get('_product_attributes') else []:
        if not att.get('is_visible'):continue
        k=att['name'];values=', '.join(n for t,n,s,d in relations[i] if t==k) if att['is_taxonomy'] else att['value']
        if values:props[attrs.get(k,k)]=values
    gallery=list(dict.fromkeys([m.get('_thumbnail_id')]+m.get('_product_image_gallery','').split(',')))
    size=re.search(r'(10|20|40)',props.get('Länge','') or ' '.join(c['name'] for c in cats))
    vs=[]
    for v in posts.values():
        if v[20]!='product_variation' or v[7]!='publish' or v[17]!=i:continue
        vm=meta[v[0]];unit=base(v);unit['label']=', '.join(next((n for t,n,s,d in taxonomy.values() if t==k[10:] and s==val),val) for k,val in vm.items() if k.startswith('attribute_') and val)
        pic=asset(vm.get('_thumbnail_id'),r[5]);unit['image']=pic['src'] if pic else None;vs.append(unit)
    p.update(name=html.unescape(r[5]),slug=r[11],short=clean(r[6]),description=clean(r[4]),categories=cats,attributes=props,size=size[1] if size else '',type=props.get('Container nach Typ',''),condition=props.get('Condition',''),variants=vs,images=[x for j in gallery if (x:=asset(j,r[5]))],dimensions={k:m.get(n) for k,n in [('Länge','_length'),('Breite','_width'),('Höhe','_height'),('Gewicht','_weight')] if m.get(n) not in ('',None,'NULL')},seo=seo(m))
    for index,pic in enumerate(p['images'],1):
        if re.search(r'blue theme|^\d+$|^IMG[_-]|^DSC[_-]',pic['alt'],re.I):pic['alt']=p['name']+' – Produktansicht '+str(index)
    catalog.append(p)
    for slug in old[i]:
        if slug and slug!=r[11] and '/product/'+slug+'/' not in known:redirects['/product/'+slug+'/']='/product/'+r[11]+'/'
resources=[dict(id=int(r[0]),slug=r[11],name=r[5],body=clean(r[4]),seo=seo(meta[r[0]])) for r in pages]
for page in resources:
    if page['slug']=='bedingungen-fur-die-nutzung':
        page['body']=re.sub(r'<h2>1\.Bedingungen</h2>.*?(?=<h2>)','<h2>1. Standort und Kontakt</h2><p>Hahn Container GmbH, Tappenstr. 18, 38640 Goslar. <a href="/kontakt/">Kontakt aufnehmen</a></p>',page['body'],flags=re.S)
for i in ('9793','11259','11260','11161','10686','10687','10689'):asset(i)
for i in ('10686','10687'):
    f=meta[i].get('_wp_attached_file')
    if f in copied:shutil.copyfile(public/copied[f][1:],public/'media'/'brand.png');break
def save(name,obj):(data/name).write_text(json.dumps(obj,ensure_ascii=False,indent=2),encoding='utf-8')
from pagebuilder import build_design, missing_page_assets
from product_seo import extract_product_seo
save('product-seo.json',extract_product_seo(db,catalog))
save('design.json',build_design(posts,pages,catalog,meta,db,asset,clean,safe_link,attachments))
save('snapshot.json',dict(products=catalog,pages=resources))
save('redirects.json',redirects)
report=dict(publishedProducts=len(catalog),publishedVariations=sum(len(x['variants']) for x in catalog),publishedPages=len(resources),publishedPosts=sum(r[20]=='post' for r in pages),categories=len({c['slug'] for p in catalog for c in p['categories']}),originalFiles=len(copied),galleryEntries=sum(len(p['images']) for p in catalog),missingMedia=sorted(missing),removedLegacyLinks=sorted(dropped),oldProductSlugs=len(redirects),sourceMedia=copied)
report['unresolvedPageAssets']=missing_page_assets(posts,pages,attachments,filemap)
save('migration.json',report)
print({k:v for k,v in report.items() if k not in ('sourceMedia','removedLegacyLinks','unresolvedPageAssets')})
