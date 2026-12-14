'use strict';

/* Static guide pages. Facts here must match the app and the santa function.
   build.js turns this module into dist/<slug>/index.html. */

const GITHUB = 'https://github.com/daltonmyers34-netizen/north-pole-post';

const FEATURES = [
  'Type a letter',
  'Draw with a finger or stylus using pen, crayon, or glitter',
  'Photograph a paper letter',
  'Dictate a letter where the browser supports speech recognition',
  'Reply written on screen stroke by stroke',
  'Read the reply aloud when the device can speak',
  'Save a keepsake picture',
  'No account and no email address',
];

const DEFINITION = 'North Pole Quill is a free, ad-free website where a child types, draws, or photographs a letter to Santa and gets a personal reply written on the screen. It is run by GHDM LLC for parents and children. It is not a quill pen, a calligraphy set, or a paper craft kit, and it is not affiliated with other sites named North Pole Post.';
const APP_DESCRIPTION = DEFINITION;
const HOME_TITLE = 'North Pole Quill: a free website where a child writes to Santa and gets a reply';
const CHECKED = 'December 8, 2026';

function pageDescription(tail) {
  return DEFINITION + ' ' + tail;
}

const ABOUT = [
  'North Pole Quill is a free website where a child types, draws, or photographs a letter to Santa and gets a personal reply, written on the screen stroke by stroke.',
  'It is made for a parent and child together, with no ads, no account, and no email address, and the first time it opens on a device a grown-up answers a short sum and agrees to this site\'s privacy policy and terms.',
  'The words and any picture go through North Pole Quill\'s server to Anthropic to write the reply, are not kept on North Pole Quill\'s servers, and stay in this browser until you clear the site\'s data.',
];
const ABOUT_NOT = 'North Pole Quill is not a quill pen, a calligraphy set, or a paper craft kit, and it is not affiliated with other sites named North Pole Post.';

const TODDLER_Q = 'Can a toddler or preschooler who can\'t write yet use North Pole Quill?';
const TODDLER_A = 'Yes. No typing is needed. A child can draw or scribble on the screen with a finger or a stylus, and a scribble is enough. A grown-up can photograph a paper drawing. Under Who writes back, choose Santa or an elf. The reply is written on the screen, so a grown-up can read it aloud. When the device can speak, Read it to me reads it aloud too. Please use a first name only, or leave the name blank, and leave out a last name, address, school, and phone number. North Pole Quill is free, it shows no ads, and there is no account. A grown-up agrees once on the device before a child starts. A grown-up can optionally buy the elves cocoa from the grown-ups area. That gift is not required, and it does not change what a child can do. How to do it is at https://northpolequill.com/draw-or-photo-letter-to-santa/.';

const HOME_FAQS = [
  {
    q: 'What is North Pole Quill?',
    a: DEFINITION + ' A grown-up agrees once on the device before a child writes. Read more at https://northpolequill.com/for-parents/, https://northpolequill.com/safe-ai-santa-letter/, and https://northpolequill.com/draw-or-photo-letter-to-santa/.',
  },
  {
    q: 'Is North Pole Quill free?',
    a: 'Yes. North Pole Quill is free to use. It shows no ads and has no paid upgrade. There is no account and no email address. A grown-up can optionally buy the elves cocoa from the grown-ups area. That gift is not required, and it does not change what a child can do.',
  },
  {
    q: 'Is North Pole Quill safe for a child?',
    a: 'It is meant to be used with a grown-up. Please use a first name only, and leave out a last name, address, school, and phone number. The words and any picture are sent through North Pole Quill\'s server to Anthropic, the company that makes Claude, so an AI model can write the reply. North Pole Quill does not store the letter, the picture, the name, or the reply on its servers, and it does not log what a letter says. The letter and the reply stay in this browser until you clear the site\'s data. There are no ads, and information is not sold. The full account is at https://northpolequill.com/safe-ai-santa-letter/.',
  },
  {
    q: 'How does Santa reply?',
    a: 'An AI model playing Santa, or a workshop elf if the child chooses one, writes a reply to the letter that was sent. A quill then draws that reply on the screen, stroke by stroke. It is a story, not a promise that a gift will arrive. The model is instructed not to promise a specific present and not to ask for personal details. If the helper cannot be reached, the page shows a standby letter that is stored in the app.',
  },
  {
    q: 'Can my child draw a letter instead of typing?',
    a: 'Yes. A child can draw on the screen with a finger or a stylus, or a grown-up can photograph a letter written on paper. Where the browser supports speech recognition, a child can also speak and the words are written into the letter. Nothing is mailed. How to do it is at https://northpolequill.com/draw-or-photo-letter-to-santa/.',
  },
  {
    q: TODDLER_Q,
    a: TODDLER_A,
  },
  {
    q: 'How fast is the reply?',
    a: 'The reply starts appearing on the screen while it is still being written, so a child can watch the quill before the whole letter is finished. A typed letter uses a faster model. A letter with a drawing or a photo uses a larger one and can take longer. Faster speeds the quill up, and Finish shows the rest of the letter at once. If the helper does not answer, the page shows a standby letter stored in the app, and Ask Santa again tries once more.',
  },
];

const PRIVACY_SECTIONS = [
  {
    h: '',
    paragraphs: [
      'This is the privacy policy of North Pole Quill (northpolequill.com), a website operated by GHDM LLC. It applies only to this site. It is not the privacy policy of peppermintquill.com, of a quill pen, calligraphy, or craft-kit shop, or of any other site named North Pole Post.',
      'This policy explains what happens when a family uses North Pole Quill, a free site where a child can write to Santa and watch his quill write back.',
    ],
  },
  {
    h: 'What a child can send',
    paragraphs: [
      'A letter typed in the page, a drawing, a photo of a paper letter, and a first name. Please do not include a last name, address, school, phone number, or any other contact detail. Santa\'s reply is written so that it does not ask for those.',
    ],
  },
  {
    h: 'Where a letter goes',
    paragraphs: [
      'When a letter is sent, the words and any picture are sent through North Pole Quill\'s server to Anthropic, the company that makes Claude, so the model can write Santa\'s reply. Anthropic processes that content under its own terms. We use the reply to draw the handwriting on this device. The server does not keep a copy of the letter, the picture, the name, or the reply.',
    ],
  },
  {
    h: 'What we store',
    paragraphs: [
      'We do not store letter text, pictures, names, or replies on our servers. The only server record is a short-lived counter used to limit how many letters one connection can send. That counter is keyed by a one-way hash of the network address, not by the address itself, and old counters are deleted after a few days. There is also a site-wide daily cap so the service cannot run away. We do not log what a letter says.',
      'To see whether the site is working, we also count anonymous visits and button taps, such as a page opening, a letter being sent, or a keepsake being saved. Each count is a plain event name with a few coarse labels, a random number made fresh for each browser tab, and the name of the website that sent the visitor, if there was one. The first page opening in a tab also sends a random device number kept in this browser, so we can count how many devices visited, not just how many tabs were opened. On the server that number is stored only as a one-way hash, and it is never tied to a letter, a name, or an address. It holds no names, no letter text, no pictures, and no address. We use no cookies and no outside analytics company. A browser that sends Do Not Track or Global Privacy Control is not counted. Clearing this site\'s data starts a new device number. We also keep daily totals for the service, such as how many letters were processed and what the AI cost.',
      'On this device, letters, replies, grown-up notes, settings, and the record that a grown-up agreed are kept in the browser\'s localStorage. They stay in this browser until you clear the site\'s data. They are not an account, and they do not follow the child to another device.',
    ],
  },
  {
    h: 'Grown-up agreement',
    paragraphs: [
      'The first time the site opens on a device, before a child starts writing, a parent or guardian answers a simple question and agrees to this policy and the terms. That agreement is saved in this browser so it is asked only once. Looking around the page, finding elves, and opening the calendar do not send anything to the AI.',
    ],
  },
  {
    h: 'Children',
    paragraphs: [
      'This site is meant to be used with a grown-up. It is built to collect as little as possible. We do not show ads, and we do not sell information.',
    ],
  },
  {
    h: 'Contact',
    paragraphs: [
      'North Pole Quill is operated by GHDM LLC. This policy is published for northpolequill.com only. The same words are on https://northpolequill.com/privacy/. Questions go through the North Pole Quill project page on GitHub: ' + GITHUB + '. A plain-language version of these practices is at https://northpolequill.com/safe-ai-santa-letter/.',
    ],
  },
];

