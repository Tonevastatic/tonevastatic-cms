/**
 * The HTML of every kind of page. The markup is the same as the WordPress
 * theme made, so style.css and assets/site.js work unchanged.
 */

export const words = {
  bg: {
    name: 'Ралица Тонева', contact: 'Контакт', email: 'Вашият имейл', subject: 'Тема', message: 'Съобщение',
    send: 'Изпрати', sending: 'Изпращане…', sent: 'Благодаря! Съобщението е изпратено.',
    notSent: 'Съобщението не можа да бъде изпратено. Моля, изпратете имейл на %s', noItems: 'Все още няма публикации.',
  },
  en: {
    name: 'Ralitza Toneva', contact: 'Contact', email: 'Your email', subject: 'Subject', message: 'Message',
    send: 'Send', sending: 'Sending…', sent: 'Thank you! Your message has been sent.',
    notSent: 'The message could not be sent. Please send an email to %s', noItems: 'Nothing here yet.',
  },
};

/** Text for HTML: & < > " escaped. */
export const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** HTML from the editor's rich text, without its outer <p> (for one-line fields). */
const unwrapP = (html) => String(html || '').trim().replace(/^<p>([\s\S]*)<\/p>$/, '$1');

/** srcset for a picture, with addresses relative to the page. */
const srcset = (img, rel) => img.sizes.map((s) => `${rel(s.url)} ${s.w}w`).join(', ');

/* ------------------------------------------------------------ the frame */

/** Preview site only: the banner across the top of every page. */
const LIVE_SITE = 'https://tonevastatic.github.io/tonevastatic/';
function previewBanner(c, rel) {
  const live = LIVE_SITE + c.here.replace(/index\.html$/, '');
  const where = c.draft
    ? '<strong>Draft</strong> · not on the real site'
    : `<strong>Preview</strong><span class="long"> · this is not the real site</span> · <a href="${esc(live)}"><span class="long">See this page on the </span>real site</a>`;
  return `\n<div class="preview-banner${c.draft ? ' is-draft' : ''}" role="note"><span>${where}</span><a class="publish" href="${rel('admin/publish.html')}">Publish…</a></div>${c.build ? previewWatcher(c.build) : ''}`;
}

/**
 * Preview site only. Asks GitHub about the latest preview build:
 * - one is still running (you just saved) → the banner says so, and the page reloads when it's done;
 * - a newer one has finished than the one this page came from (the browser kept an old copy) →
 *   the page reloads at once with a fresh address.
 */
function previewWatcher({ repo, sha }) {
  return `
<script>
(() => {
  const built = ${JSON.stringify(sha)};
  const api = 'https://api.github.com/repos/${repo}/actions/workflows/publish.yml/runs?branch=main&per_page=1';
  const banner = document.querySelector('.preview-banner > span');
  const reload = (v) => {
    const tries = +(sessionStorage.getItem('preview-reload:' + v) || 0);
    if (tries >= 3) return; // the new version may take a moment to reach GitHub's servers
    sessionStorage.setItem('preview-reload:' + v, tries + 1);
    const u = new URL(location.href);
    u.searchParams.set('v', v + '-' + tries);
    location.replace(u);
  };
  const check = async () => {
    let run;
    try {
      run = (await (await fetch(api, { cache: 'no-store' })).json()).workflow_runs[0];
    } catch { return; }
    if (!run) return;
    if (run.status !== 'completed') {
      banner.innerHTML = '<strong>Updating</strong> · your latest changes appear in about a minute; this page reloads by itself';
      setTimeout(check, 10000);
    } else if (run.conclusion === 'success' && run.head_sha !== built) {
      reload(run.head_sha.slice(0, 7));
    }
  };
  check();
})();
</script>`;
}

