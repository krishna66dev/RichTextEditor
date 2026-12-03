/**
 * Central command registry.
 * The toolbar, keyboard shortcuts and public API all funnel through here,
 * so every action is a single, testable unit.
 */
export class CommandManager {
  constructor(editor) {
    this.editor = editor;
    this._commands = new Map();
  }

  register(name, definition) {
    this._commands.set(name, definition);
    return this;
  }

  get(name) { return this._commands.get(name); }

  has(name) { return this._commands.has(name); }

  execute(name, value) {
    const command = this._commands.get(name);
    if (!command) {
      this.editor.events.emit('error', new Error(`Unknown command "${name}"`));
      return false;
    }
    try {
      const result = command.exec(this.editor, value);
      this.editor._onCommandExecuted(name, value);
      return result !== false;
    } catch (err) {
      this.editor.events.emit('error', err);
      return false;
    }
  }

  queryState(name, value) {
    const command = this._commands.get(name);
    return command?.state ? !!command.state(this.editor, value) : false;
  }

  queryEnabled(name) {
    const command = this._commands.get(name);
    return command?.enabled ? !!command.enabled(this.editor) : true;
  }
}