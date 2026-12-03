import { applyInlineStyle } from './_inlineStyle.js';
import { getBlockElement } from '../utils/SelectionUtils.js';

const exec = (cmd, value = null) => {
  document.execCommand('styleWithCSS', false, true);
  document.execCommand(cmd, false, value);
};

const state = (cmd) => () => document.queryCommandState(cmd);

/** Registers all inline / block formatting commands. */
export function registerTextFormatting(editor) {
  const c = editor.commands;

  const inlineCommands = {
    bold: 'bold',
    italic: 'italic',
    underline: 'underline',
    strikeThrough: 'strikeThrough',
    superscript: 'superscript',
    subscript: 'subscript',
  };

  for (const [name, nativeCmd] of Object.entries(inlineCommands)) {
    c.register(name, {
      exec: () => exec(nativeCmd),
      state: state(nativeCmd),
    });
  }

  c.register('textColor', {
    exec: (ed, color) => exec('foreColor', color),
    state: () => document.queryCommandState('foreColor'),
  });

  c.register('backgroundColor', {
    exec: (ed, color) => exec('hiliteColor', color),
  });

  c.register('fontFamily', {
    exec: (ed, family) => exec('fontName', family),
  });

  c.register('fontSize', {
    // execCommand('fontSize') emits <font> tags — apply a real span style instead.
    exec: (ed, size) => applyInlineStyle(ed.editable, 'fontSize', size),
  });

  c.register('formatBlock', {
    exec: (ed, tag) => {
      const value = tag === 'p' ? '<p>' : `<${tag}>`;
      document.execCommand('formatBlock', false, value);
    },
    state: (ed, tag) => {
      const block = getBlockElement(ed.editable);
      return block ? block.tagName.toLowerCase() === tag.toLowerCase() : false;
    },
  });

  const alignments = ['left', 'center', 'right', 'justify'];
  c.register('align', {
    exec: (ed, value) => exec(`justify${value.charAt(0).toUpperCase()}${value.slice(1)}`),
    state: (ed, value) =>
      document.queryCommandState(`justify${value.charAt(0).toUpperCase()}${value.slice(1)}`),
  });
  // convenience aliases used by the toolbar preset
  for (const a of alignments) {
    c.register(`align${a.charAt(0).toUpperCase()}${a.slice(1)}`, {
      exec: () => exec(`justify${a.charAt(0).toUpperCase()}${a.slice(1)}`),
      state: () => document.queryCommandState(`justify${a.charAt(0).toUpperCase()}${a.slice(1)}`),
    });
  }

  c.register('blockquote', {
    exec: (ed) => {
      const block = getBlockElement(ed.editable);
      const inQuote = block?.closest('blockquote');
      document.execCommand('formatBlock', false, inQuote ? '<p>' : '<blockquote>');
    },
    state: (ed) => !!getBlockElement(ed.editable)?.closest('blockquote'),
  });

  c.register('horizontalRule', {
    exec: () => document.execCommand('insertHorizontalRule'),
  });

  c.register('removeFormat', {
    exec: (ed) => {
      document.execCommand('removeFormat');
      // removeFormat leaves styled spans behind in some browsers
      const range = editor.selection.getRange();
      if (!range) return;
      const container = range.commonAncestorContainer.nodeType === 1
        ? range.commonAncestorContainer
        : range.commonAncestorContainer.parentElement;
      container.querySelectorAll('span[style]').forEach((span) => {
        if (range.intersectsNode(span)) {
          span.removeAttribute('style');
          if (!span.attributes.length) span.replaceWith(...span.childNodes);
        }
      });
    },
  });

  c.register('insertHTML', {
    exec: (ed, html) => document.execCommand('insertHTML', false, html),
  });

  c.register('insertText', {
    exec: (ed, text) => document.execCommand('insertText', false, text),
  });
}