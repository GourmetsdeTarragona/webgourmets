# Ficha de cata · generador del PDF

Genera `assets/descarregues/fitxa-de-tast-es.pdf` y `-ca.pdf` (A4, una cara).

```
node --version   # no hace falta
python -I tools/fitxa-tast/genera.py
```

Usa Chrome en modo headless para imprimir a PDF. No necesita nada instalado.

| Archivo | Qué es |
|---|---|
| `plantilla.html` | estructura y CSS de impresión (márgenes, tipos, cajas) |
| `cos-es.html` · `cos-ca.html` | el contenido de cada idioma |
| `genera.py` | monta el HTML y llama a Chrome |
| `pagina-main.html` · `pagina-estils.css` | de donde salió `pages/fitxa-de-tast.html` (solo referencia; la página ya está hecha) |

## Cuidado: tiene que caber en UNA cara

Al tocar el texto, comprueba las páginas:

```
python -I -c "import re,glob
for f in sorted(glob.glob('assets/descarregues/*.pdf')):
    d=open(f,'rb').read(); print(f, len(re.findall(rb'/Type\s*/Page[^s]',d)))"
```

El castellano va más justo que el catalán: ocupa unos 13 mm más.
Si se va a dos páginas, lo que mejor funciona es recortar `.fila{margin-bottom}`
y la altura de `.notes .ratlla` en `plantilla.html`.

Datos (temperaturas y fases de la OIV) verificados en
`output/youtube_canal/guiones/cata/dossier-verificado.md`. No cambiarlos.
