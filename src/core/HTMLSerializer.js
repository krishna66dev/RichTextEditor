import { sanitize } from '../utils/Sanitizer.js';
import { unwrap } from '../utils/DOMUtils.js';

/**
 * Produces clean, storage-safe HTML from the editable root.
 * Editor-only artefacts (resize overlays, find highlights, helper attributes)
 * are stripped, then the result is sanitized.
 */
export function serialize(root) {
  const clone = root.cloneNode(true);

  // 1. Unwrap transient highlight marks (keep their text).
  clone.querySelectorAll('.rte-find-match').forEach(unwrap);

  // 2. Remove editor UI artefacts that may have leaked into the tree.
  clone.querySelectorAll('[data-rte-ui], .rte-resize-handle, .rte-img-handle')
    .forEach((n) => n.remove());

  // 3. Strip editing-only attributes.
  clone.querySelectorAll('[contenteditable]').forEach((n) => n.removeAttribute('contenteditable'));
  clone.querySelectorAll('[data-rte-placeholder]').forEach((n) => n.removeAttribute('data-rte-placeholder'));

  // 4. Remove zero-width spaces used as caret anchors.
  let html = clone.innerHTML.replace(/\u200B/g, '');

  // 5. Drop a trailing empty paragraph artefact.
  if (/^<p><br><\/p>$/.test(html.trim())) html = '';

  return sanitize(html);
}