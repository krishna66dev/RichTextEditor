import { EditorEvents } from './EditorEvents.js';
import { CommandManager } from './CommandManager.js';
import { HistoryManager } from './HistoryManager.js';
import { SelectionManager } from './SelectionManager.js';
import { resolveConfig } from './EditorConfig.js';
import { Toolbar } from '../toolbar/Toolbar.js';
import { serialize } from './HTMLSerializer.js';
import { sanitize } from '../utils/Sanitizer.js';
import { createEl } from '../utils/DOMUtils.js';
import { restoreCaret, getRange, setRange } from '../utils/SelectionUtils.js';
import { registerTextFormatting } from '../features/TextFormatting.js';
import { registerLists } from '../features/Lists.js';
import { registerTables } from '../features/Tables.js';
import { registerLinks } from '../features/Links.js';
import { registerImages } from '../features/Images.js';
import { registerMedia } from '../features/Media.js';
import { FindReplace } from '../features/FindReplace.js';
import { WordCount } from '../features/WordCount.js';
import { TableResize } from '../features/TableResize.js';

export class Editor {
  constructor(target, options = {}) {
    this.target = typeof target === 'string' ? document.querySelector(target) : target;
    if (!this.target) throw new Error('[RTE] Target element not found.');

    this.config = resolveConfig(options);
    this.events = new EditorEvents();
    this.commands = new CommandManager(this);
    this.selection = new SelectionManager(this);
    this.history = new HistoryManager(this, { limit: this.config.maxHistory });

    this._disposers = [];
    this._isSourceView = false;

    this._build();
    this._registerCommands();
    this._bindEvents();

    this.tableResize = this.config.tableResize ? new TableResize(this) : null;
    this.findReplace = new FindReplace(this);
    this.wordCount = new WordCount(this);

    this.toolbar = new Toolbar(this, this.config.toolbarGroups);
    this.history.init();
    this._refreshState();

    this._wireCallbacks();
    this.events.emit('init', this);
    this.events.emit('ready', this);
    if (this.config.autoFocus) this.focus();
  }

  /* ---------------------------------------------------------------- setup */

  _build() {
    const { target, config } = this;

    if (target.tagName === 'TEXTAREA') {
      this.textarea = target;
      this._initialHTML = target.value;
      this.root = createEl('div', { class: 'rte' });
      target.parentNode.insertBefore(this.root, target);
      target.style.display = 'none';
    } else {
      this._initialHTML = target.innerHTML.trim();
      this.root = createEl('div', { class: 'rte' });
      target.innerHTML = '';
      target.appendChild(this.root);
    }

    this.root.classList.add(`rte-theme-${config.theme}`);

    this.toolbarEl = createEl('div', { class: 'rte-toolbar', role: 'toolbar', 'aria-label': 'Editor toolbar' });
    this.contentWrap = createEl('div', { class: 'rte-content-wrap' });
    this.editable = createEl('div', {
      class: 'rte-content',
      contenteditable: config.editable ? 'true' : 'false',
      spellcheck: 'true',
      role: 'textbox',
      'aria-multiline': 'true',
    });
    this.editable.innerHTML = sanitize(this._initialHTML) || '<p><br></p>';

    this.contentWrap.style.minHeight = `${config.minHeight}px`;
    this.editable.style.minHeight = `${config.minHeight}px`;
    if (config.height) this.editable.style.height = `${config.height}px`;

    this.contentWrap.appendChild(this.editable);

    this.statusbar = createEl('div', { class: 'rte-statusbar' });

    this.root.append(this.toolbarEl, this.contentWrap, this.statusbar);
    if (!config.showStatusbar) this.statusbar.style.display = 'none';

    this._updatePlaceholder();
  }

  _registerCommands() {
    registerTextFormatting(this);
    registerLists(this);
    registerTables(this);
    registerLinks(this);
    registerImages(this);
    registerMedia(this);
    this._registerCoreCommands();
  }

