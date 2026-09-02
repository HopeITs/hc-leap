"""Collects every Material Symbol ligature name the app actually renders.

Icons are written as the ligature text inside a .material-symbols-outlined element,
e.g. <span className="material-symbols-outlined">calendar_month</span>. The subsetter
needs that exact list so the shipped font carries only what is used.
"""
import io, os, re, json

ROOT = 'src'
names = set()

# <span class(Name)="... material-symbols-outlined ...">icon_name</span>
tag = re.compile(
    r'<span[^>]*material-symbols-outlined[^>]*>\s*([a-z0-9_]+)\s*</span>',
    re.IGNORECASE)
# {condition ? 'icon_a' : 'icon_b'} inside such a span
inline = re.compile(
    r'<span[^>]*material-symbols-outlined[^>]*>\s*\{([^}]*)\}\s*</span>',
    re.IGNORECASE | re.DOTALL)
quoted = re.compile(r"['\"]([a-z][a-z0-9_]{2,})['\"]")

for base, _dirs, files in os.walk(ROOT):
    for name in files:
        if not name.endswith(('.tsx', '.ts')):
            continue
        text = io.open(os.path.join(base, name), encoding='utf-8').read()
        for match in tag.findall(text):
            names.add(match)
        for expr in inline.findall(text):
            for candidate in quoted.findall(expr):
                names.add(candidate)

# Props that carry an icon name through to a span, e.g. icon="groups".
for base, _dirs, files in os.walk(ROOT):
    for name in files:
        if not name.endswith(('.tsx', '.ts')):
            continue
        text = io.open(os.path.join(base, name), encoding='utf-8').read()
        for match in re.findall(r'\bicon[A-Za-z]*\s*[:=]\s*[\'"]([a-z][a-z0-9_]{2,})[\'"]', text):
            names.add(match)

names = sorted(n for n in names if not n.startswith('material'))
io.open('.icon-names.json', 'w', encoding='utf-8').write(json.dumps(names, indent=0))
print('%d distinct icon ligatures collected' % len(names))
print(' '.join(names[:25]), '...')
