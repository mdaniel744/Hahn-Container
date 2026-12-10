"""Translate the published Hahn WPBakery elements into safe local presentation data."""
import html
import re
from urllib.parse import unquote, urlsplit


def element_tree(source):
    root = {'tag': 'root', 'attrs': {}, 'children': []}
    stack = [root]
    paired = set(re.findall(r'\[/([\w-]+)\]', source))
    pattern = re.compile(r'\[(/?)([\w-]+)([^\]]*)\]', re.S)
    cursor = 0
    for token in pattern.finditer(source):
        if source[cursor:token.start()].strip():
            stack[-1]['children'].append(source[cursor:token.start()])
        end, tag, attrs = token.groups()
        if end:
            for index in range(len(stack) - 1, 0, -1):
                if stack[index]['tag'] == tag:
                    stack = stack[:index]
                    break
        else:
            node = {'tag': tag, 'attrs': dict(re.findall(r'([\w-]+)="([^"]*)"', attrs, re.S)), 'children': []}
            stack[-1]['children'].append(node)
            if tag in paired:
                stack.append(node)
        cursor = token.end()
    if source[cursor:].strip():
        stack[-1]['children'].append(source[cursor:])
    return root['children']


def plain(value):
    text = ' '.join(html.unescape(re.sub('<[^>]+>', ' ', value)).split())
    return re.sub(r'\s+([.,!?])', r'\1', text)


def compile_page(source, asset, clean, safe_link, slug, attachment_paths):
    def render(node):
        if isinstance(node, str):
            body = clean(node)
            body = body.replace('Trompeterallee 164, D-41189 Mönchengladbach', 'Tappenstr. 18, 38640 Goslar').replace('+48 519 354 782', '+49 152 152 60636')
            if not plain(body) and '<img' not in body:
                return None
            if slug == 'bedingungen-fur-die-nutzung':
                body = re.sub(r'<h2>1\.Bedingungen</h2>.*?(?=<h2>)',
                    '<h2>1. Standort und Kontakt</h2><p>Hahn Container GmbH, Tappenstr. 18, 38640 Goslar.</p>', body, flags=re.S)
            if slug == 'mehrwertsteuer-und-abgaben':
                body = re.sub(r'Alle Preise enthalten 19\s*% Mehrwertsteuer', 'Produktpreise sind Nettopreise zuzüglich 19 % Mehrwertsteuer', body)
                body = body.replace('mit Sitz in Erfurt','mit Sitz in Goslar')
                body = re.sub(r'inkl\.\s*19\s*%\s*MwSt\.', 'netto zuzüglich 19 % MwSt.', body, flags=re.I)
                body = re.sub(r'Ja,\s*alle Preise verstehen sich', 'Die Produktpreise verstehen sich', body)
                body = body.replace('Court of Braunschweig HRB 206214','Amtsgericht Braunschweig, HRB 206214').replace('HRB206214District','HRB206214')
            if slug == 'versandbedingungen':
                body = re.sub(r'370\s*€', '370 € netto', body)
            return {'kind': 'text', 'html': body}
        tag, attrs = node['tag'], node['attrs']
        items = [out for child in node['children'] if (out := render(child))]
        kind = {
            'vc_row':'row','vc_row_inner':'row','vc_section':'group','vc_column':'column','vc_column_inner':'column',
            'woodmart_title':'title','woodmart_text_block':'group','vc_column_text':'group','vc_cta':'callout',
            'woodmart_info_box':'info','woodmart_button':'button','vc_btn':'button','promo_banner':'banner',
            'vc_single_image':'image','woodmart_image':'image','vc_gallery':'gallery','woodmart_accordion':'accordion',
            'woodmart_accordion_item':'disclosure','vc_tta_section':'disclosure','vc_tta_tabs':'tabs',
            'vc_tta_pageable':'tabs','vc_message':'callout','vc_separator':'rule','vc_zigzag':'rule',
            'vc_text_separator':'title','contact-form-7':'contact','woodmart_popup':'button',
        }.get(tag,'group')
        block = {'kind': kind}
        for key, value in [('title',attrs.get('title') or attrs.get('h2') or ''),('before',attrs.get('subtitle','')),
                           ('after',attrs.get('after_title') or attrs.get('h4') or '')]:
            if value: block[key] = plain(value)
        if attrs.get('width') or attrs.get('offset'):
            desktop = re.search(r'vc_col-lg-(\d+)', attrs.get('offset','')) or re.search(r'vc_col-md-(\d+)',attrs.get('offset',''))
            fractions={'1/2':6,'1/3':4,'2/3':8,'1/4':3,'3/4':9,'1/1':12}
            block['span'] = int(desktop[1]) if desktop else fractions.get(attrs.get('width'),12)
        css = attrs.get('css','')
        bg = re.search(r'url\(([^)]+)\)',css)
        if bg:
            src=urlsplit(html.unescape(bg[1]).strip('"\''))
            image_id=attachment_paths.get(unquote(src.path).split('/uploads/')[-1])
            if image_id and (pic:=asset(image_id)):block['background']=pic
        if 'woodmart_color_scheme' in attrs: block['tone']=attrs['woodmart_color_scheme']
        if kind=='button' or attrs.get('link'):
            link = next((unquote(chunk[4:]) for chunk in attrs.get('link','').split('|') if chunk.startswith('url:')),'')
            if tag=='woodmart_popup' and slug=='vielen-dank-fur-ihre-anfrage':link='/geschaft/'
            if link and (url:=safe_link(link)):block['href']=url
        picture = attrs.get('image') or attrs.get('img_id')
        if picture and (pic:=asset(picture,block.get('title',''))):block['picture']=pic
        if kind=='gallery':
            block['pictures']=[pic for val in attrs.get('images','').split(',') if (pic:=asset(val.strip(),block.get('title','')))]
        if attrs.get('btn_text'):block['buttonText']=plain(attrs['btn_text'])
        if items:block['children']=items
        if kind=='group' and not items and 'background' not in block:return None
        if kind=='image' and 'picture' not in block:return None
        if kind=='button' and 'href' not in block:return None
        return block
    return [out for node in element_tree(source) if (out:=render(node))]


