#!/usr/bin/env node
/* ============================================================
   genera-videos.js — Gourmets de Tarragona
   Font única: data/videos.json

   Genera videos/<slug>.html i videos/index.html: pàgines curtes fetes
   per VEURE el vídeo. Search Console (1/12/2026) no indexava els vídeos
   dels articles perquè els considerava «contingut complementari»: amb
   tant text a sota, el reproductor no és el contingut principal. Aquí
   sí que ho és, i els articles es queden tal com estan.

   Capçalera, peu, CSS comú i script d'idioma es copien d'un article
   (PLANTILLA) perquè no es desincronitzin mai amb la resta del web.

   Ús:  node tools/genera-videos.js
        node tools/genera-videos.js --dry
   ============================================================ */
const fs = require('fs');
const path = require('path');

const REPO = path.resolve(__dirname, '..');
const DOMINI = 'https://www.gourmetsdetarragona.com';
const PLANTILLA = 'entrades/legionaris-tarraco.html';
const DRY = process.argv.includes('--dry');
const argAvui = (process.argv.find(a => a.startsWith('--avui=')) || '').split('=')[1];
const AVUI = argAvui || new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);

const llegeix = f => fs.readFileSync(path.join(REPO, f), 'utf8').replace(/\r\n/g, '\n');
const existeix = f => fs.existsSync(path.join(REPO, f));
const esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const t = (cls, es, ca, tag = 'span', extra = '') =>
  `<${tag} class="t${cls ? ' ' + cls : ''}"${extra} data-es="${esc(es)}" data-ca="${esc(ca)}">${esc(es)}</${tag}>`;

const DADES = JSON.parse(llegeix('data/videos.json'));
/* Amb data futura queda PROGRAMAT: la pagina no es genera fins aquell dia, perque
   si no apuntaria a un video que encara esta ocult a YouTube. */
const TOTS = DADES.videos;
const VIDEOS = TOTS.filter(v => v.data <= AVUI);
const PROGRAMATS = TOTS.filter(v => v.data > AVUI);

/* ── 1. Peces comunes, agafades de l'article plantilla ── */
const base = llegeix(PLANTILLA);
function tros(inici, fi, inclouFi = true) {
  const i = base.indexOf(inici);
  if (i < 0) throw new Error(`No trobo «${inici}» a ${PLANTILLA}`);
  let j = base.indexOf(fi, i);
  if (j < 0) throw new Error(`No trobo «${fi}» a ${PLANTILLA}`);
  if (inclouFi) j += fi.length;
  return base.slice(i, j).trim();
}
function scriptAmb(text) {
  for (const m of base.matchAll(/<script>[\s\S]*?<\/script>/g)) if (m[0].includes(text)) return m[0];
  throw new Error(`No trobo l'script amb «${text}» a ${PLANTILLA}`);
}
const CSS_COMU = tros('<link rel="preload"', '<style>', false).trim();
const LANG_HOLD = scriptAmb('gdt-lang-hold');
/* La barra, sempre opaca: aquestes pagines son clares des de dalt */
const NAV = tros('<!-- NAV -->', '</nav>')
  .replace('<nav id="nav" aria-label=', '<nav id="nav" class="solid" data-solid="always" aria-label=');
const PEU = tros('<!-- FOOTER -->', '</footer>');
const SET_LANG = scriptAmb('function setLang');

/* ── 2. Estils propis de la pàgina de vídeo ──
   Sense hero: el reproductor ha de cabre a la primera pantalla del mòbil. */
