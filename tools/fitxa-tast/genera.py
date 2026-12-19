# -*- coding: utf-8 -*-
"""Genera la ficha de cata en PDF (A4, una cara) en castellano y catalan.
   Uso:  python -I tools/fitxa-tast/genera.py
   Sale en: assets/descarregues/"""
import io, os, subprocess, shutil, sys

AQUI  = os.path.dirname(os.path.abspath(__file__))
ARREL = os.path.abspath(os.path.join(AQUI, '..', '..'))
SORTIDA = os.path.join(ARREL, 'assets', 'descarregues')

CHROME = r'C:\Program Files\Google\Chrome\Application\chrome.exe'

ESTRELLA = ('<svg class="est" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">'
            '<path d="M12 2.6l2.9 5.9 6.5.9-4.7 4.6 1.1 6.4-5.8-3-5.8 3 1.1-6.4L2.6 9.4l6.5-.9z"'
            ' fill="none" stroke="#2C2C2C" stroke-width="1.5" stroke-linejoin="round"/></svg>')

def ruta_url(p):
    return 'file:///' + os.path.abspath(p).replace('\\', '/').replace(' ', '%20')

def main():
    os.makedirs(SORTIDA, exist_ok=True)
    if not os.path.exists(CHROME):
        sys.exit('ERROR: no encuentro Chrome en %s' % CHROME)

    plantilla = io.open(os.path.join(AQUI, 'plantilla.html'), encoding='utf-8').read()
    fonts = ruta_url(os.path.join(ARREL, 'assets', 'fonts'))
    logo  = ruta_url(os.path.join(ARREL, 'assets', 'img', 'logo.png'))

    idiomes = [
        ('es', 'Mi ficha de cata · Gourmets de Tarragona',      'fitxa-de-tast-es.pdf'),
        ('ca', 'La meva fitxa de tast · Gourmets de Tarragona', 'fitxa-de-tast-ca.pdf'),
    ]

    for lang, titol, nom_pdf in idiomes:
        cos = io.open(os.path.join(AQUI, 'cos-%s.html' % lang), encoding='utf-8').read()
        cos = cos.replace('{{LOGO}}', logo).replace('{{ESTRELLES}}', ESTRELLA * 5)
        html = (plantilla.replace('{{LANG}}', lang)
                         .replace('{{TITOL}}', titol)
                         .replace('{{FONTS}}', fonts)
                         .replace('{{COS}}', cos))
        tmp_html = os.path.join(AQUI, '_render-%s.html' % lang)
        io.open(tmp_html, 'w', encoding='utf-8').write(html)

        desti = os.path.join(SORTIDA, nom_pdf)
        subprocess.run([CHROME, '--headless', '--disable-gpu', '--no-pdf-header-footer',
                        '--print-to-pdf=' + desti, '--virtual-time-budget=6000',
                        ruta_url(tmp_html)],
                       check=True, capture_output=True)
        os.remove(tmp_html)          # el HTML intermedio no se guarda
        kb = os.path.getsize(desti) / 1024
        print('  %s  ->  %.0f KB' % (nom_pdf, kb))

    print('\nPDF en assets/descarregues/')

if __name__ == '__main__':
    main()
