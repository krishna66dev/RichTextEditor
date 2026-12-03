/* Small, dependency-free helpers shared across modules. */

export const debounce = (fn, wait = 200) => {
  let t;
  return (...args) => {
    clearTimeout(t);
    t = setTimeout(() => fn(...args), wait);
  };
};

export const clamp = (v, min, max) => Math.min(Math.max(v, min), max);

export const escapeHtml = (str) =>
  String(str).replace(/[&<>"']/g, (c) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
  ));

export const uid = (prefix = 'rte') =>
  `${prefix}-${Math.random().toString(36).slice(2, 9)}`;

export const capitalize = (s) => s.charAt(0).toUpperCase() + s.slice(1);

export const isMac = () => /Mac|iPod|iPhone|iPad/.test(navigator.platform);

export const modKey = () => (isMac() ? 'metaKey' : 'ctrlKey');

/** Deep merge of plain objects (used for config resolution). */
export function mergeDeep(target, source) {
  const out = { ...target };
  for (const [key, value] of Object.entries(source || {})) {
    if (value && typeof value === 'object' && !Array.isArray(value) &&
        target[key] && typeof target[key] === 'object' && !Array.isArray(target[key])) {
      out[key] = mergeDeep(target[key], value);
    } else {
      out[key] = value;
    }
  }
  return out;
}

/** Convert a "12px" / "12" string into a number. */
export const toPx = (value) => parseFloat(String(value).replace('px', '')) || 0;