const CSS_VIDEO = `<style>
.vp{max-width:980px;margin:0 auto;padding:104px 4% 76px;}
.vp-migues{font-size:var(--fs-xs);letter-spacing:var(--ls-wide);text-transform:uppercase;color:var(--muted);margin-bottom:16px;}
.vp-migues a{color:var(--muted);} .vp-migues a:hover{color:var(--gold);}
.vp-migues span{margin:0 8px;opacity:.5;}
.vp-h1{font-family:var(--font-serif);font-size:clamp(1.5rem,4.4vw,2.5rem);color:var(--navy-dark);line-height:1.14;font-weight:700;margin:0 0 12px;}
.vp-entradeta{font-size:var(--fs-base);color:var(--text);font-weight:300;line-height:1.65;margin:0 0 22px;max-width:700px;}
.vp-marc{position:relative;width:100%;padding-top:56.25%;background:#000;border:1px solid var(--border);}
.vp-marc iframe{position:absolute;inset:0;width:100%;height:100%;border:0;display:block;}
.vp-meta{font-size:var(--fs-xs);letter-spacing:var(--ls-wide);text-transform:uppercase;color:var(--muted);margin:14px 0 0;}
.vp-desc{font-size:var(--fs-base);font-weight:300;color:var(--text);line-height:1.85;margin:26px 0 0;max-width:760px;}
.vp-caps{margin:36px 0 0;}
.vp-caps-tit{font-size:var(--fs-xs);font-weight:700;letter-spacing:var(--ls-wider);text-transform:uppercase;color:var(--gold);margin-bottom:12px;display:block;}
.vp-caps ol{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(2,1fr);gap:0 28px;}
.vp-caps li{border-bottom:1px solid var(--border);}
.vp-caps a{display:flex;gap:14px;align-items:baseline;padding:10px 2px;font-size:var(--fs-sm);font-weight:300;color:var(--text);}
.vp-caps a:hover{color:var(--navy-dark);} .vp-caps a:hover time{color:var(--gold);}
.vp-caps time{font-variant-numeric:tabular-nums;font-weight:700;font-size:var(--fs-xs);letter-spacing:var(--ls-wide);color:rgba(31,63,134,.55);min-width:44px;}
.vp-cta{display:inline-flex;align-items:center;gap:10px;margin:36px 0 0;padding:15px 28px;background:var(--navy-dark);color:#fff;font-size:var(--fs-xs);font-weight:700;letter-spacing:var(--ls-wider);text-transform:uppercase;transition:background var(--dur);}
.vp-cta:hover{background:var(--gold);color:var(--navy-dark);}
.vp-mes{margin:64px 0 0;border-top:1px solid var(--border);padding-top:36px;}
.vp-mes-tit{font-size:var(--fs-xs);font-weight:700;letter-spacing:var(--ls-wider);text-transform:uppercase;color:var(--gold);margin-bottom:18px;display:block;}
.vp-graella{display:grid;grid-template-columns:repeat(3,1fr);gap:22px;}
.vp-card-img{aspect-ratio:16/9;overflow:hidden;background:var(--cream);}
.vp-card-img img{width:100%;height:100%;object-fit:cover;display:block;}
.vp-card h3{font-family:var(--font-serif);font-size:var(--fs-base);line-height:1.25;margin:12px 0 0;font-weight:700;}
.vp-card h3 a{color:var(--navy-dark);} .vp-card h3 a:hover{color:var(--gold);}
.vp-card p{font-size:var(--fs-xs);color:var(--muted);margin:6px 0 0;line-height:1.5;}
@media (max-width:760px){
  .vp{padding:92px 5% 56px;}
  .vp-caps ol{grid-template-columns:1fr;}
  .vp-graella{grid-template-columns:1fr;gap:26px;}
}
</style>`;

