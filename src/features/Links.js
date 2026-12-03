import { getRange, wrapRange } from '../utils/SelectionUtils.js';
import { closest } from '../utils/DOMUtils.js';
import { isSafeUrl } from '../utils/Sanitizer.js';

export function registerLinks(editor) {
  const c = editor.commands;

  c.register('insertLink', {
    exec: (ed, payload = {}) => {
      const { url, text, newTab = true, title = '' } = payload;
      if (!url || !isSafeUrl(url, { allowDataImage: false })) {
        ed.events.emit('error', new Error('Blocked unsafe link URL.'));
        return false;
      }

      ed.focus();
      const range = ed.selection.getRange();
      if (!range) return false;

      let anchor;

      if (!range.collapsed) {
        anchor = wrapRange(range, 'a', { href: url });
      } else {
        const existing = closest(range.startContainer, 'a', ed.editable);
        if (existing) {
          anchor = existing;
          anchor.setAttribute('href', url);
        } else {
          anchor = document.createElement('a');
          anchor.setAttribute('href', url);
          anchor.textContent = text || url;
          range.insertNode(anchor);
        }
      }

      if (newTab) {
        anchor.setAttribute('target', '_blank');
        anchor.setAttribute('rel', 'noopener noreferrer');
      } else {
        anchor.removeAttribute('target');
      }
      if (title) anchor.setAttribute('title', title);

      return true;
    },
    state: (ed) => {
      const range = ed.selection.getRange();
      return range ? !!closest(range.startContainer, 'a', ed.editable) : false;
    },
  });

  c.register('unlink', {
    exec: (ed) => {
      const range = ed.selection.getRange();
      if (!range) return;
      const anchor = closest(range.startContainer, 'a', ed.editable);
      if (anchor) anchor.replaceWith(...anchor.childNodes);
    },
  });

  c.register('getLinkAtSelection', {
    exec: (ed) => {
      const range = ed.selection.getRange();
      return range ? closest(range.startContainer, 'a', ed.editable) : null;
    },
  });
}