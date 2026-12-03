import { createEl, closest } from '../utils/DOMUtils.js';
import { isSafeUrl } from '../utils/Sanitizer.js';
import { getRange, setRange } from '../utils/SelectionUtils.js';

const HANDLE_CLASS = 'rte-img-handle';

export function registerImages(editor) {
  const c = editor.commands;

  const insert = (src, { alt = '', width = null, align = null, caption = '' } = {}) => {
    if (!isSafeUrl(src)) {
      editor.events.emit('error', new Error('Blocked unsafe image URL.'));
      return false;
    }

    editor.focus();
    const img = createEl('img', { src, alt, loading: 'lazy' });
    if (width) img.style.width = `${width}px`;
    if (align === 'left') img.style.float = 'left';
    if (align === 'right') img.style.float = 'right';
    if (align === 'center') { img.style.display = 'block'; img.style.margin = '0 auto'; }

    let node = img;
    if (caption) {
      const figure = createEl('figure', { class: 'rte-figure' });
      figure.appendChild(img);
      figure.appendChild(createEl('figcaption', { text: caption }));
      node = figure;
    }

    const range = editor.selection.getRange();
    if (range) {
      range.deleteContents();
      range.insertNode(node);
    } else {
      editor.editable.appendChild(node);
    }
    return true;
  };

  c.register('insertImage', {
    exec: (ed, payload) => insert(payload.src, payload),
  });

  c.register('insertImageFile', {
    exec: (ed, file) => new Promise((resolve) => {
      if (!file || !file.type.startsWith('image/')) { resolve(false); return; }
      const reader = new FileReader();
      reader.onload = () => resolve(insert(reader.result, { alt: file.name }));
      reader.onerror = () => {
        ed.events.emit('error', new Error('Failed to read image file.'));
        resolve(false);
      };
      reader.readAsDataURL(file);
    }),
  });

  c.register('removeImage', {
    exec: (ed) => {
      const range = ed.selection.getRange();
      if (!range) return;
      const img = closest(range.startContainer, 'img', ed.editable)
        || (range.startContainer.nodeName === 'IMG' ? range.startContainer : null);
      img?.remove();
    },
  });

  /* -------- click-to-select + drag resize overlay (real width changes) ---- */

  editor.editable.addEventListener('click', (event) => {
    if (event.target.tagName === 'IMG') showHandle(event.target);
    else hideHandle();
  });

  editor.events.on('blur', hideHandle);

  let handle = null;

  function hideHandle() {
    handle?.remove();
    handle = null;
  }

  function showHandle(img) {
    hideHandle();
    const wrapRect = editor.contentWrap.getBoundingClientRect();
    const imgRect = img.getBoundingClientRect();

    handle = createEl('div', {
      class: HANDLE_CLASS,
      style: {
        left: `${imgRect.right - wrapRect.left - 8}px`,
        top: `${imgRect.bottom - wrapRect.top - 8}px`,
      },
    });

    handle.addEventListener('pointerdown', (downEvent) => {
      downEvent.preventDefault();
      downEvent.stopPropagation();

      const startX = downEvent.clientX;
      const startWidth = imgRect.width;

      const onMove = (moveEvent) => {
        const width = Math.max(40, startWidth + (moveEvent.clientX - startX));
        img.style.width = `${Math.round(width)}px`;
        img.style.height = 'auto';
        showHandle(img);
      };
      const onUp = () => {
        document.removeEventListener('pointermove', onMove);
        document.removeEventListener('pointerup', onUp);
        editor._onContentChanged();
      };
      document.addEventListener('pointermove', onMove);
      document.addEventListener('pointerup', onUp);
    });

    editor.contentWrap.appendChild(handle);
  }
}