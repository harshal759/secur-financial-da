"""Post-merge DA content migration for the SecurFinancial feedback.

Run only after fix/secur-client-feedback is merged to main (main code must know
secur-financial-theme and the product `image` field).

  T=<DA token> python -I postmerge.py            # dry run: writes changed files to out/, prints a summary
  T=<DA token> python -I postmerge.py --apply    # PUT to DA and preview each changed document
"""
import json
import os
import re
import sys
import urllib.request

T = os.environ['T']
R = 'harshal759/secur-financial-da'
APPLY = '--apply' in sys.argv
HDR = {'Authorization': f'Bearer {T}', 'User-Agent': 'curl/8.0'}


def req(url, method='GET', body=None, ctype=None):
    h = dict(HDR)
    if ctype:
        h['Content-Type'] = ctype
    r = urllib.request.Request(url, data=body, headers=h, method=method)
    with urllib.request.urlopen(r) as resp:
        return resp.status, resp.read().decode('utf8')


def get(path):
    return req(f'https://admin.da.live/source/{R}{path}')[1]


def listdir(path):
    return json.loads(req(f'https://admin.da.live/list/{R}{path}')[1])


def put(path, html):
    boundary = 'secur-migration-boundary'
    body = (f'--{boundary}\r\nContent-Disposition: form-data; name="data"; filename="x.html"\r\n'
            f'Content-Type: text/html\r\n\r\n{html}\r\n--{boundary}--\r\n').encode('utf8')
    s, _ = req(f'https://admin.da.live/source/{R}{path}', 'PUT', body,
               f'multipart/form-data; boundary={boundary}')
    web = re.sub(r'\.html$', '', path)
    p, _ = req(f'https://admin.hlx.page/preview/{R}/main{web}', 'POST')
    return s, p


def pages(root=''):
    out = []
    for x in listdir(root):
        sub = x['path'].split('secur-financial-da', 1)[1]
        if 'ext' not in x:
            out += pages(sub)
        elif x['ext'] == 'html':
            out.append(sub)
    return out


changes = {}

# 1. theme metadata on content pages
for p in pages('/en') + ['/index.html']:
    s = get(p)
    if 'securbank-theme' in s:
        changes[p] = s.replace('securbank-theme', 'secur-financial-theme')

# 2. product schema: damImageURL -> image, required
SCHEMA = '/.da/forms/schemas/secur-product-schema.html'
s = get(SCHEMA)
new = s.replace('"damImageURL": {', '"image": {').replace('"title": "DAM Image URL"', '"title": "Image"')
new = new.replace('"description": "Product image (optional)"', '"description": "Product image"')
new = re.sub(r'("required": \[\s*"name")(\s*\])', r'\1,\n        "image"\2', new, count=1)
assert new.count('"image"') == 2 and 'damImageURL' not in new, 'schema rewrite failed'
changes[SCHEMA] = new

# 3. product documents: rename the field and its nested image block
for p in pages('/products-structured-content'):
    s = get(p)
    if 'damImageURL' not in s and 'damimageurl' not in s:
        continue
    n = s.replace('<h3>damImageURL</h3>', '<h3>image</h3>')
    n = re.sub(r'self://#damimageurl-(\d+)', r'self://#image-\1', n)
    n = re.sub(r'class="damimageurl damimageurl-(\d+)"', r'class="image image-\1"', n)
    assert 'damimageurl' not in n.lower(), p
    changes[p] = n

os.makedirs('out', exist_ok=True)
for p, html in changes.items():
    with open('out/' + p.strip('/').replace('/', '_'), 'w', encoding='utf8', newline='\n') as f:
        f.write(html)
print(f'{len(changes)} documents to change ({"APPLY" if APPLY else "dry run"})')
for p, html in changes.items():
    if APPLY:
        print(p, *put(p, html))
    else:
        print(p)
