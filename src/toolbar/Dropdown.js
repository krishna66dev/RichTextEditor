import { createEl } from '../utils/DOMUtils.js';
import { svgIcon } from './ToolbarButton.js';

/**
 * Generic dropdown: a trigger button plus a lazily-built panel.
 * Closes on outside click and on Escape.
 */
export class Dropdown {
  constructor({ label = '', icon = null, title = '', className = 'rte-dropdown' }) {
    this.trigger = createEl('button', {
      type: 'button',
      class: 'rte-btn rte-dropdown-trigger',
      'data-tooltip': title,
      'aria-haspopup': 'true',
      'aria-expanded': 'false',
    });

    if (icon) this.trigger.insertAdjacentHTML('beforeend', svgIcon(icon, 16));
    if (label) this.trigger.appendChild(createEl('span', { class: 'rte-dropdown-label', text: label }));
    this.trigger.insertAdjacentHTML('beforeend', svgIcon('chevron', 14));

    this.panel = createEl('div', { class: 'rte-dropdown-panel', hidden: true });
    this.el = createEl('div', { class: className }, [this.trigger, this.panel]);

    this.trigger.addEventListener('mousedown', (e) => e.preventDefault());
    this.trigger.addEventListener('click', (e) => {
      e.stopPropagation();
      this.isOpen ? this.close() : this.open();
    });

    this._onDocClick = (event) => {
      if (!this.el.contains(event.target)) this.close();
    };
    this._onKey = (event) => {
      if (event.key === 'Escape') this.close();
    };
  }

  setLabel(text) {
    let labelEl = this.trigger.querySelector('.rte-dropdown-label');
    if (!labelEl) {
      labelEl = createEl('span', { class: 'rte-dropdown-label' });
      this.trigger.insertBefore(labelEl, this.trigger.firstChild);
    }
    labelEl.textContent = text;
  }

  open() {
    if (this.isOpen) return;
    this.isOpen = true;
    this.panel.hidden = false;
    this.trigger.setAttribute('aria-expanded', 'true');
    this.el.classList.add('is-open');
    document.addEventListener('click', this._onDocClick);
    document.addEventListener('keydown', this._onKey);
  }

  close() {
    if (!this.isOpen) return;
    this.isOpen = false;
    this.panel.hidden = true;
    this.trigger.setAttribute('aria-expanded', 'false');
    this.el.classList.remove('is-open');
    document.removeEventListener('click', this._onDocClick);
    document.removeEventListener('keydown', this._onKey);
  }

  destroy() { this.close(); }
}