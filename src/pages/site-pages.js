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

const APP_DESCRIPTION = 'North Pole Quill is a free, ad-free website where a child writes to Santa and watches a quill write the reply. A child can type, draw, speak where the browser allows, or photograph a paper letter. There is no account and no email address.';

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

function renderBlocks(blocks) {
  return blocks.map((b) => {
    if (b.p) return `<p>${esc(b.p)}</p>`;
    if (b.note) return `<p class="note">${esc(b.note)}</p>`;
    if (b.h2) return `<h2>${esc(b.h2)}</h2>`;
    if (b.ol) return `<ol>${b.ol.map((item) => `<li>${esc(item)}</li>`).join('')}</ol>`;
    if (b.ul) return `<ul>${b.ul.map((item) => `<li>${esc(item)}</li>`).join('')}</ul>`;
    if (b.links) {
      return `<ul>${b.links.map((l) => `<li><a href="${esc(l.href)}">${esc(l.text)}</a></li>`).join('')}</ul>`;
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

function jsonLd(page, origin) {
  const pageUrl = `${origin}/${page.slug}/`;
  const graph = [
    {
      '@type': 'WebSite',
      '@id': `${origin}/#website`,
      name: 'North Pole Quill',
      url: `${origin}/`,
      publisher: { '@id': `${origin}/#org` },
    },
    {
      '@type': 'Organization',
      '@id': `${origin}/#org`,
      name: 'North Pole Quill',
      legalName: 'GHDM LLC',
      url: `${origin}/`,
      logo: `${origin}/icon-512.png`,
    },
    {
      '@type': ['SoftwareApplication', 'WebApplication'],
      '@id': `${origin}/#app`,
      name: 'North Pole Quill',
      url: `${origin}/`,
      applicationCategory: 'EntertainmentApplication',
      operatingSystem: 'Web',
      isAccessibleForFree: true,
      description: APP_DESCRIPTION,
      featureList: FEATURES,
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
      publisher: { '@type': 'Organization', name: 'GHDM LLC', legalName: 'GHDM LLC' },
    },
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
    },
    {
      '@type': 'FAQPage',
      '@id': `${pageUrl}#faq`,
      url: pageUrl,
      mainEntity: page.faqs.items.map((item) => ({
        '@type': 'Question',
        name: item.q,
        acceptedAnswer: { '@type': 'Answer', text: item.a.join('\n\n') },
      })),
    },
  ];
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
<meta property="og:title" content="${esc(page.title)}">
<meta property="og:description" content="${esc(page.description)}">
<meta property="og:image" content="${esc(safeOrigin)}/og.png">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(page.title)}">
<meta name="twitter:description" content="${esc(page.description)}">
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
    ${page.intro.map((p) => `<p>${esc(p)}</p>`).join('\n    ')}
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
  <a href="../#privacy">Privacy policy</a>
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
  if (!faq || faq.mainEntity.length !== page.faqs.items.length) throw new Error(page.slug + ' FAQPage mismatch');
  if (!app || app.offers.price !== '0' || app.offers.priceCurrency !== 'USD') throw new Error(page.slug + ' app offer mismatch');
  if (app.publisher.name !== 'GHDM LLC') throw new Error(page.slug + ' publisher mismatch');
  page.faqs.items.forEach((item, i) => {
    if (faq.mainEntity[i].name !== item.q) throw new Error(page.slug + ' question drift');
    if (faq.mainEntity[i].acceptedAnswer.text !== item.a.join('\n\n')) throw new Error(page.slug + ' answer drift');
    if (!html.includes('<h3>' + esc(item.q) + '</h3>')) throw new Error(page.slug + ' question not visible: ' + item.q);
    item.a.forEach((para) => {
      if (!html.includes('<p>' + esc(para) + '</p>')) throw new Error(page.slug + ' answer not visible');
    });
  });
}

const pages = [
  {
    slug: 'for-parents',
    crumb: 'For parents',
    kicker: 'For parents',
    title: 'Write to Santa online: free, no account, kids can type, draw or snap a photo | North Pole Quill',
    description: 'North Pole Quill is a free, ad-free site where your child writes to Santa and watches his quill write the reply back, stroke by stroke. Type it, draw it, say it, or photograph a paper letter. No account and no email address.',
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
        { href: '../#privacy', text: 'Privacy policy inside the writing desk' },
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
    description: 'A child who cannot type yet can draw a letter, say it out loud, or photograph one written on paper. North Pole Quill reads it and a quill writes Santa\'s reply on the screen. Free, with no account.',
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
      { links: [
        { href: '../for-parents/', text: 'Questions parents ask' },
        { href: '../safe-ai-santa-letter/', text: 'What happens to the drawing or photo' },
      ] },
    ],
    faqs: {
      title: 'Questions parents ask',
      items: [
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
    title: 'Safe AI letter to Santa: what North Pole Quill collects and keeps | North Pole Quill',
    description: 'North Pole Quill is run by GHDM LLC. A child\'s letter goes to Anthropic to write Santa\'s reply and is not stored on our servers. No account, no email address, and no ads. Not affiliated with northpole.place.',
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
        { href: '../#privacy', text: 'Privacy policy' },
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
];

module.exports = { pages, renderPage, assertPage, FEATURES, APP_DESCRIPTION };
