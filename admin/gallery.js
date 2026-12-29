// Gallery editor for the "Gallery" block (see admin/config.yml):
//   tvlayout    the layout, chosen from three cards with small sketches
//   tvpictures  the pictures: numbered thumbnails to drag, upload with progress, and a side
//               panel per picture (captions and descriptions in both languages, move, replace,
//               remove). Its value is shared by both languages (i18n: sync):
//               [{ image, caption_bg, caption_en, alt_bg, alt_en }]
// The English tab shows only a small strip of the pictures; they are changed in Bulgarian.
// Uses the editor's own React and HTM (window.html); see https://sveltiacms.app/docs/api/field-types
(() => {
  const { useState, useRef, useEffect } = CMS.React;

  /* ------------------------------------------------------------------ layout cards */

  const sketch = {
    mosaic: html`<svg viewBox="0 0 60 40" aria-hidden="true">
      <rect x="2" y="2" width="17" height="12" /><rect x="2" y="16" width="17" height="22" />
      <rect x="21" y="2" width="17" height="20" /><rect x="21" y="24" width="17" height="14" />
      <rect x="40" y="2" width="18" height="9" /><rect x="40" y="13" width="18" height="25" /></svg>`,
    rows: html`<svg viewBox="0 0 60 40" aria-hidden="true">
      <rect x="2" y="2" width="22" height="17" /><rect x="26" y="2" width="11" height="17" /><rect x="39" y="2" width="19" height="17" />
      <rect x="2" y="21" width="13" height="17" /><rect x="17" y="21" width="25" height="17" /><rect x="44" y="21" width="14" height="17" /></svg>`,
    squares: html`<svg viewBox="0 0 60 40" aria-hidden="true">
      <rect x="2" y="2" width="17" height="17" /><rect x="21.5" y="2" width="17" height="17" /><rect x="41" y="2" width="17" height="17" />
      <rect x="2" y="21" width="17" height="17" /><rect x="21.5" y="21" width="17" height="17" /><rect x="41" y="21" width="17" height="17" /></svg>`,
  };
  const LAYOUTS = [
    { value: 'mosaic', label: 'Mosaic', text: 'Columns of pictures. Each picture keeps its shape.' },
    { value: 'rows', label: 'Rows', text: 'Rows read left to right, in your order. Each picture keeps its shape.' },
    { value: 'squares', label: 'Squares', text: 'An even grid. Every picture is cut to a square.' },
  ];

  const LayoutControl = ({ value, onChange, forID }) => {
    const current = LAYOUTS.some((l) => l.value === value) ? value : 'mosaic';
    return html`<div class="tvg-layouts" role="radiogroup" id=${forID}>
      ${LAYOUTS.map((l) => html`<button type="button" key=${l.value} role="radio" aria-checked=${String(l.value === current)}
          class=${'tvg-layout' + (l.value === current ? ' on' : '')} onClick=${() => onChange(l.value)}>
        ${sketch[l.value]}<strong>${l.label}</strong><span>${l.text}</span></button>`)}
    </div>`;
  };
  CMS.registerFieldType('tvlayout', LayoutControl);

  /* ------------------------------------------------------------------ pictures */

  const MAX_SIDE = 2560; // larger photos are made smaller before upload
  const extOf = (p) => (p.match(/\.([a-z0-9]+)$/i) || [, ''])[1].toLowerCase();
  // The preview site already has a 300px wide copy of every published picture: much lighter
  // than the original. Pictures added since the last build fall back to the original.
  const smallCopy = (path) => {
    const m = path.match(/^\/images\/(.+)\.([a-z0-9]+)$/i);
    if (!m) return '';
    const ext = m[2].toLowerCase();
    const out = ext === 'png' || ext === 'gif' ? 'webp' : ext === 'jpeg' ? 'jpg' : ext;
    return `../images/${m[1]}-300.${out}`;
  };

  const Thumb = ({ path, getAsset, n, className, ...rest }) => {
    const [fallback, setFallback] = useState(false);
    let src = '';
    if (/^(blob:|https?:|data:)/.test(path)) src = path;
    else if (!fallback && smallCopy(path)) src = smallCopy(path);
    else {
      const asset = getAsset && getAsset(path);
      src = (asset && (asset.url || String(asset))) || '';
    }
    return html`<div class=${'tvg-thumb ' + (className || '')} ...${rest}>
      ${src ? html`<img src=${src} alt="" draggable="false" loading="lazy" onError=${() => setFallback(true)} />` : html`<span class="tvg-noimg">…</span>`}
      ${n ? html`<b class="tvg-num">${n}</b>` : null}
    </div>`;
  };

  // Make a photo ready for upload: photos larger than MAX_SIDE are made smaller,
  // and iPhone photos (HEIC) are turned into JPEG where the browser can read them.
  const prepare = async (file) => {
    const heic = /hei[cf]$/i.test(file.type) || /\.hei[cf]$/i.test(file.name);
    if (!file.type.startsWith('image/') && !heic) throw new Error(`${file.name} is not a picture`);
    if (file.type === 'image/gif' || file.type === 'image/svg+xml') return file;
    let bitmap;
    try {
      bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
    } catch (e) {
      if (heic) throw new Error(`${file.name}: this iPhone photo can't be read in this browser. Open it in Photos and export it as JPEG, or upload it from Safari.`);
      return file;
    }
    const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
    if (scale === 1 && !heic) { bitmap.close?.(); return file; }
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close?.();
    const png = file.type === 'image/png' || file.type === 'image/webp';
    const type = png ? 'image/webp' : 'image/jpeg';
    const blob = await new Promise((ok) => canvas.toBlob(ok, type, 0.9));
    const base = file.name.replace(/\.[^.]+$/, '');
    return new File([blob], `${base}.${png ? 'webp' : 'jpg'}`, { type });
  };

  const clean = (p) => {
    const out = { image: p.image };
    for (const k of ['caption_bg', 'caption_en', 'alt_bg', 'alt_en']) if (p[k] && p[k].trim()) out[k] = p[k];
    return out;
  };

  const Panel = ({ list, index, onChange, onClose, getAsset, addFile, readOnly }) => {
    const p = list[index];
    const replaceInput = useRef(null);
    const first = useRef(null);
    useEffect(() => { first.current?.focus(); }, [index]);
    if (!p) return null;
    const set = (key) => (e) => {
      const next = list.slice();
      next[index] = { ...p, [key]: e.target.value };
      onChange(next.map(clean));
    };
    const move = (to) => {
      const next = list.slice();
      const [item] = next.splice(index, 1);
      next.splice(to === 'start' ? 0 : next.length, 0, item);
      onChange(next.map(clean), to === 'start' ? 0 : next.length - 1);
    };
    const remove = () => {
      if (!window.confirm(`Remove picture ${index + 1} from this gallery?`)) return;
      const next = list.slice();
      next.splice(index, 1);
      onChange(next.map(clean), null);
    };
    const replace = async (e) => {
      const file = e.target.files[0];
      e.target.value = '';
      if (!file) return;
      try {
        const url = await addFile(await prepare(file));
        const next = list.slice();
        next[index] = { ...p, image: url };
        onChange(next.map(clean));
      } catch (err) { window.alert(err.message || String(err)); }
    };
    const field = (key, label, ref) => html`<label class="tvg-field">${label}
      <textarea ref=${ref} rows="2" value=${p[key] || ''} onChange=${set(key)} /></label>`;
    return html`<div class="tvg-panel-back" onClick=${onClose}>
      <aside class="tvg-panel" role="dialog" aria-label=${`Picture ${index + 1}`} onClick=${(e) => e.stopPropagation()}
          onKeyDown=${(e) => { if (e.key === 'Escape') { e.stopPropagation(); e.preventDefault(); onClose(); } }}>
        <header><strong>Picture ${index + 1}</strong> <span>of ${list.length}</span>
          <button type="button" class="tvg-close" aria-label="Close" onClick=${onClose}>✕</button></header>
        <${Thumb} path=${p.image} getAsset=${getAsset} className="tvg-big" />
        ${field('caption_bg', 'Caption – Bulgarian (optional)', first)}
        ${field('caption_en', 'Caption – English (optional)')}
        ${field('alt_bg', 'Description for blind visitors – Bulgarian (optional)')}
        ${field('alt_en', 'Description for blind visitors – English (optional)')}
        <p class="tvg-note">Captions are shown when a visitor opens the picture full screen.</p>
        ${readOnly ? html`<p class="tvg-note">To move, replace or remove pictures, use the Bulgarian tab.</p>` : html`<div class="tvg-actions">
          <button type="button" disabled=${index === 0} onClick=${() => move('start')}>Move to start</button>
          <button type="button" disabled=${index === list.length - 1} onClick=${() => move('end')}>Move to end</button>
          <button type="button" onClick=${() => replaceInput.current.click()}>Replace</button>
          <button type="button" class="tvg-danger" onClick=${remove}>Remove</button>
          <input ref=${replaceInput} type="file" accept="image/*,.heic,.heif" hidden onChange=${replace} />
        </div>`}
      </aside>
    </div>`;
  };

  const PicturesControl = ({ value, onChange, addFile, pickFile, getAsset, locale, forID }) => {
    const list = Array.isArray(value) ? value.filter((p) => p && p.image) : [];
    const latest = useRef(list);
    latest.current = list;
    const [open, setOpen] = useState(null);
    const [drag, setDrag] = useState(null); // { from, to }
    const [dropping, setDropping] = useState(false);
    const [upload, setUpload] = useState(null); // { done, total, name }
    const [errors, setErrors] = useState([]);
    const input = useRef(null);
    const readOnly = locale === 'en';

    const change = (next, nextOpen) => {
      onChange(next);
      if (nextOpen !== undefined) setOpen(nextOpen);
    };

    const addFiles = async (files) => {
      files = [...files];
      if (!files.length) return;
      const problems = [];
      const added = [];
      for (let i = 0; i < files.length; i += 1) {
        setUpload({ done: i, total: files.length, name: files[i].name });
        try {
          added.push({ image: await addFile(await prepare(files[i])) });
        } catch (err) { problems.push(err.message || `${files[i].name} could not be added`); }
      }
      setUpload(null);
      setErrors(problems);
      if (added.length) onChange([...latest.current, ...added].map(clean));
    };

    const chooseUploaded = async () => {
      const picked = await pickFile({ kind: 'image', multiple: true, allowURL: false });
      if (!picked) return;
      const values = (Array.isArray(picked) ? picked : [picked]).map((x) => x && x.value).filter(Boolean);
      if (values.length) onChange([...latest.current, ...values.map((image) => ({ image }))].map(clean));
    };

    const isFiles = (e) => [...(e.dataTransfer?.types || [])].includes('Files');
    const onItemDragOver = (e, i) => {
      if (drag === null || isFiles(e)) return;
      e.preventDefault();
      const r = e.currentTarget.getBoundingClientRect();
      const to = e.clientX > r.left + r.width / 2 ? i + 1 : i;
      if (to !== drag.to) setDrag({ ...drag, to });
    };
    const finishDrag = () => {
      if (drag && drag.to !== null && drag.to !== drag.from && drag.to !== drag.from + 1) {
        const next = list.slice();
        const [item] = next.splice(drag.from, 1);
        const to = drag.to > drag.from ? drag.to - 1 : drag.to;
        next.splice(to, 0, item);
        onChange(next.map(clean));
        if (open !== null) setOpen(open === drag.from ? to : open);
      }
      setDrag(null);
    };

    const panel = open !== null && list[open]
      ? html`<${Panel} list=${list} index=${open} onChange=${change} onClose=${() => setOpen(null)}
          getAsset=${getAsset} addFile=${addFile} readOnly=${readOnly} />`
      : null;

    if (readOnly) {
      return html`<div class="tvg tvg-strip-wrap" id=${forID}>
        <p class="tvg-shared">Same pictures and layout as the Bulgarian tab: add, move and remove them there.
          Click a picture to write its English caption.</p>
        <div class="tvg-strip">${list.map((p, i) => html`<${Thumb} key=${p.image + i} path=${p.image} getAsset=${getAsset}
          n=${i + 1} className="tvg-small" role="button" tabIndex="0" title="Caption and description"
          onClick=${() => setOpen(i)} onKeyDown=${(e) => e.key === 'Enter' && setOpen(i)} />`)}</div>
        ${list.length ? null : html`<p class="tvg-shared">No pictures yet.</p>`}
        ${panel}
      </div>`;
    }

    return html`<div class=${'tvg' + (dropping ? ' tvg-dropping' : '')} id=${forID}
        onDragOver=${(e) => { if (isFiles(e)) { e.preventDefault(); setDropping(true); } }}
        onDragLeave=${(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setDropping(false); }}
        onDrop=${(e) => { if (isFiles(e)) { e.preventDefault(); setDropping(false); addFiles(e.dataTransfer.files); } }}>
      ${list.length ? html`<p class="tvg-help">Drag a picture to move it. Click one for its caption, description and more.</p>` : null}
      <div class="tvg-grid">
        ${list.map((p, i) => html`<${Thumb} key=${p.image + i} path=${p.image} getAsset=${getAsset} n=${i + 1}
          className=${[drag && drag.from === i ? 'dragging' : '', drag && drag.to === i ? 'before' : '', drag && drag.to === i + 1 && i === list.length - 1 ? 'after' : '', p.caption_bg || p.caption_en ? 'captioned' : ''].join(' ')}
          draggable="true" role="button" tabIndex="0" title=${p.caption_bg || `Picture ${i + 1}`}
          onDragStart=${(e) => { e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', String(i)); setDrag({ from: i, to: null }); }}
          onDragOver=${(e) => onItemDragOver(e, i)}
          onDrop=${(e) => { if (!isFiles(e)) { e.preventDefault(); finishDrag(); } }}
          onDragEnd=${() => setDrag(null)}
          onClick=${() => setOpen(i)} onKeyDown=${(e) => e.key === 'Enter' && setOpen(i)} />`)}
      </div>
      ${upload ? html`<div class="tvg-upload" role="status">
          <div><strong>Uploading ${upload.done + 1} of ${upload.total}</strong> <span>${upload.name}</span></div>
          <div class="tvg-bar"><i style=${{ width: `${Math.round((upload.done / upload.total) * 100)}%` }} /></div></div>` : null}
      ${errors.length ? html`<div class="tvg-errors" role="alert">${errors.map((t) => html`<p key=${t}>${t}</p>`)}
          <button type="button" onClick=${() => setErrors([])}>OK</button></div>` : null}
      <div class="tvg-drop">
        <button type="button" class="tvg-add" onClick=${() => input.current.click()}>+ Add pictures</button>
        <p><strong>Drag pictures here</strong> from your computer, or click Add pictures. You can choose several at once.
          Large photos are made smaller automatically (longest side ${MAX_SIDE} px), and iPhone photos are turned into JPEG.</p>
        <button type="button" class="tvg-link" onClick=${chooseUploaded}>Choose from pictures already on the site</button>
        <input ref=${input} type="file" multiple accept="image/*,.heic,.heif" hidden
          onChange=${(e) => { const f = [...e.target.files]; e.target.value = ''; addFiles(f); }} />
      </div>
      ${panel}
    </div>`;
  };
  CMS.registerFieldType('tvpictures', PicturesControl);
})();
