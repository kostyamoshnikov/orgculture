"""Offline publication checks. Read only the public site, never submit forms."""
import json
import re
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urljoin, urlsplit, unquote
from xml.etree import ElementTree

ROOT = Path(__file__).resolve().parents[1]
HOST = 'https://orgculture.ru/'
errors = []

def require(condition, message):
    if not condition:
        errors.append(message)

def read(name):
    return (ROOT / name).read_text(encoding='utf-8')

def exists(name):
    return (ROOT / name).is_file()

def local_link(page, target):
    url = urlsplit(urljoin(HOST + page, target))
    if url.hostname != 'orgculture.ru':
        return None
    path = unquote(url.path).lstrip('/')
    if path.endswith('/') or not path:
        path += 'index.html'
    return path

class Links(HTMLParser):
    def __init__(self, path):
        super().__init__()
        self.page = path
        self.list = []
        self.feed(read(path))
        self.close()

    def handle_starttag(self, tag, attrs):
        values = dict(attrs)
        self.list.append((tag, values))
        key = 'href' if tag in ('a', 'link') else 'src' if tag in ('img', 'script') else None
        target = values.get(key)
        if not target or target.startswith('#') or values.get('hreflang'):
            return
        path = local_link(self.page, target)
        if path:
            require(exists(path), self.page + ' → ' + path + ' отсутствует')

    def cls(self, name):
        return [a for _,a in self.list if name in a.get('class','').split()]

def check():
    require(read('CNAME').strip() == 'orgculture.ru', 'Неверный домен')
    pages = ['index.html','en/index.html','contacts/index.html','en/contacts/index.html',
             'recommendations/index.html','en/recommendations/index.html','admin/index.html',
             'admin/team/index.html','admin/site/index.html','wishlist/index.html']
    docs = {p:Links(p) for p in pages}
    for path in ('contacts/index.html','en/contacts/index.html'):
        require('submit-brief' not in read(path) or 'u0417' not in read(path),
                path + ' использует заглушку отправки')
    for path in ('admin/index.html','admin/team/index.html','admin/site/index.html','wishlist/index.html'):
        require(any(tag == 'meta' and a.get('name') == 'robots' and 'noindex' in a.get('content','')
                    for tag,a in docs[path].list), path + ' не содержит noindex')
    site = ElementTree.fromstring(read('sitemap.xml'))
    listed = set()
    for loc in site.findall('.//{*}loc'):
        name = local_link('',loc.text)
        require(name and exists(name), 'Нет страницы из sitemap.xml — ' + str(name))
        listed.add(name)
    require(not any(p and p.startswith(('admin/','wishlist/')) for p in listed),
            'Служебная страница попала в sitemap.xml')
    catalog = [r['s'] for r in json.loads(read('assets/catalog.json'))['items'] if r['t']=='text']
    require(catalog and len(set(catalog)) == len(catalog),'Повторы или пустой каталог текстов')
    for lang in ('','en/'):
        feed = ElementTree.fromstring(read(lang+'feed.xml'))
        paths = [local_link('',it.findtext('link')) for it in feed.findall('./channel/item')]
        for p in paths:
            require(p and exists(p) and p in listed, 'Текст RSS отсутствует на сайте или в sitemap — ' + str(p))
        index = lang+'texts/index.html'
        cards = Links(index).cls('card')
        slugs = [local_link(index,c['href']).split('/')[-2] for c in cards]
        data = re.search(r'<script id="search-index"[^>]*>(.*?)</script>',read(index),re.S)
        found = [i['slug'] for i in json.loads(data.group(1))]
        expected = [lang+'texts/'+slug+'/index.html' for slug in catalog]
        require(sorted(paths)==sorted(expected),lang+'feed.xml расходится с каталогом')
        require(sorted(slugs)==sorted(found)==sorted(catalog),index+' расходится с поиском или каталогом')
    library = json.loads(read('assets/culture-map.json'))
    rows = library['items']
    require(library['version']==1 and rows and len(set(i['id'] for i in rows))==len(rows),
            'Неизвестный формат, повторы или пустая культурная карта')
    for r in rows:
        require(all(r.get(k) for k in ('title','creator','reason','route','year')) and
                r.get('category') in ('films','series','books','albums','tracks') and
                urlsplit(r.get('source','')).scheme=='https','Ошибка в данных культурной карты')
    wish = docs['wishlist/index.html']
    gifts = wish.cls('gift')
    require(gifts and len({g.get('id') for g in gifts})==len(gifts),'Пустой список или повторы подарков')
    filters = {a.get('data-filter') for _,a in wish.list if 'data-filter' in a}
    require(all(g.get('data-kind') in filters and g.get('data-price','').isdigit() for g in gifts),
            'Проверьте цену и категорию подарков')
    shops = [a.get('href','') for t,a in wish.list
             if t=='a' and a.get('target')=='_blank'
             and urlsplit(urljoin(HOST, a.get('href',''))).hostname != urlsplit(HOST).hostname]
    require(len(shops)==len(gifts) and all(u.startswith('https://') for u in shops),'Проверьте ссылки на подарки')
    require(not re.search(r'(?i)mailto:|tel:|[\w.+-]+@[\w.-]+\.[a-z]{2,}|(?:\+7|8)(?:[ ()-]*\d){10}\b|mailtrackingid=',
                          read('wishlist/index.html')), 'Проверьте список на личные контакты и метки')
    precache = re.search(r'const PRECACHE_URLS = \[(.*?)\];',read('sw.js'),re.S)
    for endpoint in re.findall(r"['\"](/[^'\"]+)['\"]",precache.group(1)):
        require(exists(local_link('',endpoint)), 'Отсутствует ресурс для офлайн-режима — '+endpoint)
    if errors:
        raise SystemExit('\n'.join(sorted(set(errors))))
    print(f'Проверено страниц в карте сайта — {len(listed)}, текстов на язык — {len(catalog)}, рекомендаций — {len(rows)}, подарков — {len(gifts)}.')

