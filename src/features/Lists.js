import { getBlockElement } from '../utils/SelectionUtils.js';
import { closest } from '../utils/DOMUtils.js';

export function registerLists(editor) {
  const c = editor.commands;

  c.register('bulletedList', {
    exec: () => document.execCommand('insertUnorderedList'),
    state: () => document.queryCommandState('insertUnorderedList'),
  });

  c.register('numberedList', {
    exec: () => document.execCommand('insertOrderedList'),
    state: () => document.queryCommandState('insertOrderedList'),
  });

  c.register('indent', { exec: () => document.execCommand('indent') });
  c.register('outdent', { exec: () => document.execCommand('outdent') });

  /** Custom list marker style: disc, circle, square, decimal, lower-alpha… */
  c.register('listStyle', {
    exec: (ed, styleType) => {
      const block = getBlockElement(ed.editable);
      const list = closest(block, 'ul,ol', ed.editable);
      if (list) list.style.listStyleType = styleType;
    },
    state: (ed, styleType) => {
      const block = getBlockElement(ed.editable);
      const list = closest(block, 'ul,ol', ed.editable);
      return list ? list.style.listStyleType === styleType : false;
    },
  });
}