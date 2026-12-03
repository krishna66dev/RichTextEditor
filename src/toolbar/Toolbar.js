import { createEl } from '../utils/DOMUtils.js';
import { ToolbarButton, svgIcon } from './ToolbarButton.js';
import { Dropdown } from './Dropdown.js';

const FONT_FAMILIES = [
  ['Default', ''], ['Arial', 'Arial, Helvetica, sans-serif'],
  ['Georgia', 'Georgia, serif'], ['Times New Roman', '"Times New Roman", Times, serif'],
  ['Courier New', '"Courier New", monospace'], ['Verdana', 'Verdana, sans-serif'],
  ['Trebuchet MS', '"Trebuchet MS", sans-serif'],
];

const FONT_SIZES = ['12px', '14px', '16px', '18px', '20px', '24px', '28px', '32px', '40px'];

const HEADINGS = [
  ['Paragraph', 'p'], ['Heading 1', 'h1'], ['Heading 2', 'h2'],
  ['Heading 3', 'h3'], ['Heading 4', 'h4'], ['Heading 5', 'h5'], ['Heading 6', 'h6'],
];

const COLORS = [
  '#000000', '#434343', '#666666', '#999999', '#cccccc', '#ffffff',
  '#e53935', '#fb8c00', '#fdd835', '#43a047', '#00acc1', '#1e88e5',
  '#5e35b1', '#d81b60', '#8d6e63', '#000000',
];

/** Builds and owns the whole toolbar. */
export class Toolbar {
  constructor(editor, groups) {
    this.editor = editor;
    this.groups = groups;
    this.items = [];
    this.dropdowns = [];
    this.el = editor.toolbarEl;
    this.render();
    this.editor.events.on('selectionchange', () => this.updateState());
    this.editor.events.on('history:change', () => this.updateState());
  }

  render() {
    this.el.innerHTML = '';
    this.items = [];
    this.dropdowns = [];

    this.groups.forEach((group, index) => {
      if (index > 0) this.el.appendChild(createEl('span', { class: 'rte-toolbar-sep' }));
      const groupEl = createEl('div', { class: 'rte-toolbar-group' });
      group.forEach((id) => {
        const node = this._createItem(id);
        if (node) groupEl.appendChild(node);
      });
      this.el.appendChild(groupEl);
    });
  }

