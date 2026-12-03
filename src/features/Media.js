import { createEl } from '../utils/DOMUtils.js';

/** Convert a share URL into an embeddable iframe URL. */
export function toEmbedUrl(url) {
  try {
    const parsed = new URL(url, location.href);

    if (/youtube\.com|youtu\.be/.test(parsed.hostname)) {
      const id = parsed.hostname === 'youtu.be'
        ? parsed.pathname.slice(1)
        : parsed.searchParams.get('v');
      return id ? `https://www.youtube.com/embed/${id}` : null;
    }
    if (/vimeo\.com/.test(parsed.hostname)) {
      const id = parsed.pathname.split('/').filter(Boolean).pop();
      return id ? `https://player.vimeo.com/video/${id}` : null;
    }
    if (/dailymotion\.com/.test(parsed.hostname)) {
      const id = parsed.pathname.split('/').pop();
      return id ? `https://www.dailymotion.com/embed/video/${id}` : null;
    }
    return null;
  } catch {
    return null;
  }
}

export function registerMedia(editor) {
  editor.commands.register('insertVideo', {
    exec: (ed, url) => {
      const embedUrl = toEmbedUrl(url);
      if (!embedUrl) {
        ed.events.emit('error', new Error('Unsupported video URL.'));
        return false;
      }

      const wrapper = createEl('div', { class: 'rte-video' });
      wrapper.appendChild(createEl('iframe', {
        src: embedUrl,
        width: '640',
        height: '360',
        frameborder: '0',
        allow: 'accelerometer; autoplay; clipboard-write; encrypted-media; picture-in-picture',
        allowfullscreen: 'true',
        title: 'Embedded video',
      }));

      ed.focus();
      const range = ed.selection.getRange();
      if (range) {
        range.deleteContents();
        range.insertNode(wrapper);
      } else {
        ed.editable.appendChild(wrapper);
      }
      return true;
    },
  });
}