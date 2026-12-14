const fs = require('fs'), path = require('path');
const icons = require('./tools/icons');
const { pages, renderPage, assertPage, DEFINITION, HOME_TITLE, HOME_FAQS, renderHomeAbout, renderHomeFaq, renderPrivacyApp, homeJsonLd, llmsTxt, linkify } = require('./src/pages/site-pages');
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
  `<meta property="og:title" content="${HOME_TITLE}">`,
  `<meta property="og:description" content="${DEFINITION}">`,
  '<meta property="og:locale" content="en_US">',
  '<meta property="og:type" content="website">',
  `<meta property="og:image" content="${ogImage}">`,
  '<meta property="og:image:width" content="1200">',
  '<meta property="og:image:height" content="630">',
  '<meta name="twitter:card" content="summary_large_image">',
  `<meta name="twitter:title" content="${HOME_TITLE}">`,
  `<meta name="twitter:description" content="${DEFINITION}">`,
  `<meta name="twitter:image" content="${ogImage}">`,
].filter(Boolean).join('\n');
const originForLd = site || 'https://northpolequill.com';
const jsonLd = homeJsonLd(originForLd);
const ogBlock = og + '\n' + `<script type="application/ld+json">${JSON.stringify(jsonLd).replace(/</g, '\\u003c')}</script>`;
const html = fs.readFileSync(path.join(src, 'index.html'), 'utf8')
  .replace('/*CSS*/', () => css)
  .replace('/*JS*/', () => js)
  .replace('<!--OG-->', () => ogBlock)
  .replace('<!--HOME-ABOUT-->', () => renderHomeAbout())
  .replace('<!--HOME-FAQ-->', () => renderHomeFaq())
  .replace('<!--PRIVACY-BODY-->', () => renderPrivacyApp());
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
// Search engines: robots.txt allows the whole site. Terms stay in the app (#terms).
// The guide pages, including this site's own privacy policy, are real HTML and are listed in the sitemap.
const origin = site || 'https://northpolequill.com';
// Bump lastmod only for URLs whose visible copy changed. Other URLs keep the previous date.
const SITEMAP_LASTMOD = '2026-12-08';
const SITEMAP_CHANGED = '2026-12-14';
const changedSlugs = new Set(['', 'draw-or-photo-letter-to-santa']);
fs.writeFileSync(path.join(dist, 'robots.txt'), `User-agent: *\nAllow: /\nAllow: /for-parents/\nAllow: /draw-or-photo-letter-to-santa/\nAllow: /safe-ai-santa-letter/\nAllow: /best-letter-to-santa-websites/\nAllow: /privacy/\nAllow: /llms.txt\n\nSitemap: ${origin}/sitemap.xml\n`);
fs.writeFileSync(path.join(dist, 'llms.txt'), llmsTxt(origin));
const urls = [
  { loc: origin + '/', changefreq: 'weekly', priority: '1.0', lastmod: changedSlugs.has('') ? SITEMAP_CHANGED : SITEMAP_LASTMOD },
  ...pages.map((p) => ({ loc: origin + '/' + p.slug + '/', changefreq: 'monthly', priority: '0.8', lastmod: changedSlugs.has(p.slug) ? SITEMAP_CHANGED : SITEMAP_LASTMOD })),
];
fs.writeFileSync(path.join(dist, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `  <url>
    <loc>${u.loc}</loc>
    <lastmod>${u.lastmod}</lastmod>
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
if (!html.includes('<title>' + HOME_TITLE + '</title>')) throw new Error('home title drift');
if (!html.includes('<meta name="description" content="' + DEFINITION + '">')) throw new Error('home description drift');
if (!html.includes('<h2 id="what-is-title">What is North Pole Quill?</h2>')) throw new Error('home is missing the what-is block');
if (!html.includes('best-letter-to-santa-websites/')) throw new Error('home does not link the comparison');
const homeLd = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
const homeTypes = homeLd['@graph'].map((n) => n['@type']);
['WebSite', 'Organization', 'FAQPage', 'WebPage'].forEach((t) => { if (!homeTypes.includes(t)) throw new Error('home JSON-LD missing ' + t); });
const homeApp = homeLd['@graph'].find((n) => Array.isArray(n['@type']) && n['@type'].includes('WebApplication'));
if (!homeApp || homeApp.offers.price !== '0' || homeApp.description !== DEFINITION) throw new Error('home WebApplication mismatch');
if (!homeApp.audience || homeApp.audience.map((a) => a.audienceType).sort().join(',') !== 'Children,Parents') throw new Error('home audience mismatch');
const homeOrg = homeLd['@graph'].find((n) => n['@type'] === 'Organization' && n.name === 'North Pole Quill');
if (!homeOrg || !homeOrg.parentOrganization || homeOrg.parentOrganization.name !== 'GHDM LLC' || !homeOrg.logo) throw new Error('home Organization mismatch');
const homeFaq = homeLd['@graph'].find((n) => n['@type'] === 'FAQPage');
if (!homeFaq || homeFaq.mainEntity.length !== HOME_FAQS.length) throw new Error('home FAQ count');
HOME_FAQS.forEach((item, i) => {
  if (homeFaq.mainEntity[i].name !== item.q || homeFaq.mainEntity[i].acceptedAnswer.text !== item.a) throw new Error('home FAQ drift: ' + item.q);
  if (!html.includes('<h3>' + item.q + '</h3>') || !html.includes('<p>' + linkify(item.a) + '</p>')) throw new Error('home FAQ not visible: ' + item.q);
});
const homeLinks = homeLd['@graph'].find((n) => n['@type'] === 'WebPage').significantLink || [];
['/for-parents/', '/safe-ai-santa-letter/', '/draw-or-photo-letter-to-santa/'].forEach((path) => {
  if (!homeLinks.includes(originForLd + path)) throw new Error('home JSON-LD missing ' + path);
});
const titles = [HOME_TITLE, ...pages.map((p) => p.title)];
const descriptions = [DEFINITION, ...pages.map((p) => p.description)];
if (new Set(titles).size !== titles.length) throw new Error('duplicate page title');
if (new Set(descriptions).size !== descriptions.length) throw new Error('duplicate meta description');
const keyFile = fs.readdirSync(dist).find((name) => /^[a-f0-9]{32}\.txt$/.test(name));
if (!keyFile) throw new Error('IndexNow key file missing');
const key = keyFile.slice(0, -4);
if (fs.readFileSync(path.join(dist, keyFile), 'utf8') !== key) throw new Error('IndexNow key file does not contain its name');
const llms = fs.readFileSync(path.join(dist, 'llms.txt'), 'utf8');
if (!llms.includes(DEFINITION)) throw new Error('llms.txt missing the definition');
if (!/toddlers/.test(llms) || !/preschoolers/.test(llms)) throw new Error('llms.txt missing toddlers and preschoolers');
const drawPage = pages.find((p) => p.slug === 'draw-or-photo-letter-to-santa');
if (!drawPage || !/toddlers/.test(drawPage.description) || !/preschoolers/.test(drawPage.description)) throw new Error('draw page description missing toddlers and preschoolers');
if (!drawPage.lead || !drawPage.lead.some((b) => b.h2 === 'Best for toddlers and preschoolers (ages 2-5)')) throw new Error('toddler section missing');
if (!drawPage.blocks.some((b) => b.h2 === 'How the AI reply works')) throw new Error('AI reply section missing');
if (!HOME_FAQS.some((item) => item.q === "Can a toddler or preschooler who can't write yet use North Pole Quill?")) throw new Error('home toddler FAQ missing');
const sitemap = fs.readFileSync(path.join(dist, 'sitemap.xml'), 'utf8');
if (!sitemap.includes('<loc>' + origin + '/</loc>\n    <lastmod>' + SITEMAP_CHANGED + '</lastmod>')) throw new Error('home lastmod not bumped');
if (!sitemap.includes('<loc>' + origin + '/draw-or-photo-letter-to-santa/</loc>\n    <lastmod>' + SITEMAP_CHANGED + '</lastmod>')) throw new Error('draw page lastmod not bumped');
if (!sitemap.includes('<loc>' + origin + '/privacy/</loc>\n    <lastmod>' + SITEMAP_LASTMOD + '</lastmod>')) throw new Error('unchanged sitemap lastmod drifted');
if (!html.includes('northpolequill.com')) throw new Error('home privacy identity missing');
// syntax check
try { new Function(js); } catch (e) { console.error('JS SYNTAX ERROR:', e.message); process.exit(1); }
console.log('built', (html.length / 1024).toFixed(1) + ' KB', site ? 'site ' + site : 'relative assets');