  _createItem(id) {
    switch (id) {
      case 'heading': return this._createHeadingSelect();
      case 'fontFamily': return this._createFontFamilySelect();
      case 'fontSize': return this._createFontSizeSelect();
      case 'textColor': return this._createColorPicker('textColor', 'textColor', 'Text color');
      case 'backgroundColor': return this._createColorPicker('backgroundColor', 'backgroundColor', 'Highlight color');
      case 'table': return this._createTableMenu();
      case 'removeFormat': return this._button({ icon: 'removeFormat', title: 'Clear formatting', command: 'removeFormat' });
      case 'findReplace': return this._button({ icon: 'findReplace', title: 'Find & replace', command: 'findReplace' });
      case 'source': return this._button({ icon: 'source', title: 'HTML source', command: 'source' });
      case 'fullscreen': return this._button({ icon: 'fullscreen', title: 'Fullscreen', command: 'fullscreen' });
      case 'undo': return this._button({ icon: 'undo', title: 'Undo (Ctrl+Z)', command: 'undo' });
      case 'redo': return this._button({ icon: 'redo', title: 'Redo (Ctrl+Y)', command: 'redo' });
      case 'bold': return this._button({ icon: 'bold', title: 'Bold (Ctrl+B)', command: 'bold' });
      case 'italic': return this._button({ icon: 'italic', title: 'Italic (Ctrl+I)', command: 'italic' });
      case 'underline': return this._button({ icon: 'underline', title: 'Underline (Ctrl+U)', command: 'underline' });
      case 'strikeThrough': return this._button({ icon: 'strikeThrough', title: 'Strikethrough', command: 'strikeThrough' });
      case 'superscript': return this._button({ icon: 'superscript', title: 'Superscript', command: 'superscript' });
      case 'subscript': return this._button({ icon: 'subscript', title: 'Subscript', command: 'subscript' });
      case 'alignLeft': return this._button({ icon: 'alignLeft', title: 'Align left', command: 'alignLeft' });
      case 'alignCenter': return this._button({ icon: 'alignCenter', title: 'Align center', command: 'alignCenter' });
      case 'alignRight': return this._button({ icon: 'alignRight', title: 'Align right', command: 'alignRight' });
      case 'alignJustify': return this._button({ icon: 'alignJustify', title: 'Justify', command: 'alignJustify' });
      case 'bulletedList': return this._button({ icon: 'bulletedList', title: 'Bulleted list', command: 'bulletedList' });
      case 'numberedList': return this._button({ icon: 'numberedList', title: 'Numbered list', command: 'numberedList' });
      case 'indent': return this._button({ icon: 'indent', title: 'Increase indent', command: 'indent' });
      case 'outdent': return this._button({ icon: 'outdent', title: 'Decrease indent', command: 'outdent' });
      case 'blockquote': return this._button({ icon: 'blockquote', title: 'Blockquote', command: 'blockquote' });
      case 'horizontalRule': return this._button({ icon: 'horizontalRule', title: 'Horizontal line', command: 'horizontalRule' });
      case 'link': return this._button({
        icon: 'link', title: 'Insert link (Ctrl+K)', onClick: (ed) => this._promptLink(ed),
      });
      case 'unlink': return this._button({ icon: 'unlink', title: 'Remove link', command: 'unlink' });
      case 'image': return this._button({
        icon: 'image', title: 'Insert image', onClick: (ed) => this._promptImage(ed),
      });
      case 'video': return this._button({
        icon: 'video', title: 'Insert video', onClick: (ed) => this._promptVideo(ed),
      });
      default:
        console.warn(`[RTE] Unknown toolbar item "${id}"`);
        return null;
    }
  }

  _button(definition) {
    const button = new ToolbarButton(this.editor, definition);
    this.items.push(button);
    return button.el;
  }

  _createSelect(title, options, onChange) {
    const select = createEl('select', { class: 'rte-select', 'aria-label': title, title });
    options.forEach(([label, value]) => {
      select.appendChild(createEl('option', { value, text: label }));
    });
    select.addEventListener('mousedown', (e) => e.stopPropagation());
    select.addEventListener('change', () => onChange(select.value));
    return select;
  }

  _createHeadingSelect() {
    const select = this._createSelect('Heading', HEADINGS, (value) => {
      this.editor.commands.execute('formatBlock', value);
    });
    this.headingSelect = select;
    return select;
  }

  _createFontFamilySelect() {
    const select = this._createSelect('Font family', FONT_FAMILIES, (value) => {
      if (value) this.editor.commands.execute('fontFamily', value);
    });
    this.fontFamilySelect = select;
    return select;
  }

  _createFontSizeSelect() {
    const select = this._createSelect(
      'Font size',
      FONT_SIZES.map((s) => [s, s]),
      (value) => this.editor.commands.execute('fontSize', value),
    );
    this.fontSizeSelect = select;
    return select;
  }

  _createColorPicker(command, icon, title) {
    const dropdown = new Dropdown({ icon, title });
    const grid = createEl('div', { class: 'rte-color-grid' });

    COLORS.forEach((color) => {
      const swatch = createEl('button', {
        type: 'button',
        class: 'rte-color-swatch',
        style: { backgroundColor: color },
        'data-color': color,
        'aria-label': color,
      });
      swatch.addEventListener('mousedown', (e) => e.preventDefault());
      swatch.addEventListener('click', () => {
        this.editor.commands.execute(command, color);
        dropdown.close();
      });
      grid.appendChild(swatch);
    });

    const custom = createEl('input', { type: 'color', class: 'rte-color-input', value: '#1e88e5' });
    custom.addEventListener('input', () => {
      this.editor.commands.execute(command, custom.value);
    });

    dropdown.panel.append(grid, createEl('div', { class: 'rte-color-custom' }, [custom]));
    this.dropdowns.push(dropdown);
    return dropdown.el;
  }

