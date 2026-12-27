/**
 * Base class for self-contained HUD components communicating via EventBus.
 */
export class HudComponent {
  constructor(bus, rootEl = null) {
    this.bus = bus;
    this.el = rootEl;
    this._unsubs = [];
  }

  subscribe(event, handler) {
    this._unsubs.push(this.bus.on(event, handler));
  }

  mount(parentEl) {
    if (parentEl && this.el && !this.el.parentElement) {
      parentEl.appendChild(this.el);
    }
    return this;
  }

  destroy() {
    for (const unsub of this._unsubs) unsub();
    this._unsubs.length = 0;
    if (this.el && this.el.parentElement) this.el.remove();
  }
}