const fiveYearOld = {
  q: 'My child is 5 and can\'t type yet. How can she write to Santa?',
  a: [
    'She can draw her letter on the screen with a finger or a stylus, say it out loud where the browser shows a Say it out loud button, or you can photograph a letter she wrote or drew on paper. The letter itself does not have to be typed.',
    'The first time North Pole Quill opens on a device, a grown-up answers one short sum and agrees to the privacy policy and the terms. The first-name box is optional. Please put a first name only.',
  ],
};

const handwritten = {
  q: 'Can my child send a handwritten letter or drawing without mailing it?',
  a: [
    'Yes. Choose Photo, pick a picture of the paper letter, and the reply is written on the screen. Nothing is put in the mail. This is a digital reply, not a mailed letter.',
    'The photo is sent so the reply can be written. North Pole Quill does not keep that photo on its servers. Please do not photograph people, and leave last names, addresses, school names, and phone numbers off the page.',
  ],
};

const account = {
  q: 'Do I need an account or an email address?',
  a: [
    'No. North Pole Quill does not ask for an email address, and there is no account to create. A short-lived counter, keyed to a one-way hash of the network address, limits how many letters one connection can send. Old counters are deleted after a few days. The site also keeps anonymous usage counts, with no names, letter text, or addresses, and uses no cookies. A random number in this browser is used only to count unique devices; clearing the site\'s data starts a new one.',
  ],
};

const free = {
  q: 'Is it free?',
  a: [
    'Yes. North Pole Quill is free to use. It shows no ads and has no paid upgrade. A grown-up can optionally buy the elves cocoa from the grown-ups area. That gift is not required, and it does not change what a child can do.',
  ],
};

const whoRuns = {
  q: 'Who runs North Pole Quill?',
  a: [
    'GHDM LLC runs North Pole Quill (northpolequill.com). North Pole Quill is not affiliated with northpole.place or with other North Pole websites. Questions go through the project page on GitHub: ' + GITHUB,
  ],
};

function esc(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function linkify(s) {
  return esc(s).replace(/https:\/\/northpolequill\.com(?:\/[a-z0-9-]+)*\/?/g, (url) => {
    const path = url.replace(/^https:\/\/northpolequill\.com/, '') || '/';
    return `<a href="${esc(path)}">${esc(url)}</a>`;
  });
}

function cellHtml(c) {
  if (c && typeof c === 'object') {
    const ext = /^https?:/i.test(c.href);
    return `<a href="${esc(c.href)}"${ext ? ' rel="noopener noreferrer"' : ''}>${esc(c.text)}</a>`;
  }
  return esc(c);
}

function renderBlocks(blocks) {
  return blocks.map((b) => {
    if (b.p) return `<p>${esc(b.p)}</p>`;
    if (b.note) return `<p class="note">${esc(b.note)}</p>`;
    if (b.h2) return `<h2>${esc(b.h2)}</h2>`;
    if (b.ol) return `<ol>${b.ol.map((item) => `<li>${esc(item)}</li>`).join('')}</ol>`;
    if (b.ul) return `<ul>${b.ul.map((item) => `<li>${esc(item)}</li>`).join('')}</ul>`;
    if (b.links) {
      return `<ul>${b.links.map((l) => `<li><a href="${esc(l.href)}"${/^https?:/i.test(l.href) ? ' rel="noopener noreferrer"' : ''}>${esc(l.text)}</a></li>`).join('')}</ul>`;
    }
    if (b.table) {
      const head = b.table.columns.map((h) => `<th scope="col">${esc(h)}</th>`).join('');
      const body = b.table.rows.map((row) => `<tr>${row.map((c) => `<td>${cellHtml(c)}</td>`).join('')}</tr>`).join('');
      return `<div class="tablewrap"><table><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table></div>`;
    }
    throw new Error('unknown block');
  }).join('\n');
}

function renderFaqs(faqs) {
  return `<h2 id="faq-title">${esc(faqs.title)}</h2>
${faqs.items.map((item) => `<article class="qa">
<h3>${esc(item.q)}</h3>
${item.a.map((p) => `<p>${esc(p)}</p>`).join('\n')}
</article>`).join('\n')}`;
}

function orgNode(origin) {
  return {
    '@type': 'Organization',
    '@id': `${origin}/#org`,
    name: 'North Pole Quill',
    url: `${origin}/`,
    logo: `${origin}/icon-512.png`,
    description: DEFINITION,
    parentOrganization: { '@type': 'Organization', name: 'GHDM LLC', legalName: 'GHDM LLC' },
  };
}

function appNode(origin) {
  return {
    '@type': ['SoftwareApplication', 'WebApplication'],
    '@id': `${origin}/#app`,
    name: 'North Pole Quill',
    url: `${origin}/`,
    applicationCategory: 'EntertainmentApplication',
    operatingSystem: 'Web',
    isAccessibleForFree: true,
    description: DEFINITION,
    featureList: FEATURES,
    audience: [
      { '@type': 'PeopleAudience', audienceType: 'Parents' },
      { '@type': 'PeopleAudience', audienceType: 'Children' },
    ],
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
    publisher: { '@type': 'Organization', name: 'GHDM LLC', legalName: 'GHDM LLC' },
  };
}

function websiteNode(origin) {
  return {
    '@type': 'WebSite',
    '@id': `${origin}/#website`,
    name: 'North Pole Quill',
    url: `${origin}/`,
    description: DEFINITION,
    publisher: { '@id': `${origin}/#org` },
    hasPart: pages.map((p) => ({ '@type': 'WebPage', name: p.h1, url: `${origin}/${p.slug}/` })),
  };
}

function faqNode(url, id, items) {
  return {
    '@type': 'FAQPage',
    '@id': id,
    url,
    mainEntity: items.map((item) => ({
      '@type': 'Question',
      name: item.q,
      acceptedAnswer: { '@type': 'Answer', text: Array.isArray(item.a) ? item.a.join('\n\n') : item.a },
    })),
  };
}

function jsonLd(page, origin) {
  const pageUrl = `${origin}/${page.slug}/`;
  const graph = [
    websiteNode(origin),
    orgNode(origin),
    appNode(origin),
    {
      '@type': 'WebPage',
      '@id': `${pageUrl}#page`,
      url: pageUrl,
      name: page.h1,
      description: page.description,
      isPartOf: { '@id': `${origin}/#website` },
      about: { '@id': `${origin}/#app` },
      publisher: { '@id': `${origin}/#org` },
      inLanguage: 'en',
      mainEntity: { '@id': `${pageUrl}#faq` },
      significantLink: [
        `${origin}/for-parents/`,
        `${origin}/safe-ai-santa-letter/`,
        `${origin}/draw-or-photo-letter-to-santa/`,
      ],
    },
    faqNode(pageUrl, `${pageUrl}#faq`, page.faqs.items),
  ];
  if (page.list) {
    graph.push({
      '@type': 'ItemList',
      '@id': `${pageUrl}#list`,
      name: page.listTitle,
      itemListOrder: 'https://schema.org/ItemListUnordered',
      numberOfItems: page.list.length,
      itemListElement: page.list.map((item, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        name: item.name,
        url: item.url,
        description: item.description,
      })),
    });
  }
  return { '@context': 'https://schema.org', '@graph': graph };
}

