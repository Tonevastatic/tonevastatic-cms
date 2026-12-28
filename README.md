# Website of Ralitza Toneva

The content is edited at **/admin/** (the editor, Sveltia CMS). Every save
goes into this repository, and GitHub then builds the website and publishes
it (see the Actions tab). Nothing needs to be installed.

| Folder | What it holds |
|---|---|
| `content/pages/` | one file per page, Bulgarian and English together |
| `content/sections/` | the menu sections |
| `content/settings/` | home page, contact page, footer, descriptions |
| `images/` | the uploaded pictures, full size |
| `admin/` | the editor and its settings (`config.yml`) |
| `site/` | how the pages are made: `build.mjs`, `templates.mjs`, `style.css`, `assets/` |
| `tools/` | the one-time conversion from the old site, and a page-by-page comparison |

To build the site on a computer: `npm install`, then `npm run build`; the
website is then in `_site/`.
