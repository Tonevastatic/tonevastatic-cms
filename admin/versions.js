// Editor versions, newest first. Used by the editor (the version under "Site Description",
// with the newest version's changes on hover) and by versions.html (the full list).
// Each change to the editor gets the next version: add it at the top, one sentence per change.
window.EDITOR_VERSIONS = [
  { number: '4.8', date: '29 December 2026', changes: [
    'The website\'s contact form says "sent" at once and sends the message in the background, also if the visitor closes the page; if sending fails while they are still there, their text comes back with the address to write to.',
  ] },
  { number: '4.7', date: '29 December 2026', changes: [
    'The website\'s contact form no longer stays on "Sending" for ever: if the sending service does not answer within 25 seconds, it says the message was not sent and shows the address to write to.',
  ] },
  { number: '4.6', date: '29 December 2026', changes: [
    'Media & Storage shows the real date of the last publish and the last save (the newest change on the main branch), not the last time anything was sent to the repository.',
  ] },
  { number: '4.5', date: '29 December 2026', changes: [
    'The Home Page\'s Featured page no longer has an Add Page button: pages are created only in the Pages list.',
    'On the website, very long web addresses in a text wrap onto the next line instead of running off a phone screen.',
    'The Publish page says that orphaned sections are left out, like drafts.',
  ] },
  { number: '4.4', date: '29 December 2026', changes: [
    'The line with the message of the last save, at the bottom of every page of the website, is gone, together with its setting in Footer.',
  ] },
  { number: '4.3', date: '29 December 2026', changes: [
    'Media & Storage no longer stops with "Failed to fetch": it reads where pictures are used from the preview build, and retries GitHub without signing in if needed.',
    'Media & Storage shows both repositories side by side (tonevastatic-cms and tonevastatic): size with history, current files, website size and last change.',
    'The Media & Storage item in the menu has a proper icon and lines up with the other items.',
  ] },
  { number: '4.2', date: '29 December 2026', changes: [
    'Media & Storage, under Footer in the menu, lists every picture with its size, its copies on the website and the pages that use it, and shows how close the site is to GitHub\'s storage limits.',
    'Media & Storage also shows what takes the space, in the editor repository and on the website: pictures, videos, page texts, code and fonts.',
  ] },
  { number: '4.1', date: '29 December 2026', changes: [
    'A new section, Menu Top-Level, is the top of the section tree: the sections under it are the site menu, and all existing sections are now under it.',
    'A section whose Parent section is None is orphaned: it and its pages are not shown anywhere on the website, and the lists mark it in red.',
    'A section can no longer be chosen as its own parent, or put inside one of its own sub-sections.',
    'Pages cannot be put directly in Menu Top-Level, and Menu Top-Level itself only has a title to edit.',
  ] },
  { number: '4.0', date: '29 December 2026', changes: [
    'The Narrow layout option is gone, and the 15 pages that used it now have the normal full-width layout.',
  ] },
  { number: '3.9', date: '29 December 2026', changes: [
    'The mouse wheel scrolls the Settings tab again.',
    'The Pages and Sections lists have no Sort, Filter or Group buttons: they always follow the menu.',
    'Pages without a section are listed first, under "Orphan pages" (always shown); a page can now be saved without a section, and it is not on the website until it has one.',
    'Draft pages have a yellow Draft label next to their title in the Pages list.',
  ] },
  { number: '3.8', date: '29 December 2026', changes: [
    'The Section choices (in page Settings and in Sections) are shown as a tree, in menu order, with each section under its parent.',
    'The Add Section and Edit section buttons are gone from the section choices: sections are added and changed only in the Sections list.',
  ] },
  { number: '3.7', date: '29 December 2026', changes: [
    'The Preview button is now called View and sits to the right of Save.',
    'The Preview site button at the bottom is gone.',
  ] },
  { number: '3.6', date: '29 December 2026', changes: [
    'The Gallery layout is chosen from three cards with sketches: Mosaic, Rows or Squares.',
    'The Gallery has a Picture size: Small, Medium or Large.',
    'Gallery pictures are numbered thumbnails: drag to reorder, add with the button or by dropping files, with upload progress.',
    'Clicking a gallery picture opens a panel with its captions and descriptions in both languages, Move to start / end, Replace and Remove.',
    'Large photos are made smaller before upload (longest side 2560 px).',
    'The English tab shows the gallery as a small strip; its pictures are changed in Bulgarian.',
    'On the site, Rows fills each row edge to edge, and Squares crops every picture to a square; captions show in the full-screen view.',
    'Items added to Columns in Bulgarian now appear in English too, with their pictures and video links.',
  ] },
  { number: '3.5', date: '29 December 2026', changes: [
    'Save keeps you on the page you are editing instead of going back to the list.',
    'After the first Save of a new page you stay on the same tab.',
    'If Save finds a missing Section, the Settings tab opens to show it.',
  ] },
  { number: '3.4', date: '29 December 2026', changes: [
    'Text, Video and Picture blocks have a Size: Large (the full width of the page), Medium (the width of the galleries) or Small (half of that, centred).',
    'Existing text and single videos are Large and rows of videos are Medium, so the site looks the same as before.',
    'Picture blocks keep "Very small (logo)" for sponsor logos, and their Placement applies to Medium and Small.',
  ] },
  { number: '3.3', date: '29 December 2026', changes: [
    'The Text block has no Width choice: text is always full width.',
    'Text inside Columns has no Width choice: each column is always half the page.',
    'Text that was set to half width is now in a Columns block, in the left column, and looks the same on the site.',
    'The Add block button no longer follows you down the page: it waits at the end of the blocks.',
  ] },
  { number: '3.2', date: '29 December 2026', changes: [
    'Clicking the version under "Site Description" opens a page listing every version of the editor and its changes.',
  ] },
  { number: '3.1', date: '29 December 2026', changes: [
    'The editor shows its version under "Site Description", with the latest changes on hover.',
  ] },
  { number: '3.0', date: '29 December 2026', changes: [
    'The empty bar left at the top of lists is gone.',
  ] },
  { number: '2.9', date: '29 December 2026', changes: [
    'The language tabs moved into the language header.',
    'The "7 Blocks" and "1 Links" counters are gone.',
    'Switching between Bulgarian and English keeps you at the same place on the page.',
    'Gallery pictures, video links and layout are shared by both languages: an edit on either tab applies to both.',
  ] },
  { number: '2.8', date: '29 December 2026', changes: [
    'Pages have Bulgarian, English and Settings tabs instead of two columns side by side.',
  ] },
  { number: '2.7', date: '29 December 2026', changes: [
    'Preview pages are no longer hidden behind the header.',
    'Every page\'s old address forwards to its new one.',
    'The "page not found" page links back home in both languages.',
    'The preview explains why a page is hidden, and the section tree marks hidden sections.',
  ] },
  { number: '2.6', date: '29 December 2026', changes: [
    'English text can stay empty when saving.',
    'Pictures can no longer be put inside text, only in picture and gallery blocks.',
    'The video block says it takes YouTube, Vimeo or Facebook links.',
  ] },
  { number: '2.5', date: '29 December 2026', changes: [
    'The Home Page "Featured page" list opens properly and has a scrollbar.',
  ] },
  { number: '2.4', date: '29 December 2026', changes: [
    'Pages are always grouped by section, and both lists show the sections as a tree, empty ones included.',
  ] },
  { number: '2.3', date: '29 December 2026', changes: [
    'Sections can sit inside other sections, each with its own card picture.',
    'A page\'s section is chosen with buttons instead of a dropdown.',
  ] },
  { number: '2.2', date: '29 December 2026', changes: [
    'The Circle and Optimism parts are named after their series ("A Narrow Circle 1" and so on).',
  ] },
  { number: '2.1', date: '29 December 2026', changes: [
    'Series are gone: the Optimism and Circle parts are normal Portraits pages, and their old addresses still work.',
  ] },
  { number: '2.0', date: '29 December 2026', changes: [
    'The "Part of a series" dropdown is gone.',
  ] },
  { number: '1.9', date: '29 December 2026', changes: [
    'The Text block has no line under Width and no headings hint.',
  ] },
  { number: '1.8', date: '29 December 2026', changes: [
    'Blocks are always open, with no expand or collapse.',
  ] },
  { number: '1.7', date: '29 December 2026', changes: [
    'The Text style option is gone: large lines became Heading 5 and small text became normal text.',
  ] },
  { number: '1.6', date: '29 December 2026', changes: [
    'The text style menu only sets text size; lists and quote have their own buttons.',
  ] },
  { number: '1.5', date: '29 December 2026', changes: [
    'Text and Heading are one Text block, with heading sizes.',
  ] },
  { number: '1.4', date: '28 December 2026', changes: [
    'Blocks are paired: you add, remove and reorder them in Bulgarian, and English follows.',
  ] },
  { number: '1.3', date: '28 December 2026', changes: [
    'One Preview button next to Save, without the Bulgarian and English choice.',
    'The confusing Copy and Translate buttons are hidden.',
  ] },
  { number: '1.2', date: '28 December 2026', changes: [
    'The Bulgarian and English Preview buttons are gone.',
  ] },
  { number: '1.1', date: '28 December 2026', changes: [
    'The preview always shows the latest version, and says when it is still updating.',
  ] },
  { number: '1.0', date: '28 December 2026', changes: [
    'Every preview page has a banner saying it is a preview, with a link to the real site.',
  ] },
  { number: '0.9', date: '28 December 2026', changes: [
    'The Preview buttons sit next to Save.',
  ] },
  { number: '0.8', date: '28 December 2026', changes: [
    'Each page has a Preview button, and the editor has a Preview site button.',
  ] },
  { number: '0.7', date: '28 December 2026', changes: [
    'The editor has a Publish to live site button.',
  ] },
  { number: '0.6', date: '28 December 2026', changes: [
    'There is a preview site, and the live site changes only when you publish.',
  ] },
  { number: '0.5', date: '28 December 2026', changes: [
    'More space between blocks on the site.',
  ] },
  { number: '0.4', date: '28 December 2026', changes: [
    'Universal blocks: every page uses the same set of blocks.',
  ] },
  { number: '0.3', date: '28 December 2026', changes: [
    'Pictures and videos sit inside each language\'s blocks.',
  ] },
  { number: '0.2', date: '28 December 2026', changes: [
    'All editor labels are in English.',
  ] },
  { number: '0.1', date: '28 December 2026', changes: [
    'The site and its editor moved from WordPress to the new editor.',
  ] },
];