  _createTableMenu() {
    const dropdown = new Dropdown({ icon: 'table', title: 'Table' });

    /* --- size grid --- */
    const grid = createEl('div', { class: 'rte-table-grid' });
    const label = createEl('div', { class: 'rte-table-grid-label', text: 'Insert table' });

    for (let r = 1; r <= 8; r += 1) {
      for (let c = 1; c <= 8; c += 1) {
        const cell = createEl('button', {
          type: 'button',
          class: 'rte-table-grid-cell',
          'data-rows': r,
          'data-cols': c,
          'aria-label': `${r} × ${c}`,
        });
        cell.addEventListener('mouseenter', () => highlight(r, c));
        cell.addEventListener('mousedown', (e) => e.preventDefault());
        cell.addEventListener('click', () => {
          this.editor.commands.execute('insertTable', { rows: r, cols: c });
          dropdown.close();
        });
        grid.appendChild(cell);
      }
    }

    function highlight(rows, cols) {
      Array.from(grid.children).forEach((cell) => {
        const r = Number(cell.dataset.rows);
        const c = Number(cell.dataset.cols);
        cell.classList.toggle('is-on', r <= rows && c <= cols);
      });
    }

    /* --- cell operations --- */
    const actions = [
      ['Add row above', 'addRowAbove'],
      ['Add row below', 'addRowBelow'],
      ['Delete row', 'deleteRow'],
      ['Add column left', 'addColumnLeft'],
      ['Add column right', 'addColumnRight'],
      ['Delete column', 'deleteColumn'],
      ['Merge cells', 'mergeCells'],
      ['Split cell', 'splitCell'],
      ['Delete table', 'deleteTable'],
    ].map(([text, command]) => createEl('button', {
      type: 'button',
      class: 'rte-menu-item',
      text,
      onclick: () => {
        this.editor.commands.execute(command);
        dropdown.close();
      },
    }));

    dropdown.panel.append(label, grid, createEl('div', { class: 'rte-menu-sep' }), ...actions);
    this.dropdowns.push(dropdown);
    return dropdown.el;
  }

  /* --------------------------------------------------------- prompts */

  async _promptLink(editor) {
    const range = editor.selection.getRange();
    const url = window.prompt('Link URL:', 'https://');
    if (!url) return;
    const text = range && !range.collapsed ? '' : window.prompt('Link text:', url) || url;
    editor.commands.execute('insertLink', { url, text, newTab: true });
    editor._refreshState();
  }

  async _promptImage(editor) {
    const choice = window.prompt(
      'Image URL (leave empty to upload a file from your computer):', 'https://',
    );
    if (choice === null) return;

    if (choice.trim() === '' || choice.trim() === 'https://') {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = 'image/*';
      input.addEventListener('change', () => {
        const file = input.files[0];
        if (file) editor.commands.execute('insertImageFile', file);
      });
      input.click();
      return;
    }

    const alt = window.prompt('Alternative text (optional):', '') || '';
    editor.commands.execute('insertImage', { src: choice.trim(), alt });
    editor._refreshState();
  }

  _promptVideo(editor) {
    const url = window.prompt('Video URL (YouTube / Vimeo / Dailymotion):', 'https://');
    if (!url) return;
    editor.commands.execute('insertVideo', url);
    editor._refreshState();
  }

  /* ---------------------------------------------------------- state */

  updateState() {
    this.items.forEach((item) => item.update());

    // Sync <select> values with the current block.
    const editor = this.editor;
    const block = editor.selection.getRange() && (() => {
      const range = editor.selection.getRange();
      let node = range.startContainer;
      node = node.nodeType === 1 ? node : node.parentElement;
      return node?.closest('p,h1,h2,h3,h4,h5,h6,blockquote,pre,li,div');
    })();

    if (this.headingSelect && block) {
      const tag = block.tagName.toLowerCase();
      const match = HEADINGS.find(([, value]) => value === tag);
      this.headingSelect.value = match ? match[1] : 'p';
    }
  }

  destroy() {
    this.dropdowns.forEach((d) => d.destroy());
    this.dropdowns = [];
    this.items = [];
    this.el.innerHTML = '';
  }
}