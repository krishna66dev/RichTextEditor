import { saveCaret, restoreCaret } from '../utils/SelectionUtils.js';
import { debounce } from '../utils/Helpers.js';

/**
 * Snapshot-based undo/redo.
 * Each snapshot = { html, caret } where caret is a path from the editable root,
 * so it survives innerHTML replacement exactly.
 */
export class HistoryManager {
  constructor(editor, { limit = 100 } = {}) {
    this.editor = editor;
    this.limit = limit;
    this.stack = [];
    this.index = -1;
    this.locked = false;
    this._schedule = debounce(() => this.record(), 300);
  }

  init() {
    this.stack = [this._snapshot()];
    this.index = 0;
    this._emitState();
  }

  _snapshot() {
    return {
      html: this.editor.editable.innerHTML,
      caret: saveCaret(this.editor.editable),
    };
  }

  schedule() {
    if (this.locked) return;
    this._schedule();
  }

  record() {
    if (this.locked) return;
    const snapshot = this._snapshot();
    if (this.stack[this.index]?.html === snapshot.html) return;

    // Truncate any redo branch.
    this.stack.splice(this.index + 1);
    this.stack.push(snapshot);

    if (this.stack.length > this.limit) this.stack.shift();
    this.index = this.stack.length - 1;
    this._emitState();
  }

  undo() {
    if (this.index <= 0) return false;
    this.index -= 1;
    this._apply(this.stack[this.index]);
    return true;
  }

  redo() {
    if (this.index >= this.stack.length - 1) return false;
    this.index += 1;
    this._apply(this.stack[this.index]);
    return true;
  }

  _apply(snapshot) {
    this.locked = true;
    this.editor.editable.innerHTML = snapshot.html;
    if (snapshot.caret) restoreCaret(this.editor.editable, snapshot.caret);
    this.locked = false;
    this._emitState();
    this.editor.events.emit('change', { source: 'history' });
    this.editor._refreshState();
  }

  canUndo() { return this.index > 0; }
  canRedo() { return this.index < this.stack.length - 1; }

  _emitState() {
    this.editor.events.emit('history:change', {
      canUndo: this.canUndo(),
      canRedo: this.canRedo(),
    });
  }

  destroy() {
    this.stack = [];
    this.index = -1;
  }
}