if __name__ == '__main__':
    check()

for lang in ('','en/'):
    cards = json.loads(read(lang+'texts/latest.json'))
    grid = read(lang+'texts/index.html').split('id="texts-grid"',1)[1]
    matches = re.findall(r'<a [^>]*class="card[^"]*"[^>]*>.*?</a>',grid,flags=re.S)
    illustrated=[row for row in matches if '<img ' in row][:3]
    assert len(illustrated)==len(cards)==3
    for card,row in zip(cards,illustrated):
        assert card['url'].rstrip('/').split('/')[-1]+'/' in row and card['img'].split('/')[-1] in row, 'Refresh '+lang+'texts/latest.json'
    assert read(lang+'pay/index.html').count('data-quote=') == 5
ru,en=[json.loads(read('assets/culture-map'+lang+'.json'))['items'] for lang in ('','.en')]
assert len(ru)==len(en)==30
assert [(i['id'],i['category']) for i in ru]==[(i['id'],i['category']) for i in en]
assert all(i['reason'].strip() for i in en)


def check_service_pages():
    fees = {}
    for lang in ('', 'en/'):
        path = lang + 'pay/index.html'
        pages = {name: Links(lang + name + '/index.html')
                 for name in ('pay', 'offer', 'contacts', 'faq', 'production', 'pay/order')}
        for name, keys in [('pay', {'services', 'payment', 'delivery', 'refunds', 'details'}),
                           ('offer', {'refunds', 'details'}), ('contacts', {'brief-form', 'details'})]:
            ids = [attrs['id'] for _, attrs in pages[name].list if 'id' in attrs]
            assert keys.issubset(ids) and len(ids) == len(set(ids)), (lang, name, ids)
        links = {a['data-quote']: a['href'] for tag, a in pages['pay'].list if 'data-quote' in a}
        fees[lang] = {a['data-pay']: int(a['data-price']) for tag, a in pages['pay'].list if 'data-pay' in a}
        assert links.keys() == fees[lang].keys() and len(links) == 5
        for service, url in links.items():
            assert url == '/' + lang + 'contacts/?service=' + service + '#brief-form', url
            assert fees[lang][service] > 0
        assert '471508674254' in read(path) and '471508674254' in read(lang+'offer/index.html')
    assert fees[''] == fees['en/']
    if errors:
        raise SystemExit('\n'.join(sorted(set(errors))))
    print('Проверены цены, ссылки на бриф, оферта и контакты на обоих языках.')


check_service_pages()