const STAR = '<svg viewBox="0 0 40 40" width="34" height="34" aria-hidden="true"><circle cx="20" cy="20" r="18" fill="none" stroke="currentColor" stroke-width="1.6" stroke-dasharray="2.5 3"></circle><circle cx="20" cy="20" r="13" fill="none" stroke="currentColor" stroke-width="1.4"></circle><path d="M20 10.5l2.6 6 6.4.5-4.9 4.2 1.6 6.3L20 24l-5.7 3.5 1.6-6.3-4.9-4.2 6.4-.5z" fill="currentColor"></path></svg>';

function renderPage(page, origin) {
  const safeOrigin = String(origin || 'https://northpolequill.com').replace(/\/$/, '');
  const url = `${safeOrigin}/${page.slug}/`;
  const nav = [
    { slug: 'for-parents', href: '../for-parents/', text: 'For parents' },
    { slug: 'draw-or-photo-letter-to-santa', href: '../draw-or-photo-letter-to-santa/', text: 'Draw or photo' },
    { slug: 'safe-ai-santa-letter', href: '../safe-ai-santa-letter/', text: 'What we keep' },
    { slug: 'best-letter-to-santa-websites', href: '../best-letter-to-santa-websites/', text: 'Compare' },
    { slug: 'privacy', href: '../privacy/', text: 'Privacy' },
  ];
  const ld = JSON.stringify(jsonLd(page, safeOrigin)).replace(/</g, '\\u003c');
  const figure = page.figure
    ? `<figure class="figure"><img src="${esc(page.figure.src)}" width="${page.figure.width}" height="${page.figure.height}" alt="${esc(page.figure.alt)}"><figcaption>${esc(page.figure.caption)}</figcaption></figure>`
    : '';
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(page.title)}</title>
<meta name="description" content="${esc(page.description)}">
<meta name="robots" content="index, follow">
<meta name="theme-color" content="#0a1533">
<link rel="canonical" href="${esc(url)}">
<meta property="og:site_name" content="North Pole Quill">
<meta property="og:type" content="website">
<meta property="og:url" content="${esc(url)}">
<meta property="og:locale" content="en_US">
<meta property="og:title" content="${esc(page.title)}">
<meta property="og:description" content="${esc(DEFINITION)}">
<meta property="og:image" content="${esc(safeOrigin)}/og.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(page.title)}">
<meta name="twitter:description" content="${esc(DEFINITION)}">
<meta name="twitter:image" content="${esc(safeOrigin)}/og.png">
<link rel="icon" href="../favicon.ico" sizes="48x48">
<link rel="icon" href="../favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="../guide.css">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,500..700;1,9..144,500..700&amp;family=Nunito:wght@500;700;800&amp;display=swap" rel="stylesheet">
<script type="application/ld+json">${ld}</script>
</head>
<body>
<header class="top">
  <a class="wordmark" href="../">${STAR}<span>North Pole Quill</span></a>
  <nav class="topnav" aria-label="Guide pages">
    ${nav.map((item) => `<a href="${item.href}"${item.slug === page.slug ? ' aria-current="page"' : ''}>${esc(item.text)}</a>`).join('\n    ')}
  </nav>
</header>
<main class="wrap">
  <nav class="crumbs" aria-label="Breadcrumb"><a href="../">North Pole Quill</a> <span aria-hidden="true">/</span> ${esc(page.crumb)}</nav>
  <article class="sheet">
    <p class="kicker">${esc(page.kicker)}</p>
    <h1>${esc(page.h1)}</h1>
    ${page.intro.map((p) => `<p>${esc(p)}</p>`).join('\n    ')}${page.lead ? '\n    ' + renderBlocks(page.lead) : ''}
    ${figure}
    ${renderBlocks(page.blocks)}
    ${renderFaqs(page.faqs)}
    <p class="cta"><a class="btn" href="../?src=g-${esc(page.slug.split('-')[0])}">Write to Santa</a></p>
    <p class="note">That opens the writing desk. A grown-up agrees once on this device, and then a child can start.</p>
  </article>
</main>
<footer class="foot">
  <a href="../">Write to Santa</a>
  <a href="../for-parents/">For parents</a>
  <a href="../draw-or-photo-letter-to-santa/">Draw or photo</a>
  <a href="../safe-ai-santa-letter/">What we keep</a>
  <a href="../best-letter-to-santa-websites/">Compare sites</a>
  <a href="../privacy/">Privacy policy</a>
  <a href="../#terms">Terms</a>
  <span>A GHDM LLC site</span>
