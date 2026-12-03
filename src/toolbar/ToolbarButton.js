import { createEl } from '../utils/DOMUtils.js';

/** SVG icon definitions (stroke-based, 24×24 viewBox). */
export const ICONS = {
  undo: '<path d="M9 14L4 9l5-5"/><path d="M4 9h9a6 6 0 010 12H8"/>',
  redo: '<path d="M15 14l5-5-5-5"/><path d="M20 9h-9a6 6 0 000 12h5"/>',
  bold: '<path d="M8 4h5a4 4 0 010 8H8z"/><path d="M8 12h6a4 4 0 010 8H8z"/>',
  italic: '<path d="M15 4h-5M14 20H9M13 4l-2 16"/>',
  underline: '<path d="M7 4v6a5 5 0 0010 0V4"/><path d="M5 20h14"/>',
  strikeThrough: '<path d="M5 12h14"/><path d="M8 8a4 4 0 014-4h1a4 4 0 013.5 2"/><path d="M16 16a4 4 0 01-4 3h-1a4 4 0 01-3.5-2"/>',
  superscript: '<path d="M4 18l5-8 5 8"/><path d="M14 6h4l-2 4"/>',
  subscript: '<path d="M4 16l5-8 5 8"/><path d="M14 20h4l-2-4"/>',
  alignLeft: '<path d="M4 6h16M4 12h10M4 18h13"/>',
  alignCenter: '<path d="M4 6h16M7 12h10M6 18h12"/>',
  alignRight: '<path d="M4 6h16M10 12h10M7 18h13"/>',
  alignJustify: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  bulletedList: '<path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r="1.3" fill="currentColor"/><circle cx="4.5" cy="12" r="1.3" fill="currentColor"/><circle cx="4.5" cy="18" r="1.3" fill="currentColor"/>',
  numberedList: '<path d="M10 6h10M10 12h10M10 18h10"/><path d="M4 5h1v4M3.5 11h2l-2 3h2M3.5 17h2v3h-2"/>',
  indent: '<path d="M4 6h16M10 12h10M10 18h10"/><path d="M4 10l3 2-3 2"/>',
  outdent: '<path d="M4 6h16M10 12h10M10 18h10"/><path d="M7 10l-3 2 3 2"/>',
  blockquote: '<path d="M7 7h4v5H7a3 3 0 01-3-3V7"/><path d="M16 7h4v5h-4a3 3 0 01-3-3V7"/>',
  horizontalRule: '<path d="M4 12h16"/><path d="M6 7h12M6 17h12" opacity=".35"/>',
  link: '<path d="M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7L11.5 7"/><path d="M14 10a4 4 0 00-5.7 0l-3 3A4 4 0 0011 18.7l1.5-1.5"/>',
  unlink: '<path d="M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7"/><path d="M14 10a4 4 0 00-5.7 0l-3 3A4 4 0 0011 18.7"/><path d="M3 3l18 18"/>',
  image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.5" cy="9.5" r="1.5"/><path d="M21 16l-5-5-6 6"/>',
  video: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M10 9l5 3-5 3z"/>',
  table: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18M3 15h18M9 4v16M15 4v16"/>',
  textColor: '<path d="M5 19h14"/><path d="M8 15l4-10 4 10"/><path d="M9.8 11h4.4"/>',
  backgroundColor: '<path d="M6 3h12v6H6z" fill="currentColor" opacity=".3"/><path d="M4 21h16"/><path d="M8 17l4-10 4 10"/>',
  removeFormat: '<path d="M6 5h10M11 5v11"/><path d="M15 15l5 5M20 15l-5 5"/>',
  findReplace: '<circle cx="11" cy="11" r="6"/><path d="M20 20l-4.5-4.5"/>',
  source: '<path d="M9 8l-4 4 4 4M15 8l4 4-4 4"/>',
  fullscreen: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
  chevron: '<path d="M7 10l5 5 5-5"/>',
  merge: '<rect x="3" y="5" width="8" height="14" rx="1"/><rect x="13" y="5" width="8" height="14" rx="1"/>',
  split: '<rect x="3" y="5" width="18" height="14" rx="1"/><path d="M12 5v14"/>',
};

export function svgIcon(name, size = 18) {
  return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none"
    stroke="currentColor" stroke-width="1.8" stroke-linecap="round"
    stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ''}</svg>`;
}

/** A single toolbar button bound to a command. */
export class ToolbarButton {
  constructor(editor, definition) {
    this.editor = editor;
    this.def = definition;

    this.el = createEl('button', {
      type: 'button',
      class: 'rte-btn',
      'data-tooltip': definition.title || '',
      'aria-label': definition.title || definition.command || '',
      html: svgIcon(definition.icon),
    });

    this.el.addEventListener('mousedown', (e) => e.preventDefault());
    this.el.addEventListener('click', () => {
      if (definition.onClick) definition.onClick(editor, this);
      else editor.commands.execute(definition.command, definition.value);
      editor._refreshState();
    });
  }

  update() {
    const { def, editor } = this;
    if (!def.command) return;
    if (!editor.commands.has(def.command)) return;

    this.el.classList.toggle('is-active', editor.commands.queryState(def.command, def.value));
    this.el.disabled = !editor.commands.queryEnabled(def.command);
  }
}