  _registerCoreCommands() {
    this.commands.register('undo', {
      exec: () => this.history.undo(),
      enabled: () => this.history.canUndo(),
    });
    this.commands.register('redo', {
      exec: () => this.history.redo(),
      enabled: () => this.history.canRedo(),
    });
    this.commands.register('selectAll', {
      exec: () => {
        const range = document.createRange();
        range.selectNodeContents(this.editable);
        setRange(range);
      },
    });
    this.commands.register('fullscreen', {
      exec: () => this.toggleFullscreen(),
      state: () => this.root.classList.contains('rte-fullscreen'),
    });
    this.commands.register('source', {
      exec: () => this.toggleSourceView(),
      state: () => this._isSourceView,
    });
    this.commands.register('findReplace', {
      exec: () => this.findReplace.toggle(),
    });
  }

  _bindEvents() {
    const on = (el, type, handler, opts) => {
      el.addEventListener(type, handler, opts);
      this._disposers.push(() => el.removeEventListener(type, handler, opts));
    };

    on(this.editable, 'input', () => this._onContentChanged());
    on(this.editable, 'focus', () => this.events.emit('focus', this));
    on(this.editable, 'blur', () => this.events.emit('blur', this));
    on(this.editable, 'keydown', (e) => this._onKeyDown(e));
    on(this.editable, 'paste', (e) => this._onPaste(e));
    on(this.editable, 'drop', (e) => this._onDrop(e));

    // Keep the textarea mirror in sync so classic form posts keep working.
    if (this.textarea) {
      this.events.on('change', () => {
        this.textarea.value = this.getHTML();
      });
    }
  }

  _wireCallbacks() {
    for (const [event, callback] of Object.entries(this.config._callbacks)) {
      if (typeof callback === 'function') this.events.on(event, callback);
    }
  }

  /* --------------------------------------------------------- event logic */

  _onContentChanged() {
    this._updatePlaceholder();
    this.history.schedule();
    this._refreshState();
    this.events.emit('change', { source: 'user' });
  }

  /** Called after every command so the UI + history stay in sync. */
  _onCommandExecuted() {
    this._onContentChanged();
  }

  _refreshState() {
    this.toolbar?.updateState();
    this.wordCount?.update();
    this._updatePlaceholder();
  }

  _updatePlaceholder() {
    const isEmpty = !this.editable.textContent.trim() &&
      !this.editable.querySelector('img,table,iframe,video,hr');
    this.editable.classList.toggle('rte-empty', isEmpty);
    if (this.config.placeholder) {
      this.editable.setAttribute('data-placeholder', this.config.placeholder);
    }
  }

  _onKeyDown(e) {
    const mod = e.ctrlKey || e.metaKey;

    if (mod && !e.shiftKey) {
      const shortcuts = {
        b: 'bold', i: 'italic', u: 'underline', k: 'insertLink',
        z: 'undo', y: 'redo',
      };
      const command = shortcuts[e.key.toLowerCase()];
      if (command && !(e.key.toLowerCase() === 'z' && e.shiftKey)) {
        // Let the browser handle native undo when we have no history.
        if (command === 'undo' && !this.history.canUndo()) return;
        e.preventDefault();
        this.commands.execute(command);
        return;
      }
    }

    if (mod && e.shiftKey && e.key.toLowerCase() === 'z') {
      e.preventDefault();
      this.commands.execute('redo');
      return;
    }

    // Tab inside a table moves between cells instead of leaving the editor.
    if (e.key === 'Tab' && this.editable.querySelector('td,th')) {
      const cell = getRange()?.startContainer;
      const currentCell = (cell?.nodeType === 1 ? cell : cell?.parentElement)?.closest('td,th');
      if (currentCell) {
        e.preventDefault();
        const cells = Array.from(currentCell.closest('table').querySelectorAll('td,th'));
        const index = cells.indexOf(currentCell);
        const next = cells[index + (e.shiftKey ? -1 : 1)];
        if (next) {
          const range = document.createRange();
          range.selectNodeContents(next);
          range.collapse(true);
          setRange(range);
        }
      }
    }
  }

  _onPaste(e) {
    e.preventDefault();
    const clipboard = e.clipboardData;
    if (!clipboard) return;

    const plainOnly = e.shiftKey || !this.config.sanitizePaste;
    const text = clipboard.getData('text/plain');
    const html = clipboard.getData('text/html');

    if (plainOnly || !html) {
      this.commands.execute('insertText', text);
    } else {
      this.commands.execute('insertHTML', html);
    }
  }

