"""Read-only check of the rendered catalogue and original WordPress URLs."""
import argparse
import json
import re
import xml.etree.ElementTree as ET
from concurrent.futures import ThreadPoolExecutor
from html.parser import HTMLParser
from pathlib import Path
from urllib.error import HTTPError
from urllib.parse import quote, urlsplit
from urllib.request import build_opener, HTTPRedirectHandler, Request


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args):
        return None


class Page(HTMLParser):
    def __init__(self, source):
        super().__init__()
        self.meta, self.links, self.json_ld, self.canonical = {}, set(), [], ''
        self.title, self.h1, self.script = [], [], []
        self.active = None
        self.feed(source)

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == 'meta':
            self.meta[a.get('name') or a.get('property')] = a.get('content', '')
        elif tag == 'link' and a.get('rel') == 'canonical':
            self.canonical = a['href']
        elif tag == 'a' and 'href' in a:
            self.links.add(a['href'])
        elif tag in ('h1', 'title'):
            self.active = tag
        elif tag == 'script' and a.get('type') == 'application/ld+json':
            self.script = []
            self.active = 'script'

    def handle_data(self, value):
        if self.active:
            getattr(self, self.active).append(value)

    def handle_endtag(self, tag):
        if tag == self.active:
            if tag == 'script':
                self.json_ld.append(json.loads(''.join(self.script)))
            self.active = None


def check(origin, check_image_files=False):
    data = Path(__file__).resolve().parents[1] / 'data'
    archive = json.loads((data / 'product-seo.json').read_text(encoding='utf8'))
    redirects = json.loads((data / 'redirects.json').read_text(encoding='utf8'))
    base = origin.rstrip('/')

    def request(path, method='GET'):
        req = Request(base + quote(path, safe='/%-._~'), method=method, headers={'User-Agent':'Hahn-SEO-Audit/1.0'})
        try:
            with build_opener(NoRedirect()).open(req, timeout=30) as result:
                return result.status, result.headers, result.read()
        except HTTPError as error:
            return error.code, error.headers, b''

    status, _, xml = request('/sitemap.xml')
    assert status == 200, ('sitemap.xml', status)
    ns = {'s':'http://www.sitemaps.org/schemas/sitemap/0.9','i':'http://www.google.com/schemas/sitemap-image/1.1'}
    entries = {urlsplit(n.findtext('s:loc', namespaces=ns)).path:
               [i.text for i in n.findall('i:image/i:loc', ns)] for n in ET.fromstring(xml).findall('s:url', ns)}
    products = sorted(p for p in entries if p.startswith('/product/'))
    tags = sorted(p for p in entries if p.startswith('/product-tag/'))
    originals = {('/product/'+p['slug']+'/'): p for p in archive['products'].values()}
    assert originals.keys() <= set(products), 'Original published product missing from sitemap'
    assert set(tags) == {'/product-tag/'+s+'/' for s in archive['tags']}, 'Tag sitemap differs from WordPress'

    def inspect(path):
        code, headers, body = request(path)
        assert code == 200, (path, code)
        page = Page(body.decode('utf8'))
        assert page.h1 and page.title and page.meta.get('description'), ('Missing page metadata', path)
        assert urlsplit(page.canonical).path == path, ('Canonical', path, page.canonical)
        assert 'noindex' not in (headers.get('X-Robots-Tag','')+page.meta.get('robots','')).lower(), ('Blocked',path)
        if path in tags:
            assert any(href in products for href in page.links), ('Empty archive',path)
            return (path, ''.join(page.title), set())
        item = next(j for j in page.json_ld if j.get('@type') == 'Product')
        image_nodes = [n for j in page.json_ld for n in j.get('@graph',[]) if n.get('@type') == 'ImageObject']
        assert set(item['image']) == set(entries[path]) == {n['contentUrl'] for n in image_nodes}, ('Image sitemap/JSON-LD',path)
        assert all(n['name'] and n['description'] and n['contentUrl'] in page.links for n in image_nodes), ('Image text/links',path)
        assert page.meta.get('og:image:alt') and page.meta.get('twitter:card'), ('Social metadata',path)
        if path in originals:
            assert {'/product-tag/'+t+'/' for t in originals[path]['tags']} <= page.links, ('Original tags',path)
        return (path, ''.join(page.title), set(item['image']))

    with ThreadPoolExecutor(max_workers=4) as workers:
        results = list(workers.map(inspect, products+tags))
        product_titles = [title for path,title,_ in results if path in products]
        assert len(set(product_titles)) == len(products), 'Duplicate product titles'
        images = {u for _,_,urls in results for u in urls}
        if check_image_files:
            def check_image(url):
                parts = urlsplit(url)
                assert parts.scheme == 'https' and parts.hostname in {
                    'hahncontainer.de', 'wizrktgdocaemfkzlkxp.supabase.co'
                }, ('Unexpected image host', url)
                req = Request(url, headers={'Range':'bytes=0-31', 'User-Agent':'Hahn-SEO-Audit/1.0'})
                with build_opener(NoRedirect()).open(req, timeout=30) as response:
                    assert response.status in (200, 206), (url, response.status)
                    assert response.headers.get_content_type().startswith('image/'), ('Image content type', url)
                    assert len(response.read(32)) == 32, ('Empty or incomplete image', url)
            list(workers.map(check_image, sorted(images)))
        source_files = {urlsplit(u).path.rsplit('/',1)[-1]:u for u in images}
        old_paths = dict(redirects)
        for image in archive['images'].values():
            target = source_files[image['file']]
            old_paths['/wp-content/uploads/'+image['path']] = target
        example = next(image for image in archive['images'].values() if image['sizes'])
        old_paths['/wp-content/uploads/'+example['path'].rsplit('/',1)[0]+'/'+example['sizes'][0]] = source_files[example['file']]

        def check_redirect(item):
            path, target = item
            code, headers, _ = request(path,'HEAD')
            assert code in (301,308), (path,code)
            actual = headers.get('Location','')
            assert (actual == target if '://' in target else urlsplit(actual).path == target), (path,actual,target)
        list(workers.map(check_redirect, old_paths.items()))
    print(f'PASS {len(products)} product pages, {len(tags)} tag archives, {len(images)} distinct sitemap images, '
          f'{len(redirects)} historical product URLs and {len(archive["images"])} original image URLs plus a resized image.')
    if check_image_files:
        print(f'PASS retrieved image data for all {len(images)} sitemap images.')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('origin')
    parser.add_argument('--check-image-files', action='store_true', help='Also fetch image data from the public image host.')
    args = parser.parse_args()
    check(args.origin, args.check_image_files)