export function page(c) {
  const rel = (to) => c.link(c.here, to);
  const desc = c.description ? `\t<meta name="description" content="${esc(c.description)}">\n\t<meta property="og:description" content="${esc(c.description)}">\n` : '';
  const f = c.footer || {};
  const artists = (f.artists || []).map((a) => `<li><a href="${esc(a.url)}" target="_blank" rel="noopener noreferrer">${esc(c.lang === 'bg' ? a.name_bg : a.name_en || a.name_bg)}</a></li>`).join('\n\t\t\t\t\t\t');
  return `<!DOCTYPE html>
<html lang="${c.lang}">
<head>
	<meta charset="UTF-8">
	<meta name="viewport" content="width=device-width, initial-scale=1.0">
	<title>${esc(c.title)}</title>
	<link rel="icon" type="image/png" href="${rel('assets/favicon-96x96.png')}" sizes="96x96">
	<link rel="icon" type="image/svg+xml" href="${rel('assets/favicon.svg')}">
	<link rel="shortcut icon" href="${rel('assets/favicon.ico')}">
	<link rel="apple-touch-icon" sizes="180x180" href="${rel('assets/apple-touch-icon.png')}">
	<meta name="theme-color" content="#ffffff">${c.preview ? '\n\t<meta name="robots" content="noindex, nofollow">' : ''}
	<link rel="preload" href="${rel('fonts/gilroy-regular-webfont.woff2')}" as="font" type="font/woff2" crossorigin>
	<link rel="preload" href="${rel('fonts/gilroy-bold-webfont.woff2')}" as="font" type="font/woff2" crossorigin>
${desc}	<meta property="og:type" content="website">
	<meta property="og:title" content="${esc(c.title)}">
	<meta property="og:image" content="${rel(c.image || 'assets/social-fallback.jpg')}">
	<meta name="twitter:card" content="summary_large_image">
	<link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.7.2/css/all.min.css">
	<link rel="stylesheet" href="${rel('style.css')}?v=${c.version}">
</head>
<body${((cls) => cls ? ` class="${cls}"` : '')([c.isHome && 'home-page', c.preview && 'is-preview'].filter(Boolean).join(' '))}>${c.preview ? previewBanner(c, rel) : ''}
<header class="section section-header">
	<h1 class="site-title">
		<a href="${rel(c.urls.home(c.lang))}">${esc(c.t.name)}</a>
	</h1>
	<div class="nav-container">
		<button class="hamburger" aria-label="Toggle menu">☰</button>
		<div class="header-controls">
			<nav class="main-navigation">
				${c.menu.map((m) => `<a href="${rel(m.href)}">${esc(m.title)}</a>`).join('\n\t\t\t\t')}
			</nav>
		</div>
		<div class="lang-switcher">
			${['en', 'bg'].map((l) => `<a href="${rel(c.translations[l] || c.urls.home(l))}"><button class="button compact${l === c.lang ? ' active' : ''}">${l.toUpperCase()}</button></a>`).join('\n\t\t\t')}
		</div>
	</div>
</header>
<main>
${c.body}
</main>
<footer class="section section-footer">
	<div class="columns">
		<div class="artists-container">
			<button class="artists-toggle" id="artists-toggle" aria-haspopup="true">${esc(c.lang === 'bg' ? f.artists_label_bg : f.artists_label_en)}</button>
			<div class="artists-popup" id="artists-popup" role="menu">
				<ul id="artists-menu">
					${artists}
				</ul>
			</div>
		</div>
		<section class="content">
			<ul class="socials">
${f.show_upload !== false && c.repo ? `				<li class="upload-message" hidden data-repo="${esc(c.repo)}"></li>\n` : ''}${f.facebook ? `				<li><a href="${esc(f.facebook)}" target="_blank" rel="noopener noreferrer" aria-label="Facebook"><i class="fa-brands fa-facebook"></i></a></li>\n` : ''}${f.instagram ? `				<li><a href="${esc(f.instagram)}" target="_blank" rel="noopener noreferrer" aria-label="Instagram"><i class="fa-brands fa-instagram"></i></a></li>\n` : ''}				<li><a href="${rel(c.contactHref)}" aria-label="${esc(c.t.contact)}"><i class="fa-solid fa-envelope"></i></a></li>
				<li class="copyright"><p>© ${new Date().getFullYear()} ${esc(c.t.name)}.</p></li>
			</ul>
		</section>
	</div>
</footer>
<script src="${rel('assets/site.js')}?v=${c.version}"></script>
</body>
</html>
`;
}

/* ------------------------------------------------------------ page kinds */

