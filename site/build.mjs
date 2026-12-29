/**
 * Builds the whole website into _site/ from the content files.
 *
 *   content/pages/*.json      pages (Bulgarian and English in one file)
 *   content/sections/*.json   menu sections
 *   content/settings/*.json   home page, footer, contact, descriptions
 *   images/                   uploaded pictures (full size)
 *
 * Every run builds every page, so menus, section pages and the home page
 * always match the content. Smaller copies of the pictures are kept in
 * .cache/images between runs, so only new pictures are resized.
 *
 * Two kinds of build:
 *   preview (default)  the preview site: drafts included and marked, a "Preview" label on
 *                      every page, hidden from search engines, with the editor in /admin/
 *   live               SITE_MODE=live: only published pages, no editor; this is what the
 *                      "Publish to live site" workflow puts into the live site's repository
 *
 * Run: npm run build      (GitHub does this after every save in the editor)
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import sharp from 'sharp';
import * as t from './templates.mjs';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const OUT = path.join(ROOT, '_site');
const CACHE = path.join(ROOT, '.cache', 'images');
const LANGS = ['bg', 'en'];
const WIDTHS = [300, 768, 1024, 1536, 2048]; // smaller copies for srcset
const FULL = 2560; // the viewer's picture is at most this wide
const LIVE = process.env.SITE_MODE === 'live';
const problems = [];

/* ------------------------------------------------------------ content */

const readJson = (file) => JSON.parse(fs.readFileSync(file, 'utf8'));
const readFolder = (folder) =>
  fs.existsSync(folder)
    ? fs.readdirSync(folder).filter((f) => f.endsWith('.json')).map((f) => ({ slug: f.slice(0, -5), ...readJson(path.join(folder, f)) }))
    : [];
const setting = (name) => {
  const file = path.join(ROOT, 'content', 'settings', name + '.json');
  return fs.existsSync(file) ? readJson(file) : {};
};

/** A page or section in one language: that language's fields over the shared ones. */
function inLang(entry, lang) {
  const base = entry.bg || {};
  const own = entry[lang] || {};
  return { ...base, ...own, slug: entry.slug, lang, hasLang: lang === 'bg' || Boolean(own.title) };
}

const allSections = readFolder(path.join(ROOT, 'content', 'sections')).sort((a, b) => (a.bg?.order ?? 999) - (b.bg?.order ?? 999));
const sectionBySlug = new Map(allSections.map((s) => [s.slug, s]));
// "Menu Top-Level" (content/sections/menu.json) is the top of the tree: the sections under it are
// the site menu. A section whose chain of parents does not reach it is orphaned: not on the website.
const MENU = 'menu';
/** A section's parent section, if it has a real one (not itself, not a loop). */
function parentOf(s, seen = new Set([s.slug])) {
  const up = s.bg?.parent && sectionBySlug.get(s.bg.parent);
  if (!up) {
    if (s.bg?.parent) problems.push(`section ${s.slug}: its parent section "${s.bg.parent}" does not exist; the section is orphaned`);
    return null;
  }
  if (seen.has(up.slug)) {
    problems.push(`section ${s.slug}: its parent sections go round in a circle; the section is orphaned`);
    return null;
  }
  return up;
}
/** The section and the sections above it, outermost first (Menu Top-Level included). */
function fullChain(s) {
  const chain = [s];
  const seen = new Set([s.slug]);
  for (let up = parentOf(s); up && !seen.has(up.slug); up = parentOf(up, seen)) {
    chain.unshift(up);
    seen.add(up.slug);
  }
  return chain;
}
/** The section and the sections above it, outermost first, without Menu Top-Level. */
const sectionChain = (s) => fullChain(s).filter((x) => x.slug !== MENU);
/** Under Menu Top-Level (directly or through other sections). */
const inMenu = (s) => s.slug !== MENU && fullChain(s)[0].slug === MENU;
// shown: under Menu Top-Level, not hidden, and no hidden section above it
const sections = allSections.filter((s) => inMenu(s) && sectionChain(s).every((x) => !x.bg?.hidden));
const sectionSlugs = new Set(sections.map((s) => s.slug));
const subSections = (slug) => sections.filter((s) => (parentOf(s)?.slug || null) === slug);
const allPages = readFolder(path.join(ROOT, 'content', 'pages'));
const bySlug = new Map(allPages.map((p) => [p.slug, p]));

