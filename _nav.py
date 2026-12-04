# -*- coding: utf-8 -*-
# Afegeix l'acces a /videos/ a tot el web: desplegable del menu, menu mobil i peu.
import io, os, sys, glob
DRY = '--dry' in sys.argv
NL = chr(10)
VID = {'pages/blog.html': 'videos/', '../pages/blog.html': '../videos/', 'blog.html': '../videos/'}

def region(h, ini, fi):
    i = h.find(ini)
    if i < 0: return None
    j = h.find(fi, i)
    return (i, j if j >= 0 else len(h))

def href_blog(trozo):
    import re
    m = re.search(r'<a href="([^"]*blog\.html)" class="t" data-es="Blog Gourmet"', trozo)
    return m.group(1) if m else None

fitxers = ['index.html'] + sorted(glob.glob('pages/*.html')) + sorted(glob.glob('entrades/*.html'))
cont = {'menu': 0, 'mobil': 0, 'peu': 0, 'ja': 0}
tocats = []
for f in fitxers:
    orig = io.open(f, encoding='utf-8').read()
    crlf = (chr(13)+NL) in orig
    h = orig.replace(chr(13)+NL, NL)
    if '/videos/' in h and 'data-es="Vídeos"' in h:
        cont['ja'] += 1
        continue
    canvis = 0

    # --- 1. Menu d'escriptori: Blog Gourmet passa a desplegable ---
    r = region(h, '<div class="nav-menu">', '<div class="nav-right">')
    if r:
        trozo = h[r[0]:r[1]]
        H = href_blog(trozo)
        if H and H in VID:
            V = VID[H]
            a = '<a href="' + H + '" class="t" data-es="Blog Gourmet" data-ca="Blog Gourmet">Blog Gourmet</a>'
            if trozo.count(a) == 1:
                nou = ('<a href="' + H + '" class="t" aria-haspopup="true" data-es="Blog Gourmet" data-ca="Blog Gourmet">Blog Gourmet</a>'
                       '<div class="dropdown">'
                       '<a href="' + H + '" class="t" data-es="Todos los artículos" data-ca="Tots els articles">Todos los artículos</a>'
                       '<a href="' + V + '" class="t" data-es="Vídeos" data-ca="Vídeos">Vídeos</a>'
                       '</div>')
                h = h[:r[0]] + trozo.replace(a, nou) + h[r[1]:]
                cont['menu'] += 1; canvis += 1

    # --- 2. Menu mobil: un item mes ---
    r = region(h, '<div class="mobile-menu"', '<div class="mobile-lang">')
    if r:
        trozo = h[r[0]:r[1]]
        H = href_blog(trozo)
        if H and H in VID:
            V = VID[H]
            it = '<div class="mobile-item"><a href="' + H + '" class="t" data-es="Blog Gourmet" data-ca="Blog Gourmet">Blog Gourmet</a></div>'
            if trozo.count(it) == 1:
                nou = it + NL + '    <div class="mobile-item"><a href="' + V + '" class="t" data-es="Vídeos" data-ca="Vídeos">Vídeos</a></div>'
                h = h[:r[0]] + trozo.replace(it, nou) + h[r[1]:]
                cont['mobil'] += 1; canvis += 1

    # --- 3. Peu: a la columna Navegacio ---
    r = region(h, '<footer', '</footer>')
    if r:
        trozo = h[r[0]:r[1]]
        H = href_blog(trozo)
        if H and H in VID:
            V = VID[H]
            li = '<li><a href="' + H + '" class="t" data-es="Blog Gourmet" data-ca="Blog Gourmet">Blog Gourmet</a></li>'
            if trozo.count(li) == 1:
                nou = li + '<li><a href="' + V + '" class="t" data-es="Vídeos" data-ca="Vídeos">Vídeos</a></li>'
                h = h[:r[0]] + trozo.replace(li, nou) + h[r[1]:]
                cont['peu'] += 1; canvis += 1

    if canvis:
        tocats.append(f + ' (' + str(canvis) + ')')
        if not DRY:
            if crlf: h = h.replace(NL, chr(13)+NL)
            io.open(f, 'w', encoding='utf-8', newline='').write(h)

print(('SIMULACIO: ' if DRY else 'FET: ') + str(len(tocats)) + ' fitxers tocats')
print('  desplegable del menu: ' + str(cont['menu']))
print('  menu mobil:           ' + str(cont['mobil']))
print('  peu:                  ' + str(cont['peu']))
print('  ja el tenien:         ' + str(cont['ja']))
