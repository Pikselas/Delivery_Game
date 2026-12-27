import { MODE_LABELS } from '../config.js';
import { HudComponent } from './HudComponent.js';

export class StatusBadge extends HudComponent {
  constructor(bus) {
    const el = document.createElement('header');
    el.className = 'badge';
    el.innerHTML = `
      <div class="badge-dot"></div>
      <div>
        <h1>75LK-L · Time-Shift Delivery</h1>
        <p data-ref="label">Modern City · Nighttime Render</p>
      </div>
    `;
    super(bus, el);
    this.labelEl = el.querySelector('[data-ref="label"]');
    this.activeEra = 'Modern City';
    this.activeMode = 'night';

    this.subscribe('era:changed', ({ eraTitle }) => {
      this.activeEra = eraTitle;
      this._render();
    });
    this.subscribe('render:modeChanged', ({ mode }) => {
      this.activeMode = mode;
      document.body.className = `mode-${mode}`;
      this._render();
    });
  }

  _render() {
    this.labelEl.textContent = `${this.activeEra} · ${MODE_LABELS[this.activeMode]}`;
  }
}
