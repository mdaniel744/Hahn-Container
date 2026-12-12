"""Extract only public product taxonomy and media fields from the Hahn WordPress backup."""
import argparse
import json
from collections import defaultdict
from html import unescape
from pathlib import Path, PurePosixPath

from source import php, tables


def extract_product_seo(db, products):
    posts = {row[0]: row for row in db['posts']}
    term_names = {row[0]: row for row in db['terms']}
    product_terms = {row[0]: term_names[row[1]] for row in db['term_taxonomy'] if row[2] == 'product_tag'}
    tags_by_id = defaultdict(list)
    for product_id, taxonomy_id, _ in db['term_relationships']:
        if taxonomy_id in product_terms:
            tags_by_id[product_id].append(product_terms[taxonomy_id])
    media_meta = defaultdict(dict)
    for _, post_id, key, value in db['postmeta']:
        if key in ('_wp_attached_file', '_wp_attachment_image_alt', '_wp_attachment_metadata'):
            media_meta[post_id][key] = value
    result = {'products': {}, 'tags': {}, 'images': {}}
    for product in products:
        key = str(product['id'])
        post = posts[key]
        if post[20] != 'product' or post[7] != 'publish' or post[10] or post[11] != product['slug']:
            raise ValueError('Backup does not match the published product snapshot: ' + key)
        tags = sorted(tags_by_id[key], key=lambda term: term[2])
        result['products'][key] = {'slug': post[11], 'tags': [term[2] for term in tags],
                                   'variations': [v['id'] for v in product['variants']]}
        for term in tags:
            result['tags'][term[2]] = unescape(term[1])
        for photo in product['images']:
            image_id = str(photo['id'])
            if image_id in result['images']:
                continue
            attachment = posts[image_id]
            if attachment[20] != 'attachment' or attachment[10]:
                raise ValueError('Unexpected gallery attachment: ' + image_id)
            meta = media_meta[image_id]
            original = PurePosixPath(meta['_wp_attached_file'])
            properties = php(meta['_wp_attachment_metadata']) if meta.get('_wp_attachment_metadata') else {}
            variants = {size['file'] for size in properties.get('sizes', {}).values() if size.get('file')}
            if properties.get('original_image'):
                variants.add(properties['original_image'])
            result['images'][image_id] = {
                'path': str(original), 'file': PurePosixPath(photo['src']).name,
                'sizes': sorted(variants - {original.name}), 'title': unescape(attachment[5]),
                'alt': unescape(meta.get('_wp_attachment_image_alt', '')),
                'caption': unescape(attachment[6]), 'description': unescape(attachment[4]),
                'width': properties.get('width'), 'height': properties.get('height'),
            }
    return result


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('backup', type=Path)
    args = parser.parse_args()
    data = Path(__file__).resolve().parents[1] / 'data'
    products = json.loads((data / 'snapshot.json').read_text(encoding='utf8'))['products']
    result = extract_product_seo(tables(args.backup), products)
    (data / 'product-seo.json').write_text(json.dumps(result, ensure_ascii=False, indent=2) + '\n', encoding='utf8')