/* ── 3. Utilitats ── */
function segons(iso) {
  const m = /^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/.exec(iso) || [];
  return (Number(m[1]) || 0) * 3600 + (Number(m[2]) || 0) * 60 + (Number(m[3]) || 0);
}
function minuts(iso) { return Math.max(1, Math.round(segons(iso) / 60)); }
const MES_ES = ['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
const MES_CA = ['gener','febrer','març','abril','maig','juny','juliol','agost','setembre','octubre','novembre','desembre'];
function dataLlarga(iso, l) { const [a, m, d] = iso.split('-').map(Number); return `${d} de ${(l === 'ca' ? MES_CA : MES_ES)[m - 1]} de ${a}`; }

/* Miniatura optimitzada per a les targetes; si no hi és, la grossa */
function miniatura(v) {
  const webp = 'assets/img/_thumbs/' + v.thumb.replace(/^assets\/img\//, '').replace(/\.[a-z]+$/i, '.webp');
  return existeix(webp) ? webp : v.thumb;
}

/* Els capítols surten de l'article (bloc .ev-caps), si no venen ja al JSON */
function capitols(v) {
  if (v.caps) return v.caps;
  const f = 'entrades/' + v.slug + '.html';
  if (!existeix(f)) return [];
  const h = llegeix(f);
  const i = h.indexOf('<div class="ev-caps">');
  if (i < 0) return [];
  const bloc = h.slice(i, h.indexOf('</ol>', i));
  const out = [];
  for (const m of bloc.matchAll(/t=(\d+)s"[^>]*><time>([^<]*)<\/time><span class="t" data-es="([^"]*)" data-ca="([^"]*)"/g)) {
    out.push([Number(m[1]), m[2], m[3], m[4]]);
  }
  return out;
}

/* ── 4. Una pàgina de vídeo ── */
function pagina(v, caps) {
  const url = `${DOMINI}/videos/${v.slug}.html`;
  const embed = `https://www.youtube-nocookie.com/embed/${v.id}`;
  const watch = `https://www.youtube.com/watch?v=${v.id}`;
  const titolSeo = v.titol_seo_es || v.titol_es;
  const total = segons(v.durada);

  const video = {
    '@type': 'VideoObject', '@id': embed, name: v.titol_es, description: v.descripcio_es,
    thumbnailUrl: `${DOMINI}/${v.thumb}`, uploadDate: v.data, duration: v.durada,
    embedUrl: embed, contentUrl: watch, url,
    publisher: { '@type': 'Organization', name: 'Associacio Gourmets de Tarragona', url: DOMINI },
  };
  if (caps.length) {
    video.hasPart = caps.map((c, i) => ({
      '@type': 'Clip', name: c[2], startOffset: c[0],
      endOffset: i + 1 < caps.length ? caps[i + 1][0] : total,
      url: `${watch}&t=${c[0]}s`,
    }));
  }
  const ld = { '@context': 'https://schema.org', '@graph': [
    video,
    { '@type': 'WebPage', '@id': url, url, name: `${titolSeo} | Vídeo`, description: v.descripcio_es,
      inLanguage: 'es-ES', mainEntity: { '@id': embed }, isPartOf: { '@type': 'WebSite', name: 'Gourmets de Tarragona', url: DOMINI } },
    { '@type': 'BreadcrumbList', itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Inicio', item: `${DOMINI}/` },
      { '@type': 'ListItem', position: 2, name: 'Vídeos', item: `${DOMINI}/videos/` },
      { '@type': 'ListItem', position: 3, name: v.titol_es, item: url },
    ] },
  ] };

  /* Tres vídeos més de la sèrie, els següents de la llista */
  const i0 = VIDEOS.indexOf(v);
  const altres = [VIDEOS[(i0 + 1) % VIDEOS.length], VIDEOS[(i0 + 2) % VIDEOS.length], VIDEOS[(i0 + 3) % VIDEOS.length]];

  const capsHtml = !caps.length ? '' : `
  <section class="vp-caps" aria-label="Capítulos">
    ${t('vp-caps-tit', 'Capítulos', 'Capítols')}
    <ol>
${caps.map(c => `      <li><a href="${watch}&amp;t=${c[0]}s" target="_blank" rel="noopener"><time>${esc(c[1])}</time>${t('', c[2], c[3])}</a></li>`).join('\n')}
    </ol>
  </section>
`;

  return `<!DOCTYPE html>
<html lang="es" id="html-root">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<link rel="icon" type="image/png" sizes="32x32" href="../assets/img/favicon-32.png">
<link rel="shortcut icon" href="../favicon.ico">
<title>${esc(titolSeo)} | Vídeo · Gourmets de Tarragona</title>
<meta name="description" content="${esc(v.entradeta_es + ' ' + v.descripcio_es.split('. ')[0] + '.')}">
<meta name="author" content="Gourmets de Tarragona">
<meta name="robots" content="index, follow">
<link rel="canonical" href="${url}">
<meta property="og:type" content="video.other">
<meta property="og:url" content="${url}">
<meta property="og:title" content="${esc(v.titol_es)}">
<meta property="og:description" content="${esc(v.entradeta_es)}">
<meta property="og:image" content="${DOMINI}/${v.thumb}">
<meta property="og:site_name" content="Gourmets de Tarragona">
<meta property="og:locale" content="es_ES">
<meta property="og:locale:alternate" content="ca_ES">
<meta property="og:video" content="${watch}">
<meta property="video:duration" content="${total}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(v.titol_es)}">
<meta name="twitter:description" content="${esc(v.entradeta_es)}">
<meta name="twitter:image" content="${DOMINI}/${v.thumb}">
<script type="application/ld+json">
${JSON.stringify(ld)}
</script>
${CSS_COMU}
${CSS_VIDEO}
${LANG_HOLD}
</head>
<body>
<a class="skip-link t" href="#main" data-es="Saltar al contenido" data-ca="Salta al contingut">Saltar al contenido</a>

${NAV}

<main id="main" class="vp">
  <nav class="vp-migues" aria-label="Migas de pan">
    <a class="t" href="../index.html" data-es="Inicio" data-ca="Inici">Inicio</a><span aria-hidden="true">›</span><a class="t" href="index.html" data-es="Vídeos" data-ca="Vídeos">Vídeos</a>
  </nav>
  <h1 class="vp-h1 t" data-es="${esc(v.titol_es)}" data-ca="${esc(v.titol_ca)}">${esc(v.titol_es)}</h1>
  ${t('vp-entradeta', v.entradeta_es, v.entradeta_ca, 'p')}
  <div class="vp-marc">
    <iframe src="${embed}" title="${esc(v.titol_es)}" loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>
  </div>
  ${t('vp-meta', `${minuts(v.durada)} min · ${dataLlarga(v.data, 'es')}`, `${minuts(v.durada)} min · ${dataLlarga(v.data, 'ca')}`, 'p')}
  ${t('vp-desc', v.descripcio_es, v.descripcio_ca, 'p')}
${capsHtml}
  <a class="vp-cta t" href="../entrades/${v.slug}.html" data-es="Leer el artículo completo →" data-ca="Llegir l'article complet →">Leer el artículo completo →</a>

  <section class="vp-mes" aria-labelledby="vp-mes-tit">
    ${t('vp-mes-tit', 'Más vídeos de la serie', 'Més vídeos de la sèrie', 'h2', ' id="vp-mes-tit"')}
    <div class="vp-graella">
${altres.map(o => `      <article class="vp-card">
        <div class="vp-card-img"><a href="${o.slug}.html"><img src="../${esc(miniatura(o))}" alt="" loading="lazy" decoding="async" width="640" height="360"></a></div>
        <h3><a class="t" href="${o.slug}.html" data-es="${esc(o.titol_es)}" data-ca="${esc(o.titol_ca)}">${esc(o.titol_es)}</a></h3>
        ${t('', `${minuts(o.durada)} min`, `${minuts(o.durada)} min`, 'p')}
      </article>`).join('\n')}
    </div>
  </section>
</main>

${PEU}

${SET_LANG}
<script src="../assets/js/main.js?v=20261017"></script>
</body>
</html>
`;
}

/* ── 5. L'índex ── */
function index() {
  const url = `${DOMINI}/videos/`;
  const ld = { '@context': 'https://schema.org', '@graph': [
    { '@type': 'CollectionPage', '@id': url, url, name: 'La mesa de antes · Un gourmet en el tiempo',
      description: 'Los episodios de «Un gourmet en el tiempo»: un gourmet de hoy viaja por las épocas del Camp de Tarragona comiendo y bebiendo.',
      inLanguage: 'es-ES', isPartOf: { '@type': 'WebSite', name: 'Gourmets de Tarragona', url: DOMINI } },
    { '@type': 'ItemList', itemListElement: VIDEOS.map((v, i) => ({
      '@type': 'ListItem', position: i + 1, url: `${DOMINI}/videos/${v.slug}.html`, name: v.titol_es })) },
    { '@type': 'BreadcrumbList', itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Inicio', item: `${DOMINI}/` },
      { '@type': 'ListItem', position: 2, name: 'Vídeos', item: url },
    ] },
  ] };
  return `<!DOCTYPE html>
<html lang="es" id="html-root">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<link rel="icon" type="image/png" sizes="32x32" href="../assets/img/favicon-32.png">
<link rel="shortcut icon" href="../favicon.ico">
<title>La mesa de antes: qué se comía aquí · Gourmets de Tarragona</title>
<meta name="description" content="Los episodios de «Un gourmet en el tiempo»: qué se comía y se bebía en el Camp de Tarragona hace dos mil años, en 1324 o en 1050. Historia de la gastronomía en vídeo.">
<meta name="author" content="Gourmets de Tarragona">
<meta name="robots" content="index, follow">
<link rel="canonical" href="${url}">
<meta property="og:type" content="website">
<meta property="og:url" content="${url}">
<meta property="og:title" content="La mesa de antes · Un gourmet en el tiempo">
<meta property="og:description" content="Qué se comía y se bebía en el Camp de Tarragona hace dos mil años, en 1324 o en 1050.">
<meta property="og:image" content="${DOMINI}/${VIDEOS[0].thumb}">
<meta property="og:site_name" content="Gourmets de Tarragona">
<meta property="og:locale" content="es_ES">
<meta property="og:locale:alternate" content="ca_ES">
<script type="application/ld+json">
${JSON.stringify(ld)}
</script>
${CSS_COMU}
${CSS_VIDEO}
<style>
.vp-index-kicker{display:block;font-size:var(--fs-xs);font-weight:700;letter-spacing:var(--ls-wider);text-transform:uppercase;color:var(--gold);margin-bottom:12px;}
.vp-index-h1{font-family:var(--font-serif);font-size:clamp(1.8rem,5vw,3rem);color:var(--navy-dark);line-height:1.1;font-weight:700;margin:0 0 14px;}
.vp-index-sub{font-size:var(--fs-base);font-weight:300;color:var(--text);line-height:1.7;max-width:640px;margin:0 0 44px;}
.vp-index .vp-graella{gap:30px 24px;}
</style>
${LANG_HOLD}
</head>
<body>
<a class="skip-link t" href="#main" data-es="Saltar al contenido" data-ca="Salta al contingut">Saltar al contenido</a>

${NAV}

<main id="main" class="vp vp-index">
  <nav class="vp-migues" aria-label="Migas de pan">
    <a class="t" href="../index.html" data-es="Inicio" data-ca="Inici">Inicio</a><span aria-hidden="true">›</span><span class="t" data-es="Vídeos" data-ca="Vídeos">Vídeos</span>
  </nav>
  <span class="vp-index-kicker t" data-es="Un gourmet en el tiempo" data-ca="Un gourmet en el temps">Un gourmet en el tiempo</span>
  <h1 class="vp-index-h1 t" data-es="La mesa de antes" data-ca="La taula d'abans">La mesa de antes</h1>
  ${t('vp-index-sub', 'Un gourmet de hoy cierra los ojos, viaja a otra época del Camp de Tarragona y la recorre comiendo. Siempre vuelve al presente con un plato actual.', "Un gourmet d'avui tanca els ulls, viatja a una altra època del Camp de Tarragona i la recorre menjant. Sempre torna al present amb un plat actual.", 'p')}
  <div class="vp-graella">
${VIDEOS.map(v => `    <article class="vp-card">
      <div class="vp-card-img"><a href="${v.slug}.html"><img src="../${esc(miniatura(v))}" alt="" loading="lazy" decoding="async" width="640" height="360"></a></div>
      <h3><a class="t" href="${v.slug}.html" data-es="${esc(v.titol_es)}" data-ca="${esc(v.titol_ca)}">${esc(v.titol_es)}</a></h3>
      ${t('', `${minuts(v.durada)} min · ${v.entradeta_es}`, `${minuts(v.durada)} min · ${v.entradeta_ca}`, 'p')}
    </article>`).join('\n')}
  </div>
</main>

${PEU}

${SET_LANG}
<script src="../assets/js/main.js?v=20261017"></script>
</body>
</html>
`;
}

/* ── 6. Validar i escriure ── */
const errors = [];
for (const v of VIDEOS) {
  for (const c of ['slug', 'id', 'durada', 'data', 'thumb', 'titol_es', 'titol_ca', 'entradeta_es', 'entradeta_ca', 'descripcio_es', 'descripcio_ca']) {
    if (!v[c]) errors.push(`${v.slug || '?'}: falta ${c}`);
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v.data || '')) errors.push(`${v.slug}: data no vàlida (${v.data})`);
  if (!segons(v.durada)) errors.push(`${v.slug}: durada no vàlida (${v.durada})`);
  if (!existeix(v.thumb)) errors.push(`${v.slug}: no existeix ${v.thumb}`);
  if (!existeix('entrades/' + v.slug + '.html')) errors.push(`${v.slug}: no existeix l'article entrades/${v.slug}.html`);
  const llarg = ((v.titol_seo_es || v.titol_es) + ' | Vídeo · Gourmets de Tarragona').length;
  if (llarg > 70) errors.push(`${v.slug}: el <title> fa ${llarg} caràcters (posa-hi titol_seo_es)`);
}
if (errors.length) { console.error('ERRORS:\n  ' + errors.join('\n  ')); process.exit(1); }