export function homeFeature(c) {
  const rel = (to) => c.link(c.here, to);
  const img = c.img
    ? `<img src="${rel(c.img.full.url)}" srcset="${srcset(c.img, rel)}" sizes="100vw" width="${c.img.full.w}" height="${c.img.full.h}" alt="${esc(c.title)}" fetchpriority="high" decoding="async">`
    : '';
  return `	<section class="homepage-feature">
		<a href="${rel(c.href)}" class="fullscreen-link">
			${img}
			<span class="feature-title">${esc(c.title)}</span>
		</a>
	</section>`;
}

export function contact(c) {
  return `	<section class="section contact">
		<h1>${esc(c.title)}</h1>
		<div class="contact-note">${c.text}</div>
		<form class="contact-form" id="contact-form" novalidate
			data-to="${esc(c.email)}"
			data-sending="${esc(c.t.sending)}"
			data-sent="${esc(c.t.sent)}"
			data-not-sent="${esc(c.t.notSent.replace('%s', c.email))}">
			<label>${esc(c.t.email)}<input type="email" name="email" id="cf-email" required autocomplete="email"></label>
			<label>${esc(c.t.subject)}<input type="text" name="subject" id="cf-subject" required></label>
			<label>${esc(c.t.message)}<textarea name="message" id="cf-message" rows="9" required></textarea></label>
			<input type="text" name="_honey" id="cf-honey" tabindex="-1" autocomplete="off" aria-hidden="true" style="position:absolute;left:-9999px;opacity:0">
			<button type="submit" class="contact-send">${esc(c.t.send)}</button>
			<p class="contact-status" id="cf-status" role="status" aria-live="polite"></p>
		</form>
	</section>`;
}

export function sectionPage(c) {
  // a sub-section links back to the section above it
  const parent = c.crumbs?.[c.crumbs.length - 1];
  const back = parent ? `\n\t\t<a href="${c.link(c.here, parent.href)}">&larr; ${esc(parent.title)}</a>` : '';
  return `	<section class="section">${back}
		<div class="entry">
			<h1>${esc(c.title)}</h1>
			${c.intro ? `<div class="prose">${c.intro}</div>` : ''}${c.empty ? '<div class="grid c3"></div>' : c.cards}
		</div>
	</section>`;
}

/** Cards for the sub-sections and pages of a section: picture with the title. */
export async function cards(c) {
  const rel = (to) => c.link(c.here, to);
  const html = c.items.map((i) => {
    const img = i.img
      ? (() => { const s = i.img.pick(1024); return `<img src="${rel(s.url)}" srcset="${srcset(i.img, rel)}" sizes="(max-width: 500px) 100vw, 33vw" width="${s.w}" height="${s.h}" alt="${esc(i.title)}" loading="lazy" decoding="async">`; })()
      : '';
    return `<a href="${rel(i.href)}" class="card${i.draft && c.preview ? ' is-draft' : ''}"><div class="card-title"><h3>${esc(i.title)}</h3></div>${img}</a>`;
  }).join('');
  return `<div class="grid c3 cards">${html}</div>`;
}

/** A post or series page: back link, title, blocks, cards of its pages, sponsors. */
export async function postPage(c) {
  const rel = (to) => c.link(c.here, to);
  let back = '';
  if (c.narrow) {
    const links = c.crumbs.map((b) => `<a href="${rel(b.href)}">${esc(b.title)}</a>`);
    back = links.length === 1 ? `${links[0]} /` : `<div class="breadcrumbs">${links.join(' / ')}</div>`;
  } else {
    const parent = c.crumbs[c.crumbs.length - 1];
    back = `<a href="${rel(parent.href)}">&larr; ${esc(parent.title)}</a>`;
  }
  const { main, cardsPlaced } = await renderBlocks(c.blocks, { ...c, rel, introClass: c.series ? 'series-intro prose' : 'prose' });
  const open = c.narrow ? '<article class="detail entry">' : '<div class="entry">';
  const close = c.narrow ? '</article>' : '</div>';
  return `	<section class="section">
		${back}
		${open}
			<h1>${esc(c.title)}</h1>
			${main}${cardsPlaced ? '' : c.cards}
		${close}
	</section>`;
}

/* ------------------------------------------------------------ blocks */