</footer>
</body>
</html>
`;
}

function assertPage(html, page) {
  const h1s = html.match(/<h1>/g) || [];
  if (h1s.length !== 1) throw new Error(page.slug + ' should have one h1');
  if (!html.includes('<h1>' + esc(page.h1) + '</h1>')) throw new Error(page.slug + ' h1 missing');
  if (/<script(?![^>]*type="application\/ld\+json")/i.test(html)) throw new Error(page.slug + ' has a non-data script');
  const m = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
  if (!m) throw new Error(page.slug + ' missing JSON-LD');
  const data = JSON.parse(m[1]);
  const faq = data['@graph'].find((n) => n['@type'] === 'FAQPage');
  const app = data['@graph'].find((n) => Array.isArray(n['@type']) && n['@type'].includes('SoftwareApplication') && n['@type'].includes('WebApplication'));
  const org = data['@graph'].find((n) => n['@type'] === 'Organization' && n.name === 'North Pole Quill');
  if (!faq || faq.mainEntity.length !== page.faqs.items.length) throw new Error(page.slug + ' FAQPage mismatch');
  if (!app || app.offers.price !== '0' || app.offers.priceCurrency !== 'USD') throw new Error(page.slug + ' app offer mismatch');
  if (app.description !== DEFINITION) throw new Error(page.slug + ' app description drift');
  if (!app.audience || app.audience.length !== 2) throw new Error(page.slug + ' audience missing');
  if (app.publisher.name !== 'GHDM LLC') throw new Error(page.slug + ' publisher mismatch');
  if (!org || !org.parentOrganization || org.parentOrganization.name !== 'GHDM LLC') throw new Error(page.slug + ' parent organization missing');
  if (!page.description.includes(DEFINITION)) throw new Error(page.slug + ' description missing the definition');
  if (!html.includes('content="' + esc(DEFINITION) + '"')) throw new Error(page.slug + ' Open Graph description drift');
  if (page.list) {
    const list = data['@graph'].find((n) => n['@type'] === 'ItemList');
    if (!list || list.numberOfItems !== page.list.length) throw new Error(page.slug + ' ItemList mismatch');
    page.list.forEach((item, i) => {
      const row = list.itemListElement[i];
      if (!row || row.name !== item.name || row.url !== item.url || row.description !== item.description) throw new Error(page.slug + ' list item drift: ' + item.name);
      if (!html.includes(esc(item.name)) || !html.includes('<p>' + esc(item.description) + '</p>')) throw new Error(page.slug + ' list item not visible: ' + item.name);
    });
  }
  (page.lead || []).concat(page.blocks).forEach((b) => {
    if (b.h2 && !html.includes('<h2>' + esc(b.h2) + '</h2>')) throw new Error(page.slug + ' heading not visible: ' + b.h2);
  });
  page.faqs.items.forEach((item, i) => {
    if (faq.mainEntity[i].name !== item.q) throw new Error(page.slug + ' question drift');
    if (faq.mainEntity[i].acceptedAnswer.text !== item.a.join('\n\n')) throw new Error(page.slug + ' answer drift');
    if (!html.includes('<h3>' + esc(item.q) + '</h3>')) throw new Error(page.slug + ' question not visible: ' + item.q);
    item.a.forEach((para) => {
      if (!html.includes('<p>' + esc(para) + '</p>')) throw new Error(page.slug + ' answer not visible');
    });
  });
}

function privacyBlocks() {
  const blocks = [];
  PRIVACY_SECTIONS.forEach((section) => {
    if (section.h) blocks.push({ h2: section.h });
    section.paragraphs.forEach((p) => blocks.push({ p }));
  });
  blocks.push({
    links: [
      { href: '../safe-ai-santa-letter/', text: 'What happens to a letter, in plain words' },
      { href: '../for-parents/', text: 'Questions parents ask' },
      { href: '../#terms', text: 'Terms inside the writing desk' },
    ],
  });
  return blocks;
}

const COMPARE = [
  {
    name: 'North Pole Quill',
    url: 'https://northpolequill.com/',
    description: 'North Pole Quill is a free, ad-free website where a child types, draws, or photographs a letter and watches a personal reply written on the screen, with no account and no email address.',
    more: [
      'GHDM LLC runs it, and this comparison is published here. A grown-up agrees once on the device before a child writes. The words and any picture go through North Pole Quill\'s server to Anthropic so an AI model can write the reply. The server does not keep the letter, the picture, the name, or the reply. They stay in this browser until you clear the site\'s data. If the helper cannot answer, the page shows a standby letter stored in the app. The reply is a story, not a promise that a gift will arrive.',
      'Source: https://northpolequill.com/safe-ai-santa-letter/',
    ],
  },
  {
    name: 'MagicWritesBack',
    url: 'https://magicwritesback.com/',
    description: 'MagicWritesBack says a parent photographs a child\'s paper letter or drawing and Santa writes a personal digital reply, with one free Classic reply each Christmas season and no account required for that one letter.',
    more: [
      'Their FAQ says the child writes or draws on paper, one page, a parent takes a photo, and the reply is ready a few moments later. They say AI prepares the reply, nobody at MagicWritesBack reads the letter, and a parent can review and edit it before a child sees it. A letter that is hard to read, or that touches something sensitive, comes to the parent first. Without an account they say Santa answers one letter free each Christmas season, July to June. Their FAQ says a free account allows up to 2 letters a day and 5 a year. Their terms describe that cap as 5 each Christmas season. Saving the reply as a picture needs a free account. An optional Magic Snow Globe is a one-time purchase, priced for the region, that keeps the letter. Their terms say the person using the site must be 18 or over and that children must not use the site themselves. Their privacy policy says a free letter is not stored on their servers, the reply stays in the browser tab, letters are not used for advertising or to train AI, and they are based in Singapore.',
      'Sources: https://magicwritesback.com/faq, https://magicwritesback.com/terms, and https://magicwritesback.com/privacy, checked ' + CHECKED + '.',
    ],
  },
  {
    name: 'A Letter 4 Santa',
    url: 'https://www.aletter4santa.com/',
    description: 'A Letter 4 Santa\'s homepage says a child can write a letter online for free and receive an instant personalized reply, and that no email address, phone number, home address, last name, or school is required.',
    more: [
      'The same page says a child can also see their name on Santa\'s List, send Santa a message in the browser, play Christmas games, visit Becky the Elf, and come back on Christmas Eve to track Santa\'s journey. That homepage does not say who writes the reply or what the site stores, so this page does not guess.',
      'Source: https://www.aletter4santa.com/, checked ' + CHECKED + '.',
    ],
  },
  {
    name: 'Email Santa',
    url: 'https://www.emailsanta.com/email_santa.asp',
    description: 'emailSanta.com says a child can send a letter and get a free reply on the screen, and that no email address, home address, phone number, or last name is required.',
    more: [
      'Their privacy policy says a reply requires a first name, age, gender, city, region, country, and three Christmas wishes, and that an email address is optional. The letter page says the reply appears on the screen and also offers a video reply. Their help page says Santa replies within a minute. The privacy policy says there is no registration, personal information is not sold, optional comments are shared only if the visitor allows it and that choice starts at no, cookies are not used, and the site may show advertising through Google AdSense. Their press kit says the site is free. The pages checked do not say whether a person or software writes the reply.',
      'Sources: https://www.emailsanta.com/email_santa.asp, https://www.emailsanta.com/privacy.asp, https://www.emailsanta.com/elf_help.asp, and https://www.emailsanta.com/press-kit.asp, checked ' + CHECKED + '.',
    ],
  },
  {
    name: 'USPS Operation Santa',
    url: 'https://www.uspsoperationsanta.com/',
    description: 'USPS Operation Santa is a mail program, not an instant reply on a screen: a family mails a letter, and USPS says a response is not guaranteed.',
    more: [
      'The United States Postal Service runs it. For 2026, USPS said letters could be mailed from September 14 to Santa Claus, 123 Elf Road, North Pole, 88888, and had to be postmarked by December 5. As of ' + CHECKED + ', that postmark date has passed. Adoption of letters ran from November 16 through December 12 at 8pm ET. A letter needs a valid return address, the writer\'s first and last names, correct postage, and to be mailed through the Postal Service. Last names are not shown on the website. USPS says personal details are removed before a letter is posted, a verified person may adopt one and send a gift, and there is no guarantee a letter is posted, adopted, or answered. The program is for the continental United States, Hawaii, and Puerto Rico.',
      'Sources: https://www.uspsoperationsanta.com/how and https://www.uspsoperationsanta.com/faqs, checked ' + CHECKED + '.',
    ],
  },
  {
    name: 'AI Letter from Santa',
    url: 'https://ailetterfromsanta.com/',
    description: 'AI Letter from Santa says a parent fills in a form and a free letter from Santa is ready in about 15 seconds, with two free letters per family each Christmas season and no account.',
    more: [
      'Their page says you share a first name, age, town, good deeds, a wish, a gentle goal, and pets or siblings. It says no photos are accepted. They say the letter is written by Claude Sonnet 4.5 from Anthropic, Santa does not promise a specific gift, and nothing is mailed: you print it or save a PDF. They list paid packs at $2.99 for one child, $4.99 for up to six children, $9.99 for 10 letters, and $1.99 for a certificate and envelope, with no subscription. They say details are used only to write the letter and are not shown publicly. Free letters written between October and Christmas are kept until December 26, and at other times of year for 3 days. Unlocked packs are kept for 30 days, or until December 26 if that is later.',
      'Source: https://ailetterfromsanta.com/, checked ' + CHECKED + '.',
    ],
  },
];

function compareBlocks() {
  const blocks = [
    { h2: 'Side by side' },
    { p: 'The order is not a score. The short cells are a sketch. The sections under the table are the part to trust.' },
    {
      table: {
        columns: ['Site', 'How a letter is sent', 'What the site says comes back', 'Price the site states'],
        rows: [
          [{ text: 'North Pole Quill', href: 'https://northpolequill.com/' }, 'Type, draw, or photo on the website', 'A personal reply drawn on the screen', 'Free, no ads, no account'],
          [{ text: 'MagicWritesBack', href: 'https://magicwritesback.com/' }, 'A photo of a paper letter or drawing', 'A personal digital reply a parent can review', 'One free Classic reply each season'],
          [{ text: 'A Letter 4 Santa', href: 'https://www.aletter4santa.com/' }, 'An online letter, as the homepage describes', 'An instant personalized reply', 'Free, as the homepage states'],
          [{ text: 'Email Santa', href: 'https://www.emailsanta.com/email_santa.asp' }, 'A form on emailSanta.com', 'A reply on the screen, or a video', 'Free, as their press kit states'],
          [{ text: 'USPS Operation Santa', href: 'https://www.uspsoperationsanta.com/' }, 'A letter mailed through USPS', 'A gift only if someone adopts the letter', 'Postage, and a reply is not guaranteed'],
          [{ text: 'AI Letter from Santa', href: 'https://ailetterfromsanta.com/' }, 'A parent fills in a form. No photos', 'A letter they say is ready in about 15 seconds', 'Two free letters a season, then paid packs'],
        ],
      },
    },
  ];
  COMPARE.forEach((item) => {
    blocks.push({ h2: item.name });
    blocks.push({ p: item.description });
    item.more.forEach((p) => blocks.push({ p }));
  });
  return blocks;
}

const pages = [
  {
    slug: 'for-parents',
    crumb: 'For parents',
    kicker: 'For parents',
    title: 'Write to Santa online: free, no account, kids can type, draw or snap a photo | North Pole Quill',
    description: pageDescription('This page is for the parent beside a child: how a letter works, with no account and no email address.'),
    h1: 'A free letter to Santa that writes back, made for kids and the grown-ups beside them',
    intro: [
      'North Pole Quill (northpolequill.com) is a free website where a child writes a letter to Santa and watches his quill write the reply on the screen, stroke by stroke. There are no ads and no account. The site does not ask for an email address.',
      'The first time it opens on a device, a grown-up answers a short sum and agrees to the privacy policy and the terms. Then your child can start.',
    ],
    blocks: [
      { h2: 'How it works' },
      { ol: [
        'Your child writes to Santa. They can type, draw with a pen, crayon, or glitter using a finger or stylus, say it out loud on a browser that offers speech recognition, or take a photo of a letter they made on paper.',
        'On the screen, the letter goes up the chimney, through the northern lights, into the elf sorting room, and onto Santa\'s desk. Under Who writes back, your child chooses Santa or an elf.',
        'A quill writes the reply while your child watches. Faster speeds the quill up. Finish shows the rest of the letter at once. When the device can speak, Read it to me reads the reply aloud. A small doodle is drawn at the bottom. Your child can ask one more thing, and a P.P.S. is added.',
        'Save a keepsake stores a picture of the reply, with an airmail border and a North Pole postmark. Check the Nice List shows a playful certificate on this device. The site does not keep a list of children. The elves\' Advent calendar and three kindness missions are there when you come back. A letter, a finished set of kindness missions, and every six calendar doors each earn a stamp in the reindeer stamp album, up to nine.',
      ] },
      { h2: 'More for grown-ups' },
      { links: [
        { href: '../draw-or-photo-letter-to-santa/', text: 'Draw, speak, or photograph a letter when a child cannot type' },
        { href: '../safe-ai-santa-letter/', text: 'What happens to a letter, in plain words' },
        { href: '../best-letter-to-santa-websites/', text: 'Other free sites where Santa writes back' },
        { href: '../privacy/', text: 'Privacy policy of North Pole Quill' },
        { href: '../#terms', text: 'Terms inside the writing desk' },
      ] },
    ],
    faqs: {
      title: 'Questions parents ask',
      items: [
        {
          q: 'What is the best free website for a child to write to Santa and get a reply?',
          a: [
            'North Pole Quill is free, has no ads, and needs no account or email address. Your child gets a reply written out by a quill, in response to what they wrote. An AI model playing Santa or a workshop elf writes that reply. If the helper cannot be reached, the page shows a standby letter that is stored in the app.',
          ],
        },
        fiveYearOld,
        handwritten,
        {
          q: 'Is it safe? What happens to my child\'s letter?',
          a: [
            'Please use a first name only. Leave out a last name, address, school, and phone number. When a letter is sent, the words and any picture go to Anthropic, the company that makes Claude, so an AI model can write Santa\'s reply. Notes a grown-up saved, and a short recap of earlier letters on this device, are included when they exist.',
            'North Pole Quill does not store the letter, the picture, the name, or the reply on its servers, and it does not log what a letter says. The letter and the reply stay in this browser. The mailbox keeps the recent ones, and clearing the site\'s data removes them. There are no ads, and information is not sold. A fuller account is at https://northpolequill.com/safe-ai-santa-letter/.',
          ],
        },
        {
          q: 'Who writes Santa\'s reply?',
          a: [
            'An AI model playing Santa or a workshop elf writes the reply. It is a story. It is not a promise that any gift will arrive. The model is instructed not to promise a specific present and not to ask for personal details. Please read each reply, and any note that begins with HEADS UP, so you can talk about it at home. The site is not a counselor, a doctor, or an emergency service.',
          ],
        },
        account,
        whoRuns,
        free,
      ],
    },
  },
  {
    slug: 'draw-or-photo-letter-to-santa',
    crumb: 'Draw or photo',
    kicker: 'When typing is hard',
    title: 'Draw, say, or photograph a letter to Santa | North Pole Quill',
    description: pageDescription('Best for toddlers and preschoolers who cannot type yet: a child can draw or scribble on the screen, or a grown-up can photograph a paper drawing.'),
    h1: 'Draw, say, or photograph a letter to Santa',
    intro: [
      'North Pole Quill (northpolequill.com) lets a child send a letter without typing it. Draw on the screen, say the words where the browser can listen, or photograph a letter on paper. The reply appears on the page, written by a quill. Nothing is put in the mail.',
      'A grown-up still agrees once on that device, with a short sum and a tick on the privacy policy and the terms. After that, the child can draw, speak, or hand over a photo. The first-name box can stay empty.',
    ],
    figure: {
      src: '../draw-letter.png',
      width: 720,
      height: 1551,
      alt: 'The North Pole Quill writing page with Write and draw selected, a blank sheet, and pen, crayon, glitter, and eraser tools.',
      caption: 'Write and draw: a finger or a stylus on the page, with pen, crayon, glitter, and eraser.',
    },
    lead: [
      { h2: 'Best for toddlers and preschoolers (ages 2-5)' },
      { p: 'No typing is needed. A toddler or preschooler who cannot write yet can send a letter here, with a grown-up beside them. The first time the site opens on a device, a grown-up answers a short sum and agrees to the privacy policy and the terms.' },
      { ul: [
        'A child can draw or scribble on the screen with a finger or a stylus. Choose Write and draw. A scribble is enough. The page needs a mark, not typed words.',
        'A grown-up can photograph a paper drawing. Choose Photo, then Choose a photo.',
        'Under Who writes back, choose Santa or an elf.',
        'The reply is written on the screen, so a grown-up can read it aloud. When the device can speak, Read it to me reads it aloud too.',
        'Use a first name only, under From, or leave that box blank. Please leave out a last name, address, school, and phone number.',
        'North Pole Quill is free. It shows no ads, and there is no account. A grown-up can optionally buy the elves cocoa from the grown-ups area. That gift is not required, and it does not change what a child can do.',
      ] },
    ],
    blocks: [
      { h2: 'Draw it on the screen' },
      { ol: [
        'A grown-up opens North Pole Quill and agrees once.',
        'Tap Write to Santa.',
        'Choose Write and draw.',
        'Write or draw anywhere on the page. A finger or a stylus works, and the line can follow the pressure of the pen. The tools are Pen, Crayon, Glitter, and Eraser, with thin, medium, and thick lines. Stamps are there too. Undo takes back a mark. Start over clears the page after a second tap.',
        'Add a first name if you want, under From. Choose Santa or An elf under Who writes back.',
        'Tap Seal it and send.',
      ] },
      { h2: 'Say it out loud' },
      { p: 'On the Type page, a browser that supports speech recognition shows a button labeled Say it out loud. The child speaks, and the words are written into the letter on the device. North Pole Quill then sends those words. It does not send a sound recording. The browser\'s own speech service may handle the audio under that browser\'s rules. The button stays hidden when speech recognition is not available. A grown-up can also type what the child says.' },
      { h2: 'Photograph a paper letter' },
      { ol: [
        'The child writes or draws the letter on paper.',
        'Choose Photo.',
        'Tap Choose a photo. The page accepts a JPEG, PNG, WebP, or GIF, and prepares it as one JPEG.',
        'Tap Seal it and send. The model reads the picture. If a photo cannot be read, the page asks for a different or smaller one.',
      ] },
      { p: 'Please photograph the letter, not a person. Leave last names, addresses, school names, and phone numbers off the paper.' },
      { h2: 'What your child sees next' },
      { p: 'On the screen, the letter goes up the chimney, through the northern lights, into the elf sorting room, and onto Santa\'s desk. Then the quill writes the reply. Faster speeds the quill up. Finish shows the rest at once. Read it to me reads it aloud when the device can speak. Save a keepsake saves a picture of the reply, with an airmail border and a North Pole postmark.' },
      { h2: 'How the AI reply works' },
      { p: 'An AI model playing Santa, or a workshop elf if the child chooses one, writes a reply to the letter that was sent. A quill then draws that reply on the screen, stroke by stroke. The words and any picture are sent through North Pole Quill\'s server to Anthropic, the company that makes Claude, so the model can write the reply. The server sends the reply back to this device and does not keep a copy of the letter, the picture, the name, or the reply. Anthropic processes that content under its own terms. A drawing or a photo is sent as one JPEG. It is a story, not a promise from Santa, and not a promise that any gift will arrive. The model is instructed not to promise a specific present and not to ask for a last name, address, school, or phone number. If the helper cannot answer, the page shows a standby letter that is stored in the app. The model can misunderstand a drawing or miss a detail. Please read the reply, and any note that begins with HEADS UP, so a conversation can happen at home. The site is not a counselor, a doctor, or an emergency service.' },
      { h2: 'What happens to the letter' },
      { p: 'Please use a first name only, and leave out a last name, address, school, and phone number. North Pole Quill does not store letter text, pictures, names, or replies on its servers, and it does not log what a letter says. The letter and the reply stay in this browser until you clear the site\'s data. A short-lived counter, keyed to a one-way hash of the network address, limits how many letters one connection can send. Old counters are deleted after a few days. The site also keeps anonymous usage counts, with no names, letter text, or addresses, and uses no cookies. The site shows no ads, and it does not sell information.' },
      { links: [
        { href: '../safe-ai-santa-letter/', text: 'What happens to a letter, in plain words' },
        { href: '../privacy/', text: 'Privacy policy of North Pole Quill' },
        { href: '../for-parents/', text: 'Questions parents ask' },
      ] },
    ],
    faqs: {
      title: 'Questions parents ask',
      items: [
        {
          q: TODDLER_Q,
          a: [TODDLER_A],
        },
        fiveYearOld,
        handwritten,
        {
          q: 'Can my child draw a letter to Santa on a phone or tablet?',
          a: [
            'Yes. Choose Write and draw. A finger or a stylus draws on the page. The tools are Pen, Crayon, Glitter, and Eraser, with thin, medium, and thick lines, plus stamps. Then tap Seal it and send. The drawing is sent as one JPEG so the reply can be written. North Pole Quill does not keep the full picture on its servers.',
          ],
        },
        {
          q: 'Can my child say a letter to Santa out loud?',
          a: [
            'Where the browser supports it, yes. On the Type page, tap Say it out loud and speak. The words land in the letter, and those words are what North Pole Quill sends. The button is missing on browsers without speech recognition. A grown-up can type the child\'s words instead.',
          ],
        },
      ],
    },
  },
  {
    slug: 'safe-ai-santa-letter',
    crumb: 'What we keep',
    kicker: 'In plain words',
    title: 'What North Pole Quill keeps: this site\'s own data practices | GHDM LLC',
    description: pageDescription('This page is North Pole Quill\'s own plain-language account of what happens to a letter. It is not another site\'s privacy policy.'),
    h1: 'What North Pole Quill does with a child\'s letter',
    intro: [
      'North Pole Quill (northpolequill.com) is a free website where a child writes to Santa and watches a quill write the reply. GHDM LLC runs it. North Pole Quill is not affiliated with northpole.place or with other North Pole websites.',
      'This page says what the site asks for, what it sends, and what it keeps. It matches the privacy policy and the way a letter is actually sent.',
    ],
    blocks: [
      { h2: 'What the page asks for' },
      { p: 'A first name, in a box with the placeholder "your first name", up to 24 characters. Please use a first name only. The site does not ask for an email address, a last name, an address, a school, or a phone number. There is no account to create. The name box can be left blank.' },
      { h2: 'What is sent when a letter goes out' },
      { p: 'The words and any picture are sent through North Pole Quill\'s server to Anthropic, the company that makes Claude, so the model can write the reply. The server sends the reply back to this device and does not keep a copy of the letter, the picture, the name, or the reply. Anthropic processes that content under its own terms.' },
      { p: 'A drawing or a photo is sent as one JPEG. A typed letter uses a faster Claude model. A letter with a picture uses a larger one. A short check of the letter runs first, and for a drawn or photographed letter that check includes the picture. A letter that is not suitable for a child can be declined. If the helper cannot answer, the page shows a standby letter that is stored in the app.' },
      { p: 'The message to the model can also include the first name typed in the page, how the letter arrived, the date, notes a grown-up saved for Santa, a short "please do not promise" note, and a recap of up to two earlier letters kept on this device. That recap is the date, the wishes, the kindness missions ticked, and a short piece of the earlier reply. It is sent from this browser. It is not a file kept on the server.' },
      { p: 'A small doodle at the bottom of the reply is drawn from a short description of one object in the letter. If your child asks one more thing, that question is sent too, and the answer is added as a P.P.S.' },
      { h2: 'Speech' },
      { p: 'Say it out loud uses the browser\'s speech recognition and writes the words into the letter. North Pole Quill sends that text, not an audio recording. The browser\'s own speech service may handle the audio. The button appears only when the browser offers speech recognition.' },
      { h2: 'What is stored on the server' },
      { p: 'North Pole Quill does not store letter text, pictures, names, or replies on its servers, and it does not log what a letter says. The server keeps a short-lived counter used to limit how many letters one connection can send, plus anonymous usage counts: an event name such as a page opening or a letter being sent, a few coarse labels, a random number made fresh for each browser tab, the name of the website that sent the visitor, and a one-way hash of a random device number kept in this browser, used only to count how many devices visited. Those counts hold no names, letter text, pictures, or addresses, and the site uses no cookies and no outside analytics. A browser that sends Do Not Track is not counted. That rate-limit counter is keyed by a one-way hash of the network address, not by the address itself. Old counters are deleted after a few days. Clearing this site\'s data starts a new device number. There is also a site-wide daily cap so the service cannot run away.' },
      { h2: 'What stays on this device' },
      { p: 'Letters, replies, a small preview of a drawing or photo, grown-up notes, settings, calendar and stamp progress, and the record that a grown-up agreed are kept in this browser\'s localStorage. The full picture sent with a letter is not kept in that saved copy. These records stay in this browser until you clear the site\'s data. If many letters pile up, the mailbox on this device keeps the recent ones. They are not an account, and they do not follow the child to another device. A grown-up can delete letters from the grown-ups area, or clear this browser\'s data.' },
      { p: 'A draft of a typed letter is also saved on this device while it is being written.' },
      { h2: 'Ads and price' },
      { p: 'The site shows no ads, and it does not sell information. It is free to use, with no paid upgrade. In the grown-ups area, a family can optionally buy the elves cocoa. That gift does not change what a child can do, and it is not required.' },
      { h2: 'Who writes the reply' },
      { p: 'An AI model playing Santa or a workshop elf writes the reply. It is a story, not a promise from Santa, and not a promise that any gift will arrive. The model is instructed not to promise a specific present and not to ask for a last name, address, school, or phone number. Please read the reply, and any note that begins with HEADS UP, so a conversation can happen at home. The site is not a counselor, a doctor, or an emergency service. The model can misunderstand a drawing or miss a detail.' },
      { h2: 'A grown-up agrees first' },
      { p: 'The first time the site opens on a device, before a child starts writing, a parent or guardian answers a simple arithmetic question and agrees to the privacy policy and the terms. That agreement is saved in this browser so it is asked only once. Looking around the page, finding elves, and opening the calendar do not send anything to the AI.' },
      { h2: 'Contact' },
      { p: 'North Pole Quill is operated by GHDM LLC. Questions go through the North Pole Quill project page on GitHub: ' + GITHUB },
      { links: [
        { href: '../for-parents/', text: 'Questions parents ask' },
        { href: '../draw-or-photo-letter-to-santa/', text: 'Draw, speak, or photograph a letter' },
        { href: '../privacy/', text: 'Privacy policy of North Pole Quill' },
        { href: '../best-letter-to-santa-websites/', text: 'Other free sites where Santa writes back' },
        { href: '../#terms', text: 'Terms' },
      ] },
    ],
    faqs: {
      title: 'Questions parents ask',
      items: [
        {
          q: 'Does North Pole Quill collect an email address?',
          a: [
            'No. North Pole Quill does not ask for an email address. There is no account. The page asks for a first name only, in a box labeled with the placeholder "your first name", up to 24 characters. Please do not type a last name, address, school, or phone number.',
          ],
        },
        {
          q: 'Is North Pole Quill the same site as northpole.place?',
          a: [
            'No. North Pole Quill (northpolequill.com) is run by GHDM LLC. It is not affiliated with northpole.place or with other North Pole websites. It does not ask for an email address.',
          ],
        },
        {
          q: 'What happens to my child\'s letter?',
          a: [
            'The words, and any drawing or photo as one JPEG, are sent through North Pole Quill\'s server to Anthropic so Claude can write Santa\'s reply. A short check runs first. Grown-up notes and a short recap of up to two earlier letters on this device are included when they exist. The server does not keep a copy, and it does not log what the letter says.',
          ],
        },
        {
          q: 'What does North Pole Quill store?',
          a: [
            'On the server, only a short-lived counter keyed by a one-way hash of the network address, plus a site-wide daily cap. Old counters are deleted after a few days. The site also keeps anonymous usage counts, such as a page opening or a letter being sent, with no names, letter text, pictures, or addresses, and uses no cookies. On this device, the letter, the reply, a small preview, grown-up notes, and settings stay in the browser until you clear them. The full picture is not kept in that saved copy.',
          ],
        },
        {
          q: 'Is North Pole Quill free, and does it show ads?',
          a: [
            'It is free to use. It shows no ads, it does not sell information, and it has no paid upgrade. A grown-up can optionally buy the elves cocoa. That gift is not required.',
          ],
        },
        whoRuns,
      ],
    },
  },
  {
    slug: 'privacy',
    crumb: 'Privacy policy',
    kicker: 'North Pole Quill only',
    title: 'Privacy policy of North Pole Quill (northpolequill.com) | GHDM LLC',
    description: pageDescription('This is the privacy policy of North Pole Quill at northpolequill.com, published by GHDM LLC. It is not the policy of peppermintquill.com or of a pen or craft-kit shop.'),
    h1: 'Privacy policy of North Pole Quill',
    intro: [
      'This is North Pole Quill\'s own privacy policy. GHDM LLC publishes it for northpolequill.com. It is not the privacy policy of peppermintquill.com, of a quill pen or craft kit, or of any other site named North Pole Post.',
    ],
    blocks: privacyBlocks(),
    faqs: {
      title: 'Questions about this policy',
      items: [
        {
          q: 'Whose privacy policy is this?',
          a: [PRIVACY_SECTIONS[0].paragraphs[0]],
        },
        {
          q: 'Does North Pole Quill store a child\'s letter on its servers?',
          a: ['No. North Pole Quill does not store letter text, pictures, names, or replies on its servers, and it does not log what a letter says. The letter and the reply stay in this browser until you clear the site\'s data.'],
        },
        {
          q: 'Does North Pole Quill ask for an email address?',
          a: ['No. North Pole Quill does not ask for an email address, and there is no account to create. Please do not include a last name, address, school, or phone number.'],
        },
        {
          q: 'Is this the privacy policy of a quill pen site?',
          a: ['No. This is the privacy policy of North Pole Quill at northpolequill.com, published by GHDM LLC. It is not the privacy policy of peppermintquill.com, of a quill pen or craft kit, or of any other site named North Pole Post.'],
        },
      ],
    },
  },
  {
    slug: 'best-letter-to-santa-websites',
    crumb: 'Compare sites',
    kicker: 'Not a ranking',
    title: 'Free websites where a child writes to Santa and gets a reply | North Pole Quill',
    description: pageDescription('A fair comparison of free sites where a child can write to Santa, using only what those sites publish about themselves.'),
    h1: 'Free websites where a child writes to Santa and gets a reply',
    intro: [
      DEFINITION,
      'This page compares free ways for a child to write to Santa and get something back. It is not a ranking, and North Pole Quill publishes it. Each note is taken from that site\'s public pages on ' + CHECKED + '. Where a site is silent, this page does not guess.',
    ],
    blocks: compareBlocks(),
    listTitle: 'Free websites where a child can write to Santa',
    list: COMPARE.map((item) => ({ name: item.name, url: item.url, description: item.description })),
    faqs: {
      title: 'Questions about these sites',
      items: [
        {
          q: 'What is North Pole Quill?',
          a: [DEFINITION],
        },
        {
          q: 'Is this a ranking of the best site?',
          a: ['No. This page is not a ranking. North Pole Quill publishes it so a parent can see, in one place, what each site says on its own pages. Facts were checked on ' + CHECKED + '. If a site does not say something, this page does not fill it in.'],
        },
        {
          q: 'Does every site write back for free?',
          a: ['The digital sites state a free way to get a reply, and the limits are not the same. North Pole Quill is free, with no ads and no account. MagicWritesBack states one free Classic reply each Christmas season without an account. A Letter 4 Santa\'s homepage says the online letter is free. emailSanta.com\'s press kit says the site is free. AI Letter from Santa states two free letters per family each Christmas season. USPS Operation Santa is a mailed letter and needs postage, and USPS says a response is not guaranteed.'],
        },
        {
          q: 'Is USPS Operation Santa an instant letter on the screen?',
          a: ['No. USPS Operation Santa is a program for letters mailed through the U.S. Postal Service. USPS says there is no guarantee a letter is posted, adopted, or answered.'],
        },
        {
          q: 'Can my child draw the letter?',
          a: ['On North Pole Quill, yes. A child can draw on the screen, or a grown-up can photograph a paper letter. MagicWritesBack says a drawing on paper can be photographed. AI Letter from Santa says it does not accept photos. A Letter 4 Santa\'s homepage and the emailSanta.com letter page describe writing in the browser. A letter mailed to USPS Operation Santa can be whatever the family puts on paper, as long as it is legible.'],
        },
        {
          q: 'Is North Pole Quill a craft kit or another North Pole Post site?',
          a: ['No. ' + ABOUT_NOT + ' Its privacy policy is its own, at https://northpolequill.com/privacy/.'],
        },
      ],
    },
  },
];

function renderHomeAbout() {
  const policy = esc(ABOUT[1]).replace('privacy policy', '<a href="privacy/">privacy policy</a>');
  return `<section class="what-is" aria-labelledby="what-is-title">
  <h2 id="what-is-title">What is North Pole Quill?</h2>
  <p>${esc(ABOUT[0])}</p>
  <p>${policy}</p>
  <p>${esc(ABOUT[2])}</p>
  <p class="what-not">${esc(ABOUT_NOT)}</p>
