/** Minimal typed pub/sub. Returns an unsubscribe function from `on`. */
export class EditorEvents {
  constructor() {
    this._map = new Map();
  }

  on(name, handler) {
    if (!this._map.has(name)) this._map.set(name, new Set());
    this._map.get(name).add(handler);
    return () => this.off(name, handler);
  }

  once(name, handler) {
    const off = this.on(name, (payload) => { off(); handler(payload); });
    return off;
  }

  off(name, handler) {
    this._map.get(name)?.delete(handler);
  }

  emit(name, payload) {
    this._map.get(name)?.forEach((handler) => {
      try { handler(payload); } catch (err) { console.error(`[RTE] listener error on "${name}"`, err); }
    });
    // Wildcard listeners: on('*', ...)
    this._map.get('*')?.forEach((handler) => {
      try { handler({ type: name, payload }); } catch (err) { console.error(err); }
    });
  }

  destroy() { this._map.clear(); }
}