async function renderBlocks(blocks, c) {
  let main = '';
  let prose = ''; // following text blocks of the same size share one text column
  let proseSize = 'large';
  let cardsPlaced = false;
  const flush = () => {
    if (prose) main += `<div class="${c.introClass}${sizeClass(proseSize)}">${prose}</div>`;
    prose = '';
  };
  for (const raw of blocks || []) {
    const b = upgrade(raw);
    if (isEmpty(b)) continue;
    if (isHeadingOnly(b)) {
      flush();
      main += sizeOf(b) === 'large' ? b.text.trim() : `<div class="${sizeClass(sizeOf(b)).trim()}">${b.text.trim()}</div>`;
      continue;
    }
    if (b.type === 'text' && (b.style || 'normal') === 'normal' && b.width !== 'half') {
      if (sizeOf(b) !== proseSize) { flush(); proseSize = sizeOf(b); }
      prose += lists((b.text || '').trim());
      continue;
    }
    flush();
    if (b.type === 'cards') {
      main += c.cards || '';
      cardsPlaced = true;
    } else main += await block(b, c);
  }
  flush();
  return { main, cardsPlaced };
}

/**
 * Size of a text, video or picture block: large = the full width of the page,
 * medium = the width of the galleries (1400px), small = half of that, centred.
 * Several videos in one block were shown at the galleries' width before sizes existed.
 */
const SIZES = ['large', 'medium', 'small'];
const sizeOf = (b) => (SIZES.includes(b.size) ? b.size : b.type === 'video' && (b.urls || []).length > 1 ? 'medium' : 'large');
const sizeClass = (size) => (size === 'large' ? '' : ` size-${size}`);

/** A text or heading block with no words in it yet, e.g. an English block still to be translated. */
const isEmpty = (b) =>
  (b.type === 'text' || b.type === 'heading') &&
  !/<(img|iframe|video|hr)\b/i.test(b.text || '') &&
  !String(b.text || '').replace(/<[^>]*>|&nbsp;|\s/g, '');

/** A Text block holding nothing but one heading, shown on its own between the other blocks. */
const isHeadingOnly = (b) =>
  b.type === 'text' && (b.style || 'normal') === 'normal' && b.width !== 'half' &&
  /^<h([2-5])[^>]*>(?:(?!<\/?h[1-6]|<p\b|<ul|<ol)[\s\S])*<\/h\1>$/.test(String(b.text || '').trim());

/** Blocks saved by earlier versions of the editor, in today's terms. */
function upgrade(b) {
  // the Heading block became part of the Text block: normal → heading 4, subtitle → heading 5
  if (b.type === 'heading') return { type: 'text', style: 'normal', width: 'full', text: `<${b.style === 'subtitle' ? 'h5' : 'h4'}>${unwrapP(b.text)}</${b.style === 'subtitle' ? 'h5' : 'h4'}>` };
  if (b.type === 'list') return { type: 'text', style: 'normal', width: 'half', text: b.text };
  if (b.type === 'sponsor') return { type: 'image', image: b.logo, size: 'logo', place: 'left', caption: (b.lines || []).map((l) => (typeof l === 'string' ? l : l.line || '')).join('\n') };
  return b;
}

/** Lists in text are shown in the site's list style (no bullets, as on the old site). */
const lists = (html) => String(html || '').replace(/<ul(\s[^>]*)?>/g, '<ul class="authors">').replace(/<li>\s*<p>([\s\S]*?)<\/p>\s*<\/li>/g, '<li>$1</li>');

