export class WordCount {
  constructor(editor) {
    this.editor = editor;
    this.el = editor.statusbar;
    this._render();
    this.update();
  }

  _render() {
    this.el.innerHTML = '';
    this.wordEl = document.createElement('span');
    this.charEl = document.createElement('span');
    this.el.append(this.wordEl, this.charEl);
  }

  countWords() {
    const text = this.editor.getText().trim();
    return text ? text.split(/\s+/).filter(Boolean).length : 0;
  }

  countCharacters() {
    return this.editor.getText().length;
  }

  update() {
    if (!this.editor.config.wordCount) {
      this.el.style.display = 'none';
      return;
    }
    this.wordEl.textContent = `Words: ${this.countWords()}`;
    this.charEl.textContent = `Characters: ${this.countCharacters()}`;
  }

  destroy() {
    this.el.innerHTML = '';
  }
}