import { createEl } from '../utils/DOMUtils.js';
import { unwrap } from '../utils/DOMUtils.js';
import { setRange } from '../utils/SelectionUtils.js';

/** Find & replace with highlighted matches. Works on text nodes only. */
export class FindReplace {
  constructor(editor) {
    this.editor = editor;
    this.panel = null;
    this.matches = [];
    this.current = -1;
  }

  toggle() {
    if (this.panel) this.close();
    else this.open();
  }

  open() {
    if (this.panel) return;

    const findInput = createEl('input', { type: 'text', placeholder: 'Find…', class: 'rte-input' });
    const replaceInput = createEl('input', { type: 'text', placeholder: 'Replace with…', class: 'rte-input' });
    const counter = createEl('span', { class: 'rte-find-counter', text: '0/0' });

    this.panel = createEl('div', { class: 'rte-find-panel' }, [
      findInput,
      counter,
      createEl('button', { type: 'button', class: 'rte-btn', text: 'Next', onclick: () => this.next() }),
      replaceInput,
      createEl('button', { type: 'button', class: 'rte-btn', text: 'Replace', onclick: () => this.replaceCurrent() }),
      createEl('button', { type: 'button', class: 'rte-btn', text: 'All', onclick: () => this.replaceAll() }),
      createEl('button', { type: 'button', class: 'rte-btn rte-btn-ghost', text: '✕', onclick: () => this.close() }),
    ]);

    this.findInput = findInput;
    this.replaceInput = replaceInput;
    this.counter = counter;

    this.editor.contentWrap.prepend(this.panel);
    findInput.focus();
    findInput.addEventListener('input', () => this.search());
  }

  close() {
    this.clearHighlights();
    this.panel?.remove();
    this.panel = null;
    this.matches = [];
    this.current = -1;
  }

  clearHighlights() {
    this.editor.editable.querySelectorAll('mark.rte-find-match').forEach((mark) => {
      unwrap(mark);
    });
    this.editor.editable.normalize();
  }

  search() {
    this.clearHighlights();
    this.matches = [];
    this.current = -1;

    const term = this.findInput.value;
    if (!term) { this.updateCounter(); return; }

    const walker = document.createTreeWalker(
      this.editor.editable,
      NodeFilter.SHOW_TEXT,
      { acceptNode: (node) => (node.nodeValue.trim() ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT) },
    );

    const textNodes = [];
    let node;
    while ((node = walker.nextNode())) textNodes.push(node);

    // Replace back-to-front so earlier offsets stay valid.
    for (const textNode of textNodes.reverse()) {
      const text = textNode.nodeValue;
      const lower = text.toLowerCase();
      const needle = term.toLowerCase();
      let index = lower.lastIndexOf(needle);

      while (index !== -1) {
        const range = document.createRange();
        range.setStart(textNode, index);
        range.setEnd(textNode, index + term.length);

        const mark = document.createElement('mark');
        mark.className = 'rte-find-match';
        try {
          range.surroundContents(mark);
          this.matches.unshift(mark);
        } catch { /* skip un-wrappable ranges */ }

        index = index > 0 ? lower.lastIndexOf(needle, index - 1) : -1;
      }
    }

    if (this.matches.length) this.current = 0, this.focusCurrent();
    this.updateCounter();
  }

  focusCurrent() {
    const mark = this.matches[this.current];
    if (!mark) return;
    this.matches.forEach((m) => m.classList.remove('is-current'));
    mark.classList.add('is-current');
    const range = document.createRange();
    range.selectNodeContents(mark);
    setRange(range);
    mark.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }

  next() {
    if (!this.matches.length) { this.search(); return; }
    this.current = (this.current + 1) % this.matches.length;
    this.focusCurrent();
    this.updateCounter();
  }

  replaceCurrent() {
    const mark = this.matches[this.current];
    if (!mark) return;
    mark.replaceWith(document.createTextNode(this.replaceInput.value));
    this.search();
  }

  replaceAll() {
    if (!this.matches.length) this.search();
    const value = this.replaceInput.value;
    this.matches.forEach((mark) => mark.replaceWith(document.createTextNode(value)));
    this.matches = [];
    this.current = -1;
    this.editor._onContentChanged();
    this.updateCounter();
  }

  updateCounter() {
    if (!this.counter) return;
    this.counter.textContent = `${this.matches.length ? this.current + 1 : 0}/${this.matches.length}`;
  }

  destroy() { this.close(); }
}