if (!DRY && !fs.existsSync(path.join(REPO, 'videos'))) fs.mkdirSync(path.join(REPO, 'videos'));
let fets = 0; const senseCaps = [];
for (const v of VIDEOS) {
  const caps = capitols(v);
  if (!caps.length) senseCaps.push(v.slug);
  if (!DRY) fs.writeFileSync(path.join(REPO, 'videos', v.slug + '.html'), pagina(v, caps));
  fets++;
}
if (!DRY) fs.writeFileSync(path.join(REPO, 'videos', 'index.html'), index());

/* Si una pàgina programada ja existia (p. ex. generada amb --avui per provar),
   s'esborra: no ha d'estar al servidor abans d'hora. */
for (const v of PROGRAMATS) {
  const f = path.join(REPO, 'videos', v.slug + '.html');
  if (fs.existsSync(f) && !DRY) { fs.unlinkSync(f); console.log('  esborrada la pàgina programada videos/' + v.slug + '.html'); }
}
console.log(`${DRY ? 'Simulació: ' : ''}${fets} pàgines de vídeo + l'índex videos/index.html  (data: ${AVUI})`);
PROGRAMATS.forEach(v => console.log(`  programat ${v.data}  ${v.slug}  (encara no es genera)`));
if (senseCaps.length) console.log('  sense capítols (normal si el vídeo no en té): ' + senseCaps.join(', '));
if (!DRY) console.log('Passa després: node tools/publica-blog.js (hi refà el sitemap)');