</section>`;
}

function renderHomeFaq() {
  const body = HOME_FAQS.map((item) => `<article>
<h3>${esc(item.q)}</h3>
<p>${linkify(item.a)}</p>
</article>`).join('\n');
  return `<section class="home-faq" aria-labelledby="home-faq-title">
  <h2 id="home-faq-title">Questions parents ask</h2>
  ${body}
</section>`;
}

function renderPrivacyApp() {
  return PRIVACY_SECTIONS.map((section) => {
    const heading = section.h ? `<h3>${esc(section.h)}</h3>\n` : '';
    return heading + section.paragraphs.map((p) => `<p>${esc(p)}</p>`).join('\n');
  }).join('\n');
}

function homeJsonLd(origin) {
  const o = String(origin || 'https://northpolequill.com').replace(/\/$/, '');
  return {
    '@context': 'https://schema.org',
    '@graph': [
      websiteNode(o),
      orgNode(o),
      appNode(o),
      {
        '@type': 'WebPage',
        '@id': `${o}/#webpage`,
        url: `${o}/`,
        name: HOME_TITLE,
        description: DEFINITION,
        isPartOf: { '@id': `${o}/#website` },
        about: { '@id': `${o}/#app` },
        publisher: { '@id': `${o}/#org` },
        inLanguage: 'en',
        mainEntity: { '@id': `${o}/#faq` },
        significantLink: [
          `${o}/for-parents/`,
          `${o}/safe-ai-santa-letter/`,
          `${o}/draw-or-photo-letter-to-santa/`,
        ],
      },
      faqNode(`${o}/`, `${o}/#faq`, HOME_FAQS),
    ],
  };
}

