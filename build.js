const fs = require('fs'), path = require('path');
const icons = require('./tools/icons');
const { pages, renderPage, assertPage } = require('./src/pages/site-pages');
const src = path.join(__dirname, 'src');
const css = fs.readFileSync(path.join(src, 'styles.css'), 'utf8');
const fonts = fs.readFileSync(path.join(src, 'fonts.json'), 'utf8');
const js = fs.readdirSync(path.join(src, 'js')).sort().map((f) => fs.readFileSync(path.join(src, 'js', f), 'utf8')).join('\n')
  .replace('/*FONTS*/null', () => fonts);
if (/<\/script/i.test(js)) throw new Error('script end tag inside JS');
// Public origin for canonical and link previews. Override with NPP_SITE_URL.
const siteRaw = process.env.NPP_SITE_URL || 'https://northpolequill.com';
const site = /^https:\/\/[A-Za-z0-9.-]+(?::\d+)?$/i.test(siteRaw) ? siteRaw.replace(/\/$/, '') : '';
const ogImage = site ? site + '/og.png' : 'og.png';
const og = [
  site ? `<link rel="canonical" href="${site}/">` : '',
  site ? `<meta property="og:url" content="${site}/">` : '',
  '<meta property="og:site_name" content="North Pole Quill">',
  '<meta property="og:title" content="North Pole Quill: write to Santa, watch him write back">',
  '<meta property="og:description" content="Write a letter to Santa and watch his quill write back, stroke by stroke. Type it, draw it, or snap a photo of a paper letter. Free, with no ads, no account, and no email address.">',
  '<meta property="og:locale" content="en_US">',
  '<meta property="og:type" content="website">',
  `<meta property="og:image" content="${ogImage}">`,
  '<meta property="og:image:width" content="1200">',
  '<meta property="og:image:height" content="630">',
  '<meta name="twitter:card" content="summary_large_image">',
  '<meta name="twitter:title" content="North Pole Quill: write to Santa, watch him write back">',
  '<meta name="twitter:description" content="Write a letter to Santa and watch his quill write back, stroke by stroke. Type it, draw it, or snap a photo of a paper letter. Free, with no ads, no account, and no email address.">',
  `<meta name="twitter:image" content="${ogImage}">`,
].filter(Boolean).join('\n');
const originForLd = site || 'https://northpolequill.com';
const jsonLd = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'WebSite',
      '@id': originForLd + '/#website',
      name: 'North Pole Quill',
      url: originForLd + '/',
      publisher: { '@id': originForLd + '/#org' },
      hasPart: pages.map((p) => ({ '@type': 'WebPage', name: p.h1, url: originForLd + '/' + p.slug + '/' })),
    },
    { '@type': 'Organization', '@id': originForLd + '/#org', name: 'North Pole Quill', legalName: 'GHDM LLC', url: originForLd + '/', logo: originForLd + '/icon-512.png' },
  ],
};
const ogBlock = og + '\n' + `<script type="application/ld+json">${JSON.stringify(jsonLd)}</script>`;
const html = fs.readFileSync(path.join(src, 'index.html'), 'utf8').replace('/*CSS*/', () => css).replace('/*JS*/', () => js).replace('<!--OG-->', () => ogBlock);
const dist = path.join(__dirname, 'dist');
fs.mkdirSync(dist, { recursive: true });
fs.writeFileSync(path.join(dist, 'index.html'), html);
const stat = path.join(src, 'static');
for (const file of fs.readdirSync(stat)) fs.copyFileSync(path.join(stat, file), path.join(dist, file));
fs.writeFileSync(path.join(dist, 'icon-48.png'), icons.icon(48));
fs.writeFileSync(path.join(dist, 'icon-96.png'), icons.icon(96));
fs.writeFileSync(path.join(dist, 'icon-192.png'), icons.icon(192));
fs.writeFileSync(path.join(dist, 'icon-512.png'), icons.icon(512));
fs.writeFileSync(path.join(dist, 'apple-touch-icon.png'), icons.icon(180));
fs.writeFileSync(path.join(dist, 'favicon.ico'), icons.ico([16, 32, 48]));
if (!fs.existsSync(path.join(stat, 'og.png'))) fs.writeFileSync(path.join(dist, 'og.png'), icons.og());
// Search engines: robots.txt allows the whole site. Privacy and Terms stay in-page
// (#privacy, #terms). The guide pages are real HTML and are listed in the sitemap.
const origin = site || 'https://northpolequill.com';
const today = new Date().toISOString().slice(0, 10);
fs.writeFileSync(path.join(dist, 'robots.txt'), `User-agent: *\nAllow: /\nAllow: /for-parents/\nAllow: /draw-or-photo-letter-to-santa/\nAllow: /safe-ai-santa-letter/\n\nSitemap: ${origin}/sitemap.xml\n`);
const urls = [
  { loc: origin + '/', changefreq: 'weekly', priority: '1.0' },
  ...pages.map((p) => ({ loc: origin + '/' + p.slug + '/', changefreq: 'monthly', priority: '0.8' })),
];
fs.writeFileSync(path.join(dist, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `  <url>
    <loc>${u.loc}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>${u.changefreq}</changefreq>
    <priority>${u.priority}</priority>
  </url>`).join('\n')}
</urlset>
`);
fs.copyFileSync(path.join(src, 'pages', 'guide.css'), path.join(dist, 'guide.css'));
// Private admin dashboard. noindex, not in the sitemap, not cached by the service worker.
fs.mkdirSync(path.join(dist, 'admin'), { recursive: true });
fs.copyFileSync(path.join(src, 'admin', 'index.html'), path.join(dist, 'admin', 'index.html'));
for (const page of pages) {
  const htmlPage = renderPage(page, origin);
  assertPage(htmlPage, page);
  const dir = path.join(dist, page.slug);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'index.html'), htmlPage);
}
if (!html.includes('<h1 class="home-h1">')) throw new Error('home page is missing a visible h1');
if (/<h1[^>]*\ssr-only/.test(html)) throw new Error('the home h1 is still hidden from view');
// syntax check
try { new Function(js); } catch (e) { console.error('JS SYNTAX ERROR:', e.message); process.exit(1); }
console.log('built', (html.length / 1024).toFixed(1) + ' KB', site ? 'site ' + site : 'relative assets');
