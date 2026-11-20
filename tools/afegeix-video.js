// ============================================================
// AFEGEIX VIDEO — Gourmets de Tarragona
// Posa la targeta del Short de YouTube al final de la cronica
// de cada visita, amb el seu marcatge VideoObject per a Google.
//
//   node tools/afegeix-video.js --dry   (nomes informa, no toca res)
//   node tools/afegeix-video.js         (aplica)
//
// Com s'usa: quan publiquis un Short a YouTube, obre
// tools/videos-visites.json, enganxa l'ID del video al camp "id"
// (els 11 caracters de youtube.com/shorts/XXXXXXXXXXX) i la data
// de publicacio a "data" (AAAA-MM-DD). Despres executa aquest script.
//
// Es idempotent: salta les entrades sense "id" i les que ja tenen
// la targeta posada, aixi que es pot executar tantes vegades com calgui.
// La miniatura ha d'existir a assets/img/_video/ (surt del propi Short).
// ============================================================
const fs = require('fs');
const path = require('path');

const DRY = process.argv.includes('--dry');
const REPO = path.resolve(__dirname, '..');
const SITE = 'https://www.gourmetsdetarragona.com';
const DADES = path.join(__dirname, 'videos-visites.json');

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

function targeta(v) {
  const url = 'https://www.youtube.com/shorts/' + v.id;
  const meta = 'Vídeo · ' + v.durada_text + ' · YouTube';
  return '  <section class="ef-sec ef-video" aria-label="Vídeo">\n'
    + '    <a class="ef-video-card" href="' + url + '" target="_blank" rel="noopener">\n'
    + '      <span class="ef-video-img">\n'
    + '        <img src="../assets/img/_video/' + v.thumb + '" alt="" loading="lazy" decoding="async" width="360" height="640">\n'
    + '        <span class="ef-video-play" aria-hidden="true"></span>\n'
    + '      </span>\n'
    + '      <span class="ef-video-txt">\n'
    + '        <span class="t ef-tit" data-es="' + esc(v.kicker_es) + '" data-ca="' + esc(v.kicker_ca) + '">' + v.kicker_es + '</span>\n'
    + '        <strong class="t" data-es="' + esc(v.titol_es) + '" data-ca="' + esc(v.titol_ca) + '">' + v.titol_es + '</strong>\n'
    + '        <span class="t ef-video-meta" data-es="' + esc(meta) + '" data-ca="' + esc(meta) + '">' + meta + '</span>\n'
    + '      </span>\n'
    + '    </a>\n'
    + '  </section>\n';
}

function videoObject(v) {
  const url = 'https://www.youtube.com/shorts/' + v.id;
  const obj = {
    '@context': 'https://schema.org', '@type': 'VideoObject',
    name: v.yt_titol, description: v.desc,
    thumbnailUrl: SITE + '/assets/img/_video/' + v.thumb,
    uploadDate: v.data, duration: v.durada,
    contentUrl: url, embedUrl: 'https://www.youtube.com/embed/' + v.id,
    publisher: {
      '@type': 'Organization', name: 'Gourmets de Tarragona', url: SITE + '/',
      logo: { '@type': 'ImageObject', url: SITE + '/assets/img/logo.png' }
    }
  };
  return '<script type="application/ld+json">' + JSON.stringify(obj) + '</script>\n';
}

const dades = JSON.parse(fs.readFileSync(DADES, 'utf8'));
let fets = 0, pendents = 0, ja = 0, errors = 0;

for (const v of dades.videos) {
  const fitxer = path.join(REPO, 'entrades', v.entrada);

  if (!v.id) { pendents++; console.log('  · ' + v.entrada + ' — sense ID encara'); continue; }
  if (!/^[\w-]{11}$/.test(v.id)) { errors++; console.log('  ! ' + v.entrada + ' — ID no valid: ' + v.id); continue; }
  if (!v.data) { errors++; console.log('  ! ' + v.entrada + ' — falta la data de publicacio'); continue; }
  if (!fs.existsSync(fitxer)) { errors++; console.log('  ! ' + v.entrada + ' — no trobo l entrada'); continue; }

  const thumb = path.join(REPO, 'assets', 'img', '_video', v.thumb);
  if (!fs.existsSync(thumb)) { errors++; console.log('  ! ' + v.entrada + ' — no trobo la miniatura ' + v.thumb); continue; }

  let s = fs.readFileSync(fitxer, 'utf8');
  if (s.includes('ef-video-card')) { ja++; console.log('  = ' + v.entrada + ' — ja la tenia'); continue; }

  const ancora = '<div class="ef-sec ef-comp">';
  const i = s.indexOf(ancora);
  if (i < 0) { errors++; console.log('  ! ' + v.entrada + ' — no trobo on inserir-la'); continue; }
  const salt = s.lastIndexOf('\n', i);
  s = s.slice(0, salt + 1) + targeta(v) + s.slice(salt + 1);

  const marca = '<!-- /BLOG:AUTO:FINAL -->';
  const j = s.indexOf(marca);
  if (j < 0) { console.log('  ~ ' + v.entrada + ' — sense marca FINAL, el VideoObject no s ha posat'); }
  else { s = s.slice(0, j) + videoObject(v) + s.slice(j); }

  if (!DRY) fs.writeFileSync(fitxer, s, 'utf8');
  fets++;
  console.log('  + ' + v.entrada + (DRY ? ' — (dry) s hi afegiria' : ' — targeta i VideoObject posats'));
}

console.log('\n' + (DRY ? '[dry] ' : '') + fets + ' afegits · ' + ja + ' ja hi eren · ' + pendents + ' pendents de publicar · ' + errors + ' amb problema');
if (fets && !DRY) console.log('Recorda pujar-ho amb deploy.bat.');
