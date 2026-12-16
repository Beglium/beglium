// Builds one shareable page per proposal and language, e.g. /nl/noodrem/,
// from the proposals on the language's home page. The home page stays the
// single source: change a proposal there, then run this script (`npm run stamp`
// runs it first), and the separate pages follow.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

const root = new URL('../public/', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');

const SLUGS = {
  nl: ['noodrem', 'burgerkamer', 'open-weg'],
  fr: ['frein-d-urgence', 'chambre-citoyenne', 'voie-ouverte'],
  de: ['notbremse', 'buergerkammer', 'offener-weg']
};

const T = {
  nl: {
    of: (i) => 'Voorstel ' + i + ' van 3',
    back: '← Alle voorstellen en de rest van Beglium',
    share: 'Deel dit voorstel', copied: 'Link gekopieerd.',
    join: 'Word Begl', joinText: 'Eens? Of net niet? Word Begl en stem mee over wat Beglium hierna doet. Eén hoed, één stem.',
    critique: 'Zie je een fout? Zeg het.',
    others: 'De andere voorstellen',
    notpipe: 'Dit is een burgerinitiatief en geen overheidssite. Officiële informatie vind je op',
    lang: 'Taal', foot: 'Alle teksten, beelden en code: publiek domein (CC0).',
    link: 'Deel alleen dit voorstel →', locale: 'nl_BE'
  },
  fr: {
    of: (i) => 'Proposition ' + i + ' sur 3',
    back: '← Toutes les propositions et le reste de Beglium',
    share: 'Partagez cette proposition', copied: 'Lien copié.',
    join: 'Devenez Begle', joinText: 'D\'accord ? Ou justement pas ? Devenez Begle et votez sur ce que Beglium fera ensuite. Un chapeau, une voix.',
    critique: 'Vous voyez une erreur ? Dites-le.',
    others: 'Les autres propositions',
    notpipe: 'Ceci est une initiative citoyenne, pas un site des autorités. Les informations officielles se trouvent sur',
    lang: 'Langue', foot: 'Tous les textes, images et le code : domaine public (CC0).',
    link: 'Partager seulement cette proposition →', locale: 'fr_BE'
  },
  de: {
    of: (i) => 'Vorschlag ' + i + ' von 3',
    back: '← Alle Vorschläge und der Rest von Beglium',
    share: 'Diesen Vorschlag teilen', copied: 'Link kopiert.',
    join: 'Werden Sie Beglier', joinText: 'Einverstanden? Oder gerade nicht? Werden Sie Beglier und stimmen Sie darüber ab, was Beglium als Nächstes tut. Ein Hut, eine Stimme.',
    critique: 'Sehen Sie einen Fehler? Sagen Sie es.',
    others: 'Die anderen Vorschläge',
    notpipe: 'Dies ist eine Bürgerinitiative und keine Behördenseite. Offizielle Informationen finden Sie auf',
    lang: 'Sprache', foot: 'Alle Texte, Bilder und Code: gemeinfrei (CC0).',
    link: 'Nur diesen Vorschlag teilen →', locale: 'de_BE'
  }
};

const strip = (html) => html.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
const attr = (text) => text.replace(/&/g, '&amp;').replace(/"/g, '&quot;');

function proposals(lang) {
  const html = readFileSync(join(root, lang, 'index.html'), 'utf8');
  const head = html.match(/<link href="https:\/\/fonts\.googleapis\.com[^>]+>/)[0];
  const css = html.match(/<link rel="stylesheet" href="[^"]+">/)[0].replace('../assets/', '../../assets/');
  const arts = html.match(/<article class="prop">[\s\S]*?<\/article>/g);
  if (!arts || arts.length !== 3) throw new Error(lang + ': expected 3 proposals');
  return {
    head, css,
    items: arts.map(a => {
      const clean = a.replace(/\s*<p class="prop-link">[\s\S]*?<\/p>/, '');
      return {
        html: clean,
        title: strip(clean.match(/<h3>([\s\S]*?)<\/h3>/)[1]),
        lead: strip(clean.match(/<p class="prop-lead">([\s\S]*?)<\/p>/)[1])
      };
    })
  };
}

const all = Object.fromEntries(Object.keys(SLUGS).map(l => [l, proposals(l)]));

for (const lang of Object.keys(SLUGS)) {
  const t = T[lang], { head, css, items } = all[lang];
  items.forEach((p, i) => {
    const slug = SLUGS[lang][i];
    const url = `https://beglium.be/${lang}/${slug}/`;
    const switcher = Object.keys(SLUGS).map(l => l === lang ? `<span>${l.toUpperCase()}</span>` : `<a href="../../${l}/${SLUGS[l][i]}/" hreflang="${l}">${l.toUpperCase()}</a>`).join('');
    const alternates = Object.keys(SLUGS).filter(l => l !== lang).map(l => `<link rel="alternate" hreflang="${l}" href="../../${l}/${SLUGS[l][i]}/">`).join('\n');
    const article = p.html
      .replace('<article class="prop">', `<article class="prop prop-n${i + 1}">`)
      .replace(/href="#([^"]*)"/g, 'href="../#$1"');
    const others = items.map((o, j) => j === i ? '' : `      <li><a href="../${SLUGS[lang][j]}/"><strong>${o.title}</strong></a> ${o.lead}</li>`).filter(Boolean).join('\n');
    const page = `<!DOCTYPE html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${p.title} · Beglium</title>
<meta name="description" content="${attr(p.lead)}">
${alternates}
<meta property="og:type" content="article">
<meta property="og:site_name" content="Beglium">
<meta property="og:url" content="${url}">
<meta property="og:locale" content="${t.locale}">
<meta property="og:title" content="${attr(p.title)}">
<meta property="og:description" content="${attr(p.lead)}">
<meta property="og:image" content="https://beglium.be/share.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<link rel="canonical" href="${url}">
<link rel="icon" type="image/png" href="/favicon.png">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
${head}
${css}
</head>
<body>
<!-- Generated by scripts/build-proposals.mjs from ../index.html: edit the proposal there, not here. -->

<div class="notpipe" role="note">
  <span><em>Ceci n'est pas belgium.be.</em> ${t.notpipe} <a href="https://www.belgium.be">belgium.be</a>.</span>
  <nav class="langswitch" aria-label="${t.lang}">${switcher}</nav>
</div>
<div class="tricolor"></div>

<main class="wrap single">
  <p class="back"><a href="../#proposals">${t.back}</a></p>
  <p class="eyebrow">${t.of(i + 1)}</p>
${article}
  <div class="single-cta">
    <p><button class="btn small" type="button" id="share-prop">${t.share}</button><span class="copied" aria-live="polite"></span></p>
    <p>${t.joinText}</p>
    <p><a class="btn" href="../#join">${t.join}</a> <a class="critique-link" href="../#critique">${t.critique}</a></p>
  </div>
  <h3 class="sub">${t.others}</h3>
  <ul class="others">
${others}
  </ul>
</main>

<footer>
  <div class="wrap">
    <p class="big">Ceci n'est pas belgium.be.</p>
    <p>${t.foot}</p>
  </div>
</footer>
<script>
  document.getElementById('share-prop').addEventListener('click', async function () {
    var url = location.href.split('?')[0].split('#')[0];
    try {
      if (navigator.share) { await navigator.share({ title: document.title, text: ${JSON.stringify(p.lead)}, url: url }); return; }
      await navigator.clipboard.writeText(url);
      this.nextElementSibling.textContent = ${JSON.stringify(t.copied)};
    } catch (e) { /* cancelled */ }
  });
</script>
</body>
</html>
`;
    mkdirSync(join(root, lang, slug), { recursive: true });
    writeFileSync(join(root, lang, slug, 'index.html'), page);
    console.log('built', lang + '/' + slug + '/');
  });
}

// On the home pages: a link under each proposal to its own page.
for (const lang of Object.keys(SLUGS)) {
  const file = join(root, lang, 'index.html');
  let html = readFileSync(file, 'utf8');
  let i = 0;
  html = html.replace(/<article class="prop">([\s\S]*?)\n    <\/article>/g, (m, body) => {
    body = body.replace(/\s*<p class="prop-link">[\s\S]*?<\/p>/, ''); // rerunning must not add a second link
    const link = `\n      <p class="prop-link"><a href="${SLUGS[lang][i++]}/">${T[lang].link}</a></p>`;
    return `<article class="prop">${body}${link}\n    </article>`;
  });
  if (i !== 3) throw new Error(lang + ': linked ' + i + ' proposals');
  writeFileSync(file, html);
}
