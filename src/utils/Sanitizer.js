/**
 * Whitelist-based HTML sanitizer.
 * Never trust pasted HTML: everything that enters the editor passes through here.
 */

const ALLOWED_TAGS = new Set([
  'a', 'abbr', 'b', 'blockquote', 'br', 'caption', 'cite', 'code', 'col', 'colgroup',
  'dd', 'del', 'div', 'dl', 'dt', 'em', 'figcaption', 'figure', 'h1', 'h2', 'h3',
  'h4', 'h5', 'h6', 'hr', 'i', 'iframe', 'img', 'ins', 'li', 'mark', 'ol', 'p',
  'pre', 's', 'small', 'span', 'strong', 'sub', 'sup', 'table', 'tbody', 'td',
  'tfoot', 'th', 'thead', 'tr', 'u', 'ul', 'video', 'audio', 'source',
]);

const DANGEROUS_TAGS = new Set([
  'script', 'style', 'object', 'embed', 'form', 'input', 'button', 'textarea',
  'select', 'option', 'meta', 'link', 'base', 'svg', 'math', 'template', 'noscript',
]);

const GLOBAL_ATTRS = new Set(['class', 'title', 'dir', 'lang', 'style', 'id']);

const TAG_ATTRS = {
  a: ['href', 'target', 'rel', 'download', 'name'],
  img: ['src', 'alt', 'width', 'height', 'loading'],
  iframe: ['src', 'width', 'height', 'allow', 'allowfullscreen', 'frameborder', 'title'],
  video: ['src', 'controls', 'poster', 'width', 'height', 'preload'],
  audio: ['src', 'controls'],
  source: ['src', 'type'],
  td: ['colspan', 'rowspan', 'scope', 'headers', 'valign'],
  th: ['colspan', 'rowspan', 'scope', 'headers', 'valign'],
  col: ['span'],
  colgroup: ['span'],
  ol: ['start', 'type', 'reversed'],
  table: ['border', 'cellpadding', 'cellspacing'],
};

const STYLE_PROPS = new Set([
  'text-align', 'color', 'background-color', 'font-family', 'font-size',
  'font-weight', 'font-style', 'text-decoration', 'vertical-align', 'width',
  'height', 'min-width', 'max-width', 'padding', 'padding-left', 'padding-right',
  'padding-top', 'padding-bottom', 'border', 'border-color', 'border-width',
  'border-style', 'border-collapse', 'float', 'margin', 'margin-left',
  'margin-right', 'margin-top', 'margin-bottom', 'list-style-type', 'white-space',
  'table-layout', 'display',
]);

const BAD_PROTOCOL = /^\s*(javascript|vbscript|data:text\/html|data:application\/xhtml)/i;

const ALLOWED_IFRAME_HOSTS = [
  'www.youtube.com', 'youtube.com', 'player.vimeo.com', 'vimeo.com',
  'www.dailymotion.com', 'w.soundcloud.com',
];

/** Is a URL safe to place in href/src? */
export function isSafeUrl(url, { allowDataImage = true } = {}) {
  if (!url) return false;
  const value = String(url).trim();
  if (BAD_PROTOCOL.test(value)) return false;
  if (/^data:/i.test(value)) {
    return allowDataImage && /^data:image\/(png|jpe?g|gif|webp|bmp|svg\+xml)[;,]?/i.test(value);
  }
  if (/^blob:/i.test(value)) return true;
  if (/^(https?:|mailto:|tel:|ftp:)/i.test(value)) return true;
  if (/^[./#?]/.test(value)) return true; // relative URL
  return false;
}

function cleanStyle(el) {
  const style = el.getAttribute('style');
  if (!style) return;
  const probe = document.createElement('span');
  probe.setAttribute('style', style);
  const kept = [];
  for (const prop of Array.from(probe.style)) {
    if (!STYLE_PROPS.has(prop)) continue;
    const value = probe.style.getPropertyValue(prop).trim();
    if (/url\s*\(|expression|javascript:|@import|[<>`]/i.test(value)) continue;
    kept.push(`${prop}: ${value}`);
  }
  if (kept.length) el.setAttribute('style', kept.join('; '));
  else el.removeAttribute('style');
}

function cleanAttributes(el, tag) {
  const allowed = new Set([...(TAG_ATTRS[tag] || []), ...GLOBAL_ATTRS]);
  for (const attr of Array.from(el.attributes)) {
    const name = attr.name.toLowerCase();

    if (name.startsWith('on') || name === 'srcdoc') {
      el.removeAttribute(attr.name);
      continue;
    }
    if (name === 'style') { cleanStyle(el); continue; }
    if (!allowed.has(name)) { el.removeAttribute(attr.name); continue; }

    if (name === 'href' && !isSafeUrl(attr.value, { allowDataImage: false })) {
      el.removeAttribute('href');
    }
    if ((name === 'src') && tag !== 'iframe' && !isSafeUrl(attr.value)) {
      el.removeAttribute('src');
    }
    if (name === 'src' && tag === 'iframe') {
      try {
        const host = new URL(attr.value, location.href).hostname;
        if (!ALLOWED_IFRAME_HOSTS.includes(host)) el.removeAttribute('src');
      } catch { el.removeAttribute('src'); }
    }
  }
  if (tag === 'a' && el.getAttribute('target') === '_blank') {
    el.setAttribute('rel', 'noopener noreferrer');
  }
}

function cleanNode(parent) {
  for (const node of Array.from(parent.childNodes)) {
    if (node.nodeType === Node.COMMENT_NODE) { node.remove(); continue; }
    if (node.nodeType !== Node.ELEMENT_NODE) continue;

    const tag = node.tagName.toLowerCase();

    if (DANGEROUS_TAGS.has(tag)) { node.remove(); continue; }

    if (!ALLOWED_TAGS.has(tag)) {
      // Unknown but harmless wrapper (e.g. <font>, <center>) — keep children.
      cleanNode(node);
      while (node.firstChild) parent.insertBefore(node.firstChild, node);
      node.remove();
      continue;
    }

    cleanAttributes(node, tag);
    cleanNode(node);
  }
}

/** Public entry point. */
export function sanitize(html) {
  if (!html) return '';
  const doc = new DOMParser().parseFromString(`<body>${html}</body>`, 'text/html');
  cleanNode(doc.body);
  return doc.body.innerHTML;
}