def build_design(posts, pages, catalog, meta, db, asset, clean, safe_link, attachments):
    def layout(row):
        return compile_page(row[4],asset,clean,safe_link,row[11],attachments)
    documents={r[11]:layout(r) for r in pages if '[vc_' in r[4] and r[11]!='startseite'}
    documents['product-shipping']=layout(posts['242'])
    home=posts['2308']
    def matching(source,tag):
        result=[]
        def visit(nodes):
            for node in nodes:
                if isinstance(node,str):continue
                if node['tag']==tag:result.append(node)
                visit(node['children'])
        visit(element_tree(source))
        return result
    def source_text(node):
        return plain(' '.join(s for s in node['children'] if isinstance(s,str)))
    titles=[{k:plain(v) for k,v in n['attrs'].items() if k in ('title','subtitle','after_title')} for n in matching(home[4],'woodmart_title')]
    cat_ids=matching(home[4],'woodmart_categories')[0]['attrs']['ids'].split(',')
    terms={r[0]:r for r in db['terms']}
    thumbs={r[1]:r[3] for r in db['termmeta'] if r[2]=='thumbnail_id'}
    categories=[]
    for key in map(str.strip,cat_ids):
        term=terms[key];categories.append({'slug':term[2],'name':html.unescape(term[1]),'picture':asset(thumbs[key],term[1])})
    intro=matching(home[4],'vc_column_text')[0]['children'][0]
    title,body=re.match(r'\s*<h3>(.*?)</h3>(.*)',intro,re.S).groups()
    home_data={
        'hero':{'name':source_text(matching(posts['9750'][4],'woodmart_text_block')[0]),'title':matching(posts['9750'][4],'woodmart_title')[0]['attrs']['title'],'button':matching(posts['9750'][4],'woodmart_button')[0]['attrs']['title']},
        'titles':titles, 'categories':categories,
        'finder':{'label':matching(home[4],'vc_text_separator')[0]['attrs']['title'],'title':plain(title),'body':plain(body)},
        'banners':[{'title':n['attrs']['title'],'body':source_text(n),'button':n['attrs']['btn_text'],'href':safe_link(unquote(n['attrs']['link'].split('|')[0][4:])), 'picture':asset(n['attrs']['image'])} for n in matching(home[4],'promo_banner')],
        'principles':[{'title':n['attrs']['title'],'body':source_text(n)} for n in matching(home[4],'woodmart_info_box')],
        'sustainabilityPhoto':asset(matching(home[4],'vc_single_image')[-1]['attrs']['image']),
    }
    product_details={}
    for product in catalog:
        key=str(product['id']);m=meta[key];tabs=[]
        for suffix in ('','_2'):
            name=m.get('_woodmart_product_custom_tab_title'+suffix)
            body=m.get('_woodmart_product_custom_tab_content'+suffix,'')
            if name and body:tabs.append({'title':plain(name),'html':clean(body)})
        visible_reviews=[]
        for row in db.get('comments',[]):
            if row[1]==key and row[10]=='1' and row[12] in ('review','comment',''):
                rating=next((r[3] for r in db.get('commentmeta',[]) if r[1]==row[0] and r[2]=='rating'),None)
                if rating and str(rating) in ('1','2','3','4','5'):
                    visible_reviews.append({'name':plain(row[2]),'date':row[7][:10],'text':plain(row[8]),'rating':int(rating)})
        if tabs or visible_reviews:product_details[key]={'tabs':tabs,'reviews':visible_reviews}
    return {'home':home_data,'pages':documents,'products':product_details,'templates':{r[11]:{'titleHidden':meta[r[0]].get('_woodmart_title_off')=='on','fullWidth':meta[r[0]].get('_woodmart_main_layout')=='full-width'} for r in pages}}

def missing_page_assets(posts, pages, attachments, filemap):
    registered=set(attachments.values())
    result={}
    for row in [*pages,posts['242']]:
        raw=row[4]
        ids={value.strip() for match in re.findall(r'\b(?:img_id|image|images)="([0-9, ]+)"',raw) for value in match.split(',')}
        urls={unquote(urlsplit(html.unescape(u)).path).split('/uploads/')[-1] for u in re.findall(r'url\(([^)]+)\)',raw) if '/uploads/' in u}
        missing_ids=sorted(int(i) for i in ids if i and i not in registered)
        missing_paths=sorted(url for url in urls if url not in filemap)
        if missing_ids or missing_paths:result[row[11]]={'attachmentIds':missing_ids,'backgroundFiles':missing_paths}
    return result