  _onDrop(e) {
    const files = Array.from(e.dataTransfer?.files || []);
    const image = files.find((f) => f.type.startsWith('image/'));
    if (!image) return;
    e.preventDefault();
    this.commands.execute('insertImageFile', image);
  }

  /* --------------------------------------------------------- public API */

  getHTML() { return serialize(this.editable); }

  setHTML(html) {
    this.editable.innerHTML = sanitize(html) || '<p><br></p>';
    this.history.record();
    this._refreshState();
    this.events.emit('change', { source: 'api' });
    return this;
  }

  getText() { return this.editable.innerText.replace(/\u200B/g, ''); }

  setText(text) {
    this.editable.innerHTML = '';
    const paragraphs = String(text).split(/\n{2,}/);
    for (const block of paragraphs) {
      const p = createEl('p');
      p.textContent = block;
      this.editable.appendChild(p);
    }
    this.history.record();
    this._refreshState();
    this.events.emit('change', { source: 'api' });
    return this;
  }

  clear() { return this.setHTML(''); }

  enable() {
    this.editable.setAttribute('contenteditable', 'true');
    this.root.classList.remove('rte-readonly');
    return this;
  }

  disable() {
    this.editable.setAttribute('contenteditable', 'false');
    this.root.classList.add('rte-readonly');
    return this;
  }

  isEnabled() { return this.editable.getAttribute('contenteditable') === 'true'; }

  focus() { this.editable.focus(); return this; }

  undo() { return this.history.undo(); }
  redo() { return this.history.redo(); }

  insertHTML(html) {
    this.focus();
    this.commands.execute('insertHTML', html);
    return this;
  }

  insertText(text) {
    this.focus();
    this.commands.execute('insertText', text);
    return this;
  }

  getWordCount() { return this.wordCount.countWords(); }
  getCharacterCount() { return this.wordCount.countCharacters(); }

  toggleFullscreen() {
    this.root.classList.toggle('rte-fullscreen');
    document.body.classList.toggle('rte-no-scroll', this.root.classList.contains('rte-fullscreen'));
    this._refreshState();
  }

  toggleSourceView() {
    if (!this._isSourceView) {
      this._savedHTML = this.getHTML();
      const textarea = createEl('textarea', { class: 'rte-source', spellcheck: 'false' });
      textarea.value = this._prettyHTML(this._savedHTML);
      this.contentWrap.innerHTML = '';
      this.contentWrap.appendChild(textarea);
      textarea.addEventListener('input', () => {
        this._sourceDirty = true;
      });
      this.sourceEl = textarea;
      this._isSourceView = true;
    } else {
      const html = this.sourceEl.value;
      this.contentWrap.innerHTML = '';
      this.contentWrap.appendChild(this.editable);
      this.editable.innerHTML = sanitize(html) || '<p><br></p>';
      this._isSourceView = false;
      this.history.record();
      this._refreshState();
      this.events.emit('change', { source: 'source' });
    }
    this._refreshState();
  }

  _prettyHTML(html) {
    return html
      .replace(/></g, '>\n<')
      .replace(/(<\/(?:p|div|h[1-6]|li|tr|table|ul|ol|blockquote)>)/g, '$1\n');
  }

  /** Persist and restore the caret (useful before re-rendering content). */
  saveSelection() { return this.selection.getRange()?.cloneRange() || null; }
  restoreSelection(range) { if (range) setRange(range); }

  on(event, handler) { return this.events.on(event, handler); }
  off(event, handler) { this.events.off(event, handler); }

  destroy() {
    this.tableResize?.destroy();
    this.findReplace?.destroy();
    this.wordCount?.destroy();
    this.toolbar?.destroy();
    this.selection.destroy();
    this.history.destroy();
    this._disposers.forEach((fn) => fn());
    this._disposers = [];
    this.events.emit('destroy', this);
    this.events.destroy();
    this.root.remove();
    if (this.textarea) {
      this.textarea.style.display = '';
    } else {
      this.target.innerHTML = this._initialHTML || '';
    }
  }
}