async function block(raw, c) {
  const b = upgrade(raw);
  switch (b.type) {
    case 'text': {
      const html = b.style === 'description' ? `<p class="description">${unwrapP(b.text)}</p>`
        : b.style === 'small' ? `<p class="sponsor-name">${unwrapP(b.text)}</p>`
          : `<div class="${b.width === 'half' ? 'prose' : c.introClass}">${lists(b.text)}</div>`;
      return b.width === 'half' ? `<div class="grid c2">${html}</div>` : html;
    }
    case 'columns': {
      const cols = [b.left || [], b.right || []];
      const isVideo = (col) => col.length === 1 && col[0].type === 'video' && (col[0].urls || []).length === 1;
      const hasVideo = cols.some(isVideo);
      const html = [];
      for (const col of cols) {
        if (isVideo(col)) { html.push(video(urlOf(col[0].urls[0]))); continue; }
        let inner = '';
        for (const raw of col) {
          const x = upgrade(raw);
          inner += x.type === 'text' && (x.style || 'normal') === 'normal' ? lists(x.text) : await block({ ...x, width: 'full' }, c);
        }
        html.push(`<div class="${hasVideo ? 'authors-wrapper' : 'prose'}">${inner}</div>`);
      }
      if (!cols[1].length && !hasVideo) html.pop(); // an empty right column adds nothing (text in the left half only)
      return `<div class="grid c2">${html.join('')}</div>`;
    }
    case 'video': {
      const urls = (b.urls || []).map(urlOf).filter(Boolean);
      if (!urls.length) return '';
      return urls.length === 1
        ? `<div class="top-margin${sizeClass(sizeOf(b))}">${video(urls[0])}</div>`
        : `<div class="grid c3 top-margin${sizeOf(b) === 'medium' ? '' : ` size-${sizeOf(b)}`}">${urls.map(video).join('')}</div>`;
    }
    case 'gallery':
      return gallery(b, c);
    case 'image': {
      const img = await c.picture(b.image);
      if (!img) return '';
      if (b.size === 'logo') { // a very small picture with lines of text, like a sponsor's logo
        const s = img.pick(300);
        const lines = String(b.caption || '').split('\n').map((l) => l.trim()).filter(Boolean);
        return `<div class="sponsor"><img src="${c.rel(s.url)}" width="${s.w}" height="${s.h}" alt="${esc(b.alt || '')}" loading="lazy" decoding="async">${lines.map((l) => `<p class="sponsor-name">${l}</p>`).join('')}</div>`;
      }
      const size = sizeOf(b);
      const s = img.pick(size === 'small' ? 768 : size === 'medium' ? 1536 : 2048);
      return `<figure class="single-image size-${size} place-${esc(b.place || 'center')}"><img src="${c.rel(s.url)}" srcset="${srcset(img, c.rel)}" sizes="(max-width: 500px) 100vw, 50vw" width="${s.w}" height="${s.h}" alt="${esc(b.alt || '')}" loading="lazy" decoding="async">${b.caption ? `<figcaption>${esc(b.caption)}</figcaption>` : ''}</figure>`;
    }
    case 'separator':
      return '<hr>';
    case 'html':
      return b.html || '';
    default:
      return '';
  }
}

/** A video link as the editor saves it: plain text (or, from elsewhere, { url }). */
const urlOf = (u) => (u && typeof u === 'object' ? u.url : u);

/** A video player for a YouTube, Vimeo or Facebook address. */
function video(url) {
  let src = '';
  let m;
  if ((m = String(url).match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/|youtube\.com\/shorts\/)([\w-]+)/))) {
    const t = String(url).match(/[?&](?:t|start)=(\d+)/);
    src = `https://www.youtube.com/embed/${m[1]}?start=${t ? t[1] : 0}`;
  } else if ((m = String(url).match(/vimeo\.com\/(?:video\/)?(\d+)/))) {
    src = `https://player.vimeo.com/video/${m[1]}`;
  } else if (String(url).includes('facebook.com')) {
    src = `https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(url)}`;
  }
  return src ? `<div class="video-wrapper"><iframe src="${esc(src)}" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen></iframe></div>` : '';
}

/**
 * A gallery. The pictures keep the editor's order everywhere.
 *   mosaic   columns; each picture goes under the shortest column and keeps its shape
 *   rows     rows like lines of text, all pictures in a row the same height, none cropped
 *   squares  an even grid, every picture cut to a square
 * "size" is the picture size: small = more, smaller pictures; large = fewer, bigger ones
 * (mosaic and squares: 4, 3 or 2 columns; rows: lower or taller rows).
 * Each picture can have a caption (shown in the full-screen view) and a description
 * for blind visitors, in each language. On phones mosaic is one column, squares two.
 */
const GALLERY_COLUMNS = { small: 4, medium: 3, large: 2 };
const ROW_HEIGHT = { small: 200, medium: 300, large: 460 };

/** The pictures of a gallery block: [{ image, caption_bg, caption_en, alt_bg, alt_en }]. */
const galleryPictures = (b) =>
  Array.isArray(b.pictures) ? b.pictures.filter((p) => p && p.image)
    : (b.images || []).map((src) => ({ image: typeof src === 'string' ? src : src.src })).filter((p) => p.image);

