import { getRange, setRange } from '../utils/SelectionUtils.js';

/**
 * Tracks the last selection that lived inside the editor.
 * When a toolbar input steals focus, `getRange()` still returns the
 * editor selection so commands keep working.
 */
export class SelectionManager {
  constructor(editor) {
    this.editor = editor;
    this.lastRange = null;
    this._handler = this._handleSelectionChange.bind(this);
    document.addEventListener('selectionchange', this._handler);
  }

  _handleSelectionChange() {
    const range = getRange();
    if (!range) return;
    if (this.editor.editable.contains(range.commonAncestorContainer)) {
      this.lastRange = range.cloneRange();
      this.editor.events.emit('selectionchange', { range });
    }
  }

  /** Current range if it's inside the editor, else the last remembered one. */
  getRange() {
    const range = getRange();
    if (range && this.editor.editable.contains(range.commonAncestorContainer)) return range;
    return this.lastRange;
  }

  restore() {
    if (!this.lastRange) return false;
    setRange(this.lastRange);
    return true;
  }

  hasSelection() {
    const range = this.getRange();
    return !!range && !range.collapsed;
  }

  /** Insert a node at the caret (creating a paragraph if the editor is empty). */
  insertNode(node) {
    this.editor.focus();
    const range = this.getRange();
    if (!range) {
      this.editor.editable.appendChild(node);
      return;
    }
    range.deleteContents();
    range.insertNode(node);
    range.setStartAfter(node);
    range.collapse(true);
    setRange(range);
    this.lastRange = range.cloneRange();
  }

  destroy() {
    document.removeEventListener('selectionchange', this._handler);
    this.lastRange = null;
  }
}