/** Published pages: not drafts (on the live site), and in a section that is shown. */
const pages = allPages.filter((p) => !(p.bg?.draft && LIVE) && sectionSlugs.has(p.bg?.section));
const pagesIn = (slug) => pages.filter((p) => p.bg.section === slug).sort((a, b) => (a.bg.order ?? 999) - (b.bg.order ?? 999));

/** Card picture for a section that has none of its own: the first one among its pages and sub-sections. */
function sectionPicture(s, seen = new Set()) {
  if (seen.has(s.slug)) return '';
  seen.add(s.slug);
  for (const p of pagesIn(s.slug)) if (p.bg.card_image) return p.bg.card_image;
  for (const x of subSections(s.slug)) {
    const img = x.bg.card_image || sectionPicture(x, seen);
    if (img) return img;
  }
  return '';
}

/* ------------------------------------------------------------ addresses */

/** Folder of a page, e.g. ['stage', 'medea']. */
function pagePath(page) {
  return [page.bg.section, page.bg.url || page.slug];
}
const urls = {
  home: (lang) => `${lang}/`,
  section: (lang, slug) => `${lang}/${slug}/`,
  page: (lang, page) => `${lang}/${pagePath(page).join('/')}/`,
  contact: (lang) => `${lang}/contact/`,
};
/** Link from one page's folder to another's, like "../../stage/index.html". */
function link(from, to) {
  if (/^(https?:|mailto:)/.test(to)) return to;
  const rel = path.posix.relative(path.posix.dirname(from + 'x'), to);
  return (to.endsWith('/') ? (rel ? rel + '/' : '') + 'index.html' : rel) || 'index.html';
}

/* ------------------------------------------------------------ pictures */

const imageCache = new Map();
fs.mkdirSync(CACHE, { recursive: true });

