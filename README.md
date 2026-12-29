# Website of Ralitza Toneva

Two websites come from here:

- **Preview** (this repository, https://tonevastatic.github.io/tonevastatic-cms/):
  every save in the editor rebuilds it in about a minute. Drafts are shown, with
  a banner at the top of every page.
- **Live site** (https://tonevastatic.github.io/tonevastatic/, repository
  Tonevastatic/tonevastatic): changes only when **Publish to live site** is
  clicked in the editor. Drafts and hidden sections are left out.

The editor is at **/admin/** (Sveltia CMS). Every save is a commit here.

| Folder | What it holds |
|---|---|
| `content/pages/` | one file per page, Bulgarian and English together |
| `content/sections/` | the sections (a section can sit inside another one) |
| `content/settings/` | home page, contact page, footer, descriptions |
| `images/` | the uploaded pictures, full size |
| `admin/` | the editor: `config.yml` (fields), `index.html` (extra buttons and lists, see below), `publish.html` (the Publish page) |
| `site/` | how the pages are made: `build.mjs`, `templates.mjs`, `style.css`, `assets/`; `former-addresses.json` keeps every page's address from the move to this editor, so old links forward to where the page is now |
| `tools/` | the one-time conversion from the old site, and a page-by-page comparison |
| `.github/workflows/` | `publish.yml` builds the preview on every save; `publish-live.yml` builds the live site and pushes it to the live repository (needs the secret `LIVE_SITE_TOKEN`) |

## Additions to the editor (`admin/index.html`)

- Preview button next to Save; Preview site and Publish buttons at the bottom right.
- Text toolbar: the first menu only sets the text size; lists and quote have their own buttons.
- No copy/translate buttons between the languages; blocks are always open.
- Pages list grouped by section, in the section tree, empty sections included;
  Sections list shown as a tree. The sections are read from GitHub.

## Snapshots

Branches to go back to: `snapshot-2026-12-29-editor` (this repository) and
`snapshot-2026-12-28-wordpress` (the live repository, the last WordPress version).

## On a computer

`npm install`, then `npm run build` (preview) or `SITE_MODE=live npm run build`
(live site); the website is then in `_site/`.

## Editor version

The editor shows its version under "Site Description" in the menu on the left; hover over it to see
the latest changes, click it for every version (`admin/versions.html`). Every change to the editor
raises it by one (3.1, 3.2 … 3.9, 4.0): add the new version at the top of `admin/versions.js`, one
sentence per change.