async function gallery(b, c) {
  const pics = [];
  for (const p of galleryPictures(b)) {
    const img = await c.picture(p.image);
    if (img) pics.push({ img, caption: p[`caption_${c.lang}`] || '', alt: p[`alt_${c.lang}`] || '' });
  }
  if (!pics.length) return '';
  const layout = { grid: 'squares', row: 'rows', large: 'mosaic' }[b.layout] || (['mosaic', 'rows', 'squares'].includes(b.layout) ? b.layout : 'mosaic');
  const legacyCols = { 1: 'large', 2: 'large', 3: 'medium', 4: 'small' }[Number(b.columns)];
  const size = ['small', 'medium', 'large'].includes(b.size) ? b.size : legacyCols || 'medium';
  const cols = GALLERY_COLUMNS[size];
  const attrs = (p, i) => `alt="${esc(p.alt || `${c.title} ${i + 1}`)}" loading="lazy" decoding="async"`;
  const data = (p, i) => `data-album-image="true" data-index="${i}" data-full="${c.rel(p.img.full.url)}"${p.caption ? ` data-caption="${esc(p.caption)}"` : ''}`;

  if (layout === 'rows') {
    // Split into rows for the full gallery width (1400px): add pictures to a row until it would be
    // lower than the chosen height, keeping whichever is closer. Each row then fills the width.
    // The last row keeps the chosen height instead of stretching.
    const h = ROW_HEIGHT[size];
    const W = 1400, GAP = 12;
    const ar = (p) => 1 / p.img.ratio;
    const heightOf = (row) => (W - GAP * (row.length - 1)) / row.reduce((t, p) => t + ar(p), 0);
    const rows = [];
    let row = [];
    for (const p of pics.map((p, i) => ({ ...p, i }))) {
      const next = [...row, p];
      if (row.length && heightOf(next) < h && Math.abs(heightOf(row) - h) <= Math.abs(heightOf(next) - h)) {
        rows.push(row);
        row = [p];
      } else row = next;
    }
    if (row.length) rows.push(row);
    const html = rows.map((r, n) => {
      const last = n === rows.length - 1 && heightOf(r) > h * 1.25;
      const items = r.map((p) => {
        const a = ar(p);
        const shown = last ? h : heightOf(r);
        const s = p.img.pick(Math.min(2048, Math.round(a * shown * 2)));
        const style = last ? `--ar:${a.toFixed(4)};flex:0 0 ${((a * h) / W * 100).toFixed(3)}%` : `--ar:${a.toFixed(4)}`;
        return `<div class="item" style="${style}"><img src="${c.rel(s.url)}" srcset="${srcset(p.img, c.rel)}" sizes="(max-width: 500px) 100vw, ${Math.round(a * shown)}px" ${attrs(p, p.i)} width="${s.w}" height="${s.h}" ${data(p, p.i)}></div>`;
      }).join('');
      return `<div class="gallery-row${last ? ' last' : ''}">${items}</div>`;
    }).join('');
    return `<div class="gallery-component-wrapper"><div class="gallery layout-rows size-${size}">${html}</div>${LIGHTBOX}</div>`;
  }

  if (layout === 'squares') {
    const items = pics.map((p, i) => {
      const s = p.img.pick(Math.round(2 * 1400 / cols / Math.min(1, 1 / p.img.ratio)));
      return `<div class="item"><img src="${c.rel(s.url)}" srcset="${srcset(p.img, c.rel)}" sizes="(max-width: 500px) 50vw, ${Math.ceil(100 / cols)}vw" ${attrs(p, i)} width="${s.w}" height="${s.h}" ${data(p, i)}></div>`;
    }).join('');
    return `<div class="gallery-component-wrapper"><div class="gallery layout-squares size-${size}" style="--cols:${cols}">${items}</div>${LIGHTBOX}</div>`;
  }

  // mosaic (as the site has always shown galleries)
  const used = Math.min(cols, pics.length);
  const item = (p, i) => {
    const s = p.img.pick(1400 / cols);
    return `<div class="item" style="order:${i}"><img src="${c.rel(s.url)}" srcset="${srcset(p.img, c.rel)}" sizes="(max-width: 500px) 100vw, ${Math.ceil(100 / cols)}vw" ${attrs(p, i)} width="${s.w}" height="${s.h}" ${data(p, i)}></div>`;
  };
  const columns = Array.from({ length: used }, () => ({ h: 0, html: '' }));
  pics.forEach((p, i) => {
    const col = columns.reduce((a, b2) => (b2.h < a.h - 0.001 ? b2 : a));
    col.html += item(p, i);
    col.h += p.img.ratio + 0.05;
  });
  const inner = columns.map((col) => `<div class="gallery-col">${col.html}</div>`).join('');
  const cls = ['gallery', 'layout-mosaic', `cols-${cols}`, 'place-left', used < cols ? `few few-${used}` : ''].filter(Boolean).join(' ');
  return `<div class="gallery-component-wrapper"><div class="${cls}" style="--cols:${cols};--used:${used}">${inner}</div>${LIGHTBOX}</div>`;
}

