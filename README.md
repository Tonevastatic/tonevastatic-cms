# Website of Ralitza Toneva

Two websites come from here:

- **Preview** (this repository, https://tonevastatic.github.io/tonevastatic-cms/):
  every save in the editor rebuilds it in about a minute. Drafts are shown, with
  a banner at the top of every page.
- **Live site** (https://tonevastatic.github.io/tonevastatic/, repository
  Tonevastatic/tonevastatic): changes only when **Publish to live site** is
  clicked in the editor. Drafts, hidden sections and orphaned sections are left out.
  Publish replaces everything in the live repository with a fresh build, so this
  repository is the only source of truth: never edit the live repository by hand.

The editor is at **/admin/** (Sveltia CMS). Every save is a commit here.

| Folder | What it holds |
|---|---|
| `content/pages/` | one file per page, Bulgarian and English together |
| `content/sections/` | the sections; `menu.json` is "Menu Top-Level", the top of the tree: the sections under it are the site menu, and a section whose parent is None is orphaned (not on the website) |
| `content/settings/` | home page, contact page, footer, descriptions |
| `images/` | the uploaded pictures, full size |
| `admin/` | the editor: `config.yml` (fields), `index.html` (additions, see below), `gallery.js` (the Gallery block's layout cards and pictures), `publish.html` (the Publish page), `media.html` (Media & Storage), `versions.html` + `versions.js` (the editor's versions) |
| `site/` | how the pages are made: `build.mjs`, `templates.mjs`, `style.css`, `assets/`; `former-addresses.json` keeps every page's address from the move to this editor, so old links forward to where the page is now |
| `tools/` | the one-time conversion from the old site, and a page-by-page comparison |
| `.github/workflows/` | `publish.yml` builds the preview on every save; `publish-live.yml` builds the live site and pushes it to the live repository (needs the secret `LIVE_SITE_TOKEN`) |

## Additions to the editor (`admin/index.html`, `admin/gallery.js`)

- Bulgarian | English | Settings tabs instead of two columns; switching keeps the place on the page.
- Save keeps you on the page; View (right of Save) opens it on the preview site.
- Blocks are paired: added, removed and moved in Bulgarian, English follows; pictures, video links,
  gallery and sizes are shared by both languages, texts are separate.
- Text toolbar: the first menu only sets the text size; lists and quote have their own buttons.
- Gallery block: layout cards (Mosaic, Rows, Squares), picture size, numbered thumbnails to drag,
  uploads with progress (photos made smaller than 2560 px), a side panel per picture.
- Pages list: Orphan pages first, then the section tree with empty sections; Draft labels;
  no Sort, Filter or Group. Sections list shown as a tree. The sections are read from GitHub.
- Section choices shown as a tree; a section cannot be put inside itself; no Add/Edit buttons
  inside the choices (sections and pages are created only in their lists).
- Media & Storage (menu, under Footer) and the version under Site Description.
- Publish to live site button at the bottom right.

## Snapshots

Branches to go back to: `snapshot-2026-12-29-editor`, `-editor-2`, `-editor-3` (this repository,
editor 4.4 is the latest) and, in the live repository, `snapshot-2026-12-28-wordpress` (the last
WordPress version) and `snapshot-2026-12-29-website` (the live site before the first Publish from here).

## On a computer

`npm install`, then `npm run build` (preview) or `SITE_MODE=live npm run build`
(live site); the website is then in `_site/`.

## Editor version

The editor shows its version under "Site Description" in the menu on the left; hover over it to see
the latest changes, click it for every version (`admin/versions.html`). Every change to the editor
raises it by one (3.1, 3.2 … 3.9, 4.0): add the new version at the top of `admin/versions.js`, one
sentence per change.