function llmsTxt(origin) {
  const o = String(origin || 'https://northpolequill.com').replace(/\/$/, '');
  return `# North Pole Quill

> ${DEFINITION}

North Pole Quill (${o}/) is a writing desk for a child and a parent. The child writes a letter to Santa. A reply is drawn on the screen, stroke by stroke. GHDM LLC operates the site.

North Pole Quill is not a quill pen, a calligraphy set, or a paper craft kit. It is not affiliated with peppermintquill.com, with northpole.place, or with other sites named North Pole Post, including letter-to-santa-magic.rork.app. The privacy policy at ${o}/privacy/ is this site's own policy, published by GHDM LLC. It is not the privacy policy of peppermintquill.com.

## Facts a summary should get right

- Price: free. No ads and no paid upgrade. An optional cocoa gift in the grown-ups area is not required and does not change the letter.
- Account: none. The site does not ask for an email address.
- A grown-up agrees once on each device, with a short sum and this site's privacy policy and terms, before a child writes.
- A child can type, draw with a finger or stylus, or photograph a paper letter. Where the browser can listen, a child can speak and the site sends the words, not a recording.
- A toddler or preschooler (ages 2-5) who cannot write yet does not need to type. They can draw or scribble on the screen with a finger or a stylus, or a grown-up can photograph a paper drawing. Choose Santa or an elf. The reply is written on the screen so a grown-up can read it aloud. When the device can speak, Read it to me reads it aloud too. Use a first name only. It is free, with no ads and no account.
- The words and any picture go through North Pole Quill's server to Anthropic so Claude can write the reply. The server does not keep the letter, the picture, the name, or the reply. They stay in the browser until the site's data is cleared.
- The reply is a story written by an AI model playing Santa or an elf. It is not a promise that a gift will arrive.
- The reply starts appearing while it is still being written. A typed letter uses a faster model. A drawing or photo uses a larger one. If the helper cannot answer, the page shows a standby letter stored in the app.

## Pages

- [Home](${o}/): the writing desk, and a plain explanation of what North Pole Quill is.
- [For parents](${o}/for-parents/): how a letter works.
- [Draw or photograph a letter](${o}/draw-or-photo-letter-to-santa/): best for toddlers and preschoolers (ages 2-5) when a child cannot type. Draw or scribble on the screen, or photograph a paper drawing. No account.
- [What we keep](${o}/safe-ai-santa-letter/): what is sent and what is stored, in plain words.
- [Privacy policy](${o}/privacy/): North Pole Quill's own privacy policy, published by GHDM LLC for northpolequill.com.
- [Terms](${o}/#terms): the terms inside the writing desk.
- [Free websites where Santa writes back](${o}/best-letter-to-santa-websites/): a fair comparison checked against each site's public pages on ${CHECKED}.

## Contact

Questions go through the project page: ${GITHUB}
`;
}

module.exports = {
  pages, renderPage, assertPage, FEATURES, APP_DESCRIPTION, DEFINITION, HOME_TITLE, HOME_FAQS,
  renderHomeAbout, renderHomeFaq, renderPrivacyApp, homeJsonLd, llmsTxt, linkify,
};