const LIGHTBOX = `
<dialog class="modal">
	<button class="modal-close" aria-label="Close">
		<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 384 512"><path d="M342.6 150.6c12.5-12.5 12.5-32.8 0-45.3s-32.8-12.5-45.3 0L192 210.7 86.6 105.4c-12.5-12.5-32.8-12.5-45.3 0s-12.5 32.8 0 45.3L146.7 256 41.4 361.4c-12.5 12.5-12.5 32.8 0 45.3s32.8 12.5 45.3 0L192 301.3 297.4 406.6c12.5 12.5 32.8 12.5 45.3 0s12.5-32.8 0-45.3L237.3 256 342.6 150.6z"></path></svg>
	</button>
	<div class="modal-image-container"><img class="modal-image" src="data:," alt=""></div>
	<nav>
		<button class="modal-next" aria-label="Next">
			<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 448 512"><path d="M438.6 278.6c12.5-12.5 12.5-32.8 0-45.3l-160-160c-12.5-12.5-32.8-12.5-45.3 0s-12.5 32.8 0 45.3L338.8 224 32 224c-17.7 0-32 14.3-32 32s14.3 32 32 32l306.7 0L233.4 393.4c-12.5 12.5-12.5 32.8 0 45.3s32.8 12.5 45.3 0l160-160z"></path></svg>
		</button>
		<button class="modal-prev" aria-label="Previous">
			<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 448 512"><path d="M9.4 233.4c-12.5 12.5-12.5 32.8 0 45.3l160 160c12.5 12.5 32.8 12.5 45.3 0s12.5-32.8 0-45.3L109.2 288 416 288c17.7 0 32-14.3 32-32s-14.3-32-32-32l-306.7 0L214.6 118.6c12.5-12.5 12.5-32.8 0-45.3s-32.8-12.5-45.3 0l-160 160z"></path></svg>
		</button>
	</nav>
</dialog>`;

export function redirect(to, title, { fresh = false } = {}) {
  // fresh: add a unique ?v= so the browser loads the page anew instead of an old copy it kept
  const go = fresh ? `\n\t<script>location.replace(${JSON.stringify(to)} + '?v=' + Date.now());</script>` : '';
  return `<!DOCTYPE html>
<html lang="bg">
<head>
	<meta charset="UTF-8">
	<title>${esc(title)}</title>${go}
	<meta http-equiv="refresh" content="0; url=${to}">
</head>
<body><a href="${to}">${esc(title)}</a></body>
</html>
`;
}

/** A plain page with one message (preview only). */
export function message(title, text) {
  return `<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex, nofollow"><title>${esc(title)}</title></head>
<body style="font-family:sans-serif;text-align:center;padding:4em 1em;line-height:1.8">
	<h1 style="font-size:1.4em">${esc(title)}</h1>
	<p>${esc(text)}</p>
</body>
</html>
`;
}

/** Shown by GitHub Pages for any address that does not exist, at any depth: links use the site's own root. */
export function notFound(base = '/') {
  return `<!DOCTYPE html>
<html lang="bg">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>404</title></head>
<body style="font-family:sans-serif;text-align:center;padding:4em 1em;line-height:1.8">
	<p>Страницата не е намерена · Page not found</p>
	<p><a href="${base}bg/">Към началната страница</a> · <a href="${base}en/">Go to the home page</a></p>
</body>
</html>
`;
}