/** Smaller copies of a picture; returns its sizes and addresses (from the site root). */
async function picture(src) {
  if (!src) return null;
  if (imageCache.has(src)) return imageCache.get(src);
  const file = path.join(ROOT, src.replace(/^\//, ''));
  if (!fs.existsSync(file)) {
    problems.push(`missing picture ${src}`);
    imageCache.set(src, null);
    return null;
  }
  const data = fs.readFileSync(file);
  const hash = crypto.createHash('sha1').update(data).digest('hex').slice(0, 10);
  const ext = path.extname(file).toLowerCase();
  const outExt = ext === '.png' || ext === '.gif' ? '.webp' : ext === '.jpeg' ? '.jpg' : ext;
  const stem = path.basename(file, path.extname(file));
  const meta = await sharp(data).rotate().metadata();
  let { width, height } = meta;
  if (meta.orientation >= 5) [width, height] = [height, width];
  const make = async (w) => {
    const name = w ? `${stem}-${w}${outExt}` : `${stem}${outExt}`;
    const cached = path.join(CACHE, `${hash}-${name}`);
    if (!fs.existsSync(cached)) {
      let img = sharp(data).rotate();
      if (w) img = img.resize({ width: w });
      else if (width > FULL || height > FULL) img = img.resize({ width: FULL, height: FULL, fit: 'inside' });
      img = outExt === '.webp' ? img.webp({ quality: 85 }) : img.jpeg({ quality: 85, mozjpeg: true });
      await img.toFile(cached);
    }
    fs.mkdirSync(path.join(OUT, 'images'), { recursive: true });
    fs.copyFileSync(cached, path.join(OUT, 'images', name));
    return `images/${name}`;
  };
  const sizes = [];
  for (const w of WIDTHS) if (w < width) sizes.push({ w, h: Math.round((height * w) / width), url: await make(w) });
  const full = { w: Math.min(width, FULL), h: Math.round((height * Math.min(width, FULL)) / width), url: await make(0) };
  if (width > FULL) { full.w = width >= height ? FULL : Math.round((width * FULL) / height); full.h = width >= height ? Math.round((height * FULL) / width) : FULL; }
  const result = {
    width, height, ratio: height / width, full,
    sizes: [...sizes, full],
    /** The copy closest to a given width (at least that wide when there is one). */
    pick(w) { return this.sizes.find((s) => s.w >= w) || this.sizes[this.sizes.length - 1]; },
  };
  imageCache.set(src, result);
  return result;
}

/* ------------------------------------------------------------ writing */

let written = 0;
function write(rel, html) {
  const file = path.join(OUT, rel.endsWith('/') ? rel + 'index.html' : rel);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, html.replace(/\u2014/g, '-')); // no long dashes on this site
  written++;
}

function copyDir(from, to) {
  fs.mkdirSync(to, { recursive: true });
  for (const f of fs.readdirSync(from, { withFileTypes: true })) {
    if (f.isDirectory()) copyDir(path.join(from, f.name), path.join(to, f.name));
    else fs.copyFileSync(path.join(from, f.name), path.join(to, f.name));
  }
}

/* ------------------------------------------------------------ build */

async function build() {
  fs.rmSync(OUT, { recursive: true, force: true });
  fs.mkdirSync(OUT, { recursive: true });
  copyDir(path.join(ROOT, 'site', 'assets'), path.join(OUT, 'assets'));
  copyDir(path.join(ROOT, 'site', 'fonts'), path.join(OUT, 'fonts'));
  fs.copyFileSync(path.join(ROOT, 'site', 'style.css'), path.join(OUT, 'style.css'));
  if (!LIVE && fs.existsSync(path.join(ROOT, 'admin'))) copyDir(path.join(ROOT, 'admin'), path.join(OUT, 'admin'));
  // the preview site stays out of search engines
  fs.writeFileSync(path.join(OUT, 'robots.txt'), LIVE ? 'User-agent: *\nAllow: /\n' : 'User-agent: *\nDisallow: /\n');
  fs.writeFileSync(path.join(OUT, '.nojekyll'), '');
  if (fs.existsSync(path.join(ROOT, 'CNAME'))) fs.copyFileSync(path.join(ROOT, 'CNAME'), path.join(OUT, 'CNAME'));

  const footer = setting('footer');
  const site = setting('site');
  const home = setting('home');
  const contact = setting('contact');
  // the footer shows the last change of the site's own repository
  const repo = (LIVE ? process.env.SITE_REPO : process.env.GITHUB_REPOSITORY) || '';
  const version = (fs.existsSync(path.join(ROOT, 'site', 'style.css')) ? crypto.createHash('sha1').update(fs.readFileSync(path.join(ROOT, 'site', 'style.css'))).digest('hex').slice(0, 8) : '1');

  for (const lang of LANGS) {
    // preview only: which build this is, so a page can tell when the browser shows an old copy of it
    const build = !LIVE && repo && process.env.GITHUB_SHA ? { repo, sha: process.env.GITHUB_SHA } : null;
    const ctx = { lang, t: t.words[lang], footer, repo, version, link, urls, picture, preview: !LIVE, build };

    /** Everything shared by all pages of this language: header and footer. */
    const frame = (here, title, body, { description, image, translations, home: isHome, draft } = {}) =>
      t.page({
        ...ctx, here, title, body, isHome, draft,
        description: description || site['description_' + lang] || '',
        image,
        menu: subSections(MENU).map((s) => ({ href: urls.section(lang, s.slug), title: inLang(s, lang).title })),
        translations,
        contactHref: urls.contact(lang),
      });

    // ---- home page
    const featured = home.featured && bySlug.get(home.featured);
    let feature = '';
    if (home.featured && !(featured && pages.includes(featured))) problems.push(`home page: the chosen page "${home.featured}" is not published`);
    if (featured && pages.includes(featured)) {
      const f = inLang(featured, lang);
      const img = await picture(home.image || f.card_image);
      feature = t.homeFeature({ ...ctx, here: urls.home(lang), href: urls.page(lang, featured), title: f.title, img });
    }
    write(urls.home(lang), frame(urls.home(lang), t.words[lang].name, feature, {
      home: true,
      translations: Object.fromEntries(LANGS.map((l) => [l, urls.home(l)])),
    }));

    // ---- contact page
    const c = contact[lang] || {};
    write(urls.contact(lang), frame(urls.contact(lang), c.title || t.words[lang].contact, t.contact({ ...ctx, title: c.title || t.words[lang].contact, text: c.text || '', email: footer.email || '' }), {
      translations: Object.fromEntries(LANGS.map((l) => [l, urls.contact(l)])),
    }));

    // ---- sections
    for (const s of sections) {
      const here = urls.section(lang, s.slug);
      // its sub-sections first, then its own pages
      const subs = subSections(s.slug).map((x) => ({ href: urls.section(lang, x.slug), title: inLang(x, lang).title, img: x.bg.card_image || sectionPicture(x) }));
      const own = pagesIn(s.slug).filter((p) => inLang(p, lang).hasLang).map((p) => ({ href: urls.page(lang, p), title: inLang(p, lang).title, img: p.bg.card_image, draft: p.bg.draft }));
      const list = [...subs, ...own];
      const cards = await t.cards({ ...ctx, here, items: await Promise.all(list.map(async (x) => ({ ...x, img: await picture(x.img) }))) });
      const intro = inLang(s, lang).intro || '';
      const crumbs = sectionChain(s).slice(0, -1).map((x) => ({ href: urls.section(lang, x.slug), title: inLang(x, lang).title }));
      write(here, frame(here, inLang(s, lang).title, t.sectionPage({ ...ctx, here, title: inLang(s, lang).title, intro, cards, crumbs, empty: !list.length && !intro, words: t.words[lang] }), {
        translations: Object.fromEntries(LANGS.map((l) => [l, urls.section(l, s.slug)])),
      }));
    }

    // ---- pages
    for (const page of pages) {
      const p = inLang(page, lang);
      if (!p.hasLang) continue; // no English yet: only the Bulgarian page is published
      const here = urls.page(lang, page);
      const section = sectionBySlug.get(page.bg.section);
      const crumbs = sectionChain(section).map((x) => ({ href: urls.section(lang, x.slug), title: inLang(x, lang).title }));
      const blocks = p.blocks || [];
      const body = await t.postPage({ ...ctx, here, title: p.title, blocks, crumbs, cards: '', series: false });
      const card = await picture(page.bg.card_image);
      write(here, frame(here, p.title, body, {
        draft: Boolean(page.bg.draft),
        description: p.description,
        image: card ? card.pick(1024).url : '',
        translations: Object.fromEntries(LANGS.map((l) => [l, inLang(page, l).hasLang ? urls.page(l, page) : urls.section(l, section.slug)])),
      }));
    }
  }

  // ---- preview only: a short address for every page, /bg/p/<page>/, which forwards to the
  // page's real address. The editor's Preview buttons next to Save use it (admin/index.html).
  if (!LIVE) {
    for (const lang of LANGS) {
      for (const page of pages) {
        const target = inLang(page, lang).hasLang ? urls.page(lang, page) : urls.section(lang, page.bg.section);
        const here = `${lang}/p/${page.slug}/`;
        write(here, t.redirect(link(here, target), inLang(page, lang).title || page.slug, { fresh: true }));
      }
      // hidden sections: say why, instead of "not found"
      const whySection = (sec) => (!inMenu(sec)
        ? 'it is orphaned (it is not under Menu Top-Level). In Sections, choose a parent for it.'
        : 'it, or a section above it, is hidden. Turn Hidden off in Sections to show it.');
      for (const sec of allSections.filter((x) => !sections.includes(x) && x.slug !== MENU)) {
        write(urls.section(lang, sec.slug), t.message(inLang(sec, lang).title || sec.slug, 'This section is not on the website: ' + whySection(sec)));
      }
      // pages that are not built: say why, instead of "not found"
      for (const page of allPages.filter((p) => !pages.includes(p))) {
        const sec = sectionBySlug.get(page.bg?.section);
        const why = !sec || sec.slug === MENU
          ? 'it has no section, or its section was deleted. Choose a section in its Settings.'
          : 'its section (' + (inLang(sec, 'bg').title || sec.slug) + ') is not on the website: ' + whySection(sec);
        write(`${lang}/p/${page.slug}/`, t.message(inLang(page, lang).title || page.slug, 'This page is not on the website: ' + why));
      }
    }
  }

  // ---- Every page's address when the site moved to this editor (site/former-addresses.json).
  // A page that has moved since (another section, or no longer inside Optimism / Circle)
  // keeps a page at its old address that forwards to the new one, so old links keep working.
  const former = JSON.parse(fs.readFileSync(path.join(ROOT, 'site', 'former-addresses.json'), 'utf8'));
  const taken = new Set(pages.flatMap((p) => LANGS.map((l) => urls.page(l, p))));
  for (const [slug, oldPath] of Object.entries(former)) {
    const page = bySlug.get(slug);
    if (!page || !pages.includes(page)) continue;
    for (const lang of LANGS) {
      if (!inLang(page, lang).hasLang) continue;
      const old = `${lang}/${oldPath}/`;
      if (old === urls.page(lang, page) || taken.has(old)) continue;
      write(old, t.redirect(link(old, urls.page(lang, page)), inLang(page, lang).title || slug));
    }
  }

  // ---- the site's root address goes to the Bulgarian home page
  write('index.html', t.redirect('bg/', t.words.bg.name));
  // GitHub Pages serves the site at /<repository name>/
  const siteRepo = (LIVE ? process.env.SITE_REPO : process.env.GITHUB_REPOSITORY) || '';
  write('404.html', t.notFound(siteRepo ? `/${siteRepo.split('/')[1]}/` : '/'));

  // ---- for the editor's Media & Storage page (admin/media.html), preview only: where each
  // picture is used, the video links, and what the built preview site is made of
  if (!LIVE) {
    const used = {};
    const videos = [];
    const note = (file, kind, d, where) => {
      const slug = file.replace(/\.json$/, '');
      const title = d.bg?.title || d.title || slug;
      const href = kind === 'settings' ? `#/collections/${slug}` : `#/collections/${kind}/entries/${slug}`;
      const doc = { title, href };
      const walk = (v) => {
        if (typeof v === 'string') {
          if (v.startsWith('/images/')) (used[v] ||= []).some((x) => x.href === href) || used[v].push(doc);
        } else if (Array.isArray(v)) v.forEach(walk);
        else if (v && typeof v === 'object') {
          if (v.type === 'video' && Array.isArray(v.urls) && where !== 'en') for (const u of v.urls) if (u && !videos.some((x) => x.url === u)) videos.push({ url: u, ...doc });
          for (const [k, x] of Object.entries(v)) walk(x, k);
        }
      };
      walk(d);
    };
    for (const kind of ['pages', 'sections', 'settings']) {
      const dir = path.join(ROOT, 'content', kind);
      for (const f of fs.readdirSync(dir).filter((n) => n.endsWith('.json'))) note(f, kind, JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')));
    }
    const files = [];
    const list = (dir) => {
      for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, e.name);
        if (e.isDirectory()) list(full);
        else files.push({ path: path.relative(OUT, full).split(path.sep).join('/'), size: fs.statSync(full).size });
      }
    };
    list(OUT);
    fs.writeFileSync(path.join(OUT, 'admin', 'media-index.json'), JSON.stringify({
      built: new Date().toISOString(),
      commit: process.env.GITHUB_SHA || '',
      used,
      videos,
      preview: files.filter((f) => !f.path.startsWith('admin/')),
    }));
  }

  console.log(`Built the ${LIVE ? 'live site' : 'preview'}: ${written} pages, ${imageCache.size} pictures.`);
  if (problems.length) console.log('Check:\n  ' + [...new Set(problems)].join('\n  '));
}

build().catch((e) => {
  console.error(e);
  process.